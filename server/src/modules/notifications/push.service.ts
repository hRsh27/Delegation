import { createHash } from "node:crypto"
import webpush from "web-push"
import { and, count, eq, inArray } from "drizzle-orm"
import { db } from "../../config/db.js"
import { env } from "../../config/env.js"
import { nativePushTokens, notificationPreferences, notifications, pushKeys, pushSubscriptions, type NativePushPlatform } from "../../db/schema/core.js"
import { checklistInstances } from "../../db/schema/checklistInstance.js"
import { ALARM_TYPE, URGENT_TYPE, emailUrgentWithoutPush } from "./urgentEmail.js"
import { signAlarmSnoozeToken } from "../checklistInstances/checklistAlarmToken.js"
import { SNOOZE_CHOICES_BY_KIND, alarmKindOf } from "../checklistInstances/alarmSnooze.js"
import { nativeConfigured, platformConfigured, sendNative, type NativeMessage } from "./nativePush.js"
import { alertTag, pathFor, webPushGone } from "./pushRules.js"

const SNOOZE_TOKEN_LIFETIME_MS = 24 * 60 * 60 * 1000

export type PushSubscriptionInput = { endpoint: string; keys: { p256dh: string; auth: string } }
export type NotificationPrefs = { quietStart: string | null; quietEnd: string | null; morningDigest: boolean }
type PushRow = { id: string; recipientId: string; type: string; title: string; message: string; ticketId: string | null; taskId: string | null; checklistInstanceId: string | null }

type VapidKeys = { publicKey: string; privateKey: string }

const KEY_ROW = "vapid"
const VAPID_SUBJECT = env.VAPID_SUBJECT || "mailto:admin@karyaos.in"
const ENV_KEYS: VapidKeys | null = env.VAPID_PUBLIC_KEY && env.VAPID_PRIVATE_KEY ? { publicKey: env.VAPID_PUBLIC_KEY, privateKey: env.VAPID_PRIVATE_KEY } : null

const readStoredKeys = async (): Promise<VapidKeys | null> => {
    const [row] = await db.select({ publicKey: pushKeys.publicKey, privateKey: pushKeys.privateKey }).from(pushKeys).where(eq(pushKeys.id, KEY_ROW)).limit(1)
    return row ?? null
}

// Keys in .env win. Otherwise the server makes its own pair once and keeps it in the database,
// so push works without anyone editing the server's environment. Insert-ignore then re-read means
// two processes starting together still settle on one pair.
const resolveKeys = async (): Promise<VapidKeys | null> => {
    if (ENV_KEYS) return ENV_KEYS
    const stored = await readStoredKeys()
    if (stored) return stored
    const fresh = webpush.generateVAPIDKeys()
    await db.insert(pushKeys).values({ id: KEY_ROW, ...fresh, createdAt: new Date() }).onDuplicateKeyUpdate({ set: { id: KEY_ROW } })
    const saved = await readStoredKeys()
    if (saved) console.log("Push: created this server's Web Push keys")
    return saved
}

let keysPromise: Promise<VapidKeys | null> | null = null

const vapidKeys = () => {
    keysPromise ??= resolveKeys()
        .then((keys) => {
            if (keys) webpush.setVapidDetails(VAPID_SUBJECT, keys.publicKey, keys.privateKey)
            return keys
        })
        .catch((err) => {
            // Try again on the next call rather than leaving push off until a restart.
            keysPromise = null
            console.error("Push: could not load the Web Push keys", err)
            return null
        })
    return keysPromise
}

const hashEndpoint = (endpoint: string) => createHash("sha256").update(endpoint).digest("hex")
const URGENT = URGENT_TYPE
const HHMM = /^([01][0-9]|2[0-3]):[0-5][0-9]$/

const orgHHmm = (now: Date) => new Date(now.getTime() + env.CHECKLIST_TIMEZONE_OFFSET_MINUTES * 60_000).toISOString().slice(11, 16)

const inQuietHours = (prefs: Pick<NotificationPrefs, "quietStart" | "quietEnd"> | undefined, now: Date) => {
    if (!prefs?.quietStart || !prefs.quietEnd || prefs.quietStart === prefs.quietEnd) return false
    const t = orgHHmm(now)
    return prefs.quietStart < prefs.quietEnd ? t >= prefs.quietStart && t < prefs.quietEnd : t >= prefs.quietStart || t < prefs.quietEnd
}

// The phone's snooze buttons follow the alarm: short ones before a daily run closes, longer ones on a due day.
const alarmSnoozeChoices = async (rows: PushRow[]) => {
    const ids = [...new Set(rows.flatMap((r) => (r.type === ALARM_TYPE && r.checklistInstanceId ? [r.checklistInstanceId] : [])))]
    if (!ids.length) return new Map<string, readonly string[]>()
    const runs = await db.select({ id: checklistInstances.id, recurrence: checklistInstances.recurrence })
        .from(checklistInstances).where(inArray(checklistInstances.id, ids))
    return new Map(runs.map((r) => [r.id, SNOOZE_CHOICES_BY_KIND[alarmKindOf(r.recurrence)]]))
}

const unreadCounts = async (userIds: string[]) => {
    if (!userIds.length) return new Map<string, number>()
    const rows = await db
        .select({ userId: notifications.recipientId, total: count() })
        .from(notifications)
        .where(and(inArray(notifications.recipientId, userIds), eq(notifications.isRead, false)))
        .groupBy(notifications.recipientId)
    return new Map(rows.map((r) => [r.userId, Number(r.total)]))
}

const sendOne = async (sub: typeof pushSubscriptions.$inferSelect, payload: Record<string, unknown>) => {
    try {
        await webpush.sendNotification({ endpoint: sub.endpoint, keys: { p256dh: sub.p256dh, auth: sub.auth } }, JSON.stringify(payload), payload.urgent ? { TTL: 60 * 60 * 2, urgency: "high" } : { TTL: 60 * 60 * 12, urgency: "normal" })
        await db.update(pushSubscriptions).set({ lastUsedAt: new Date() }).where(eq(pushSubscriptions.id, sub.id))
    } catch (err) {
        const status = (err as { statusCode?: number }).statusCode
        if (webPushGone(status)) await db.delete(pushSubscriptions).where(eq(pushSubscriptions.id, sub.id))
        else console.error("Push send failed", status ?? err)
    }
}

const sendToApp = async (device: typeof nativePushTokens.$inferSelect, message: NativeMessage) => {
    const result = await sendNative(device.platform, device.token, message)
    if (result === "sent") await db.update(nativePushTokens).set({ lastUsedAt: new Date() }).where(eq(nativePushTokens.id, device.id))
    if (result === "gone") await db.delete(nativePushTokens).where(eq(nativePushTokens.id, device.id))
}

export const pushService = {
    async isConfigured() {
        return !!(await vapidKeys())
    },

    async publicKey() {
        return (await vapidKeys())?.publicKey ?? null
    },

    async subscribe(userId: string, input: PushSubscriptionInput, userAgent: string | undefined) {
        const values = {
            userId,
            endpointHash: hashEndpoint(input.endpoint),
            endpoint: input.endpoint,
            p256dh: input.keys.p256dh,
            auth: input.keys.auth,
            userAgent: userAgent?.slice(0, 255) ?? null,
        }
        await db.insert(pushSubscriptions).values(values).onDuplicateKeyUpdate({ set: { userId, p256dh: values.p256dh, auth: values.auth, userAgent: values.userAgent } })
    },

    /** The service worker reports a renewed push address. It has no sign-in, so knowing the old address (only that browser and this server do) proves whose it is. */
    async renew(oldEndpoint: string, input: PushSubscriptionInput) {
        const oldHash = hashEndpoint(oldEndpoint)
        const [old] = await db.select({ userId: pushSubscriptions.userId, userAgent: pushSubscriptions.userAgent })
            .from(pushSubscriptions).where(eq(pushSubscriptions.endpointHash, oldHash)).limit(1)
        if (!old) return false
        await this.subscribe(old.userId, input, old.userAgent ?? undefined)
        if (oldEndpoint !== input.endpoint) await db.delete(pushSubscriptions).where(eq(pushSubscriptions.endpointHash, oldHash))
        return true
    },

    async unsubscribe(userId: string, endpoint: string) {
        await db.delete(pushSubscriptions).where(and(eq(pushSubscriptions.userId, userId), eq(pushSubscriptions.endpointHash, hashEndpoint(endpoint))))
    },

    async deviceCount(userId: string) {
        const [[web], [app]] = await Promise.all([
            db.select({ total: count() }).from(pushSubscriptions).where(eq(pushSubscriptions.userId, userId)),
            db.select({ total: count() }).from(nativePushTokens).where(eq(nativePushTokens.userId, userId)),
        ])
        return Number(web?.total ?? 0) + Number(app?.total ?? 0)
    },

    isAppPushConfigured(platform?: NativePushPlatform) {
        return platform ? platformConfigured(platform) : nativeConfigured()
    },

    /** The store app hands over its Firebase or Apple token after the person allows alerts; a token moves with whoever signed in last. */
    async registerApp(userId: string, platform: NativePushPlatform, token: string) {
        const tokenHash = hashEndpoint(token)
        await db.insert(nativePushTokens).values({ userId, platform, tokenHash, token })
            .onDuplicateKeyUpdate({ set: { userId, platform, token } })
    },

    async removeApp(userId: string, token: string) {
        await db.delete(nativePushTokens).where(and(eq(nativePushTokens.userId, userId), eq(nativePushTokens.tokenHash, hashEndpoint(token))))
    },

    async getPreferences(userId: string): Promise<NotificationPrefs> {
        const [row] = await db.select().from(notificationPreferences).where(eq(notificationPreferences.userId, userId)).limit(1)
        return { quietStart: row?.quietStart ?? null, quietEnd: row?.quietEnd ?? null, morningDigest: row?.morningDigest ?? false }
    },

    async savePreferences(userId: string, prefs: NotificationPrefs) {
        const quiet = prefs.quietStart && prefs.quietEnd && HHMM.test(prefs.quietStart) && HHMM.test(prefs.quietEnd)
        const values = { quietStart: quiet ? prefs.quietStart : null, quietEnd: quiet ? prefs.quietEnd : null, morningDigest: prefs.morningDigest, updatedAt: new Date() }
        await db.insert(notificationPreferences).values({ userId, ...values }).onDuplicateKeyUpdate({ set: values })
        return this.getPreferences(userId)
    },

    async deliver(rows: PushRow[]) {
        if (!rows.length) return
        const web = !!(await vapidKeys())
        const app = nativeConfigured()
        await emailUrgentWithoutPush(rows, { web, app }).catch((err) => console.error("Urgent email fallback failed", err))
        if (!web && !app) return
        const userIds = [...new Set(rows.map((r) => r.recipientId))]
        const [subs, devices, prefs, unread, snoozeChoicesOf] = await Promise.all([
            web ? db.select().from(pushSubscriptions).where(inArray(pushSubscriptions.userId, userIds)) : Promise.resolve([]),
            app ? db.select().from(nativePushTokens).where(inArray(nativePushTokens.userId, userIds)) : Promise.resolve([]),
            db.select().from(notificationPreferences).where(inArray(notificationPreferences.userId, userIds)),
            unreadCounts(userIds),
            alarmSnoozeChoices(rows),
        ])
        if (!subs.length && !devices.length) return
        const prefsOf = new Map(prefs.map((p) => [p.userId, p]))
        const now = new Date()
        const jobs: Promise<void>[] = []
        for (const row of rows) {
            const alarm = row.type === ALARM_TYPE
            const urgent = alarm || URGENT.test(row.type)
            if (!urgent && inQuietHours(prefsOf.get(row.recipientId), now)) continue
            const snooze = alarm && row.checklistInstanceId
                ? {
                    apiUrl: env.PUBLIC_API_URL,
                    snoozeToken: signAlarmSnoozeToken(row.checklistInstanceId, row.recipientId, Date.now() + SNOOZE_TOKEN_LIFETIME_MS, env.JWT_ACCESS_SECRET),
                    snoozeChoices: snoozeChoicesOf.get(row.checklistInstanceId) ?? SNOOZE_CHOICES_BY_KIND.CLOSING,
                }
                : {}
            const payload = { title: row.title, body: row.message.slice(0, 180), url: pathFor(row), tag: alertTag(row), urgent, alarm, badge: unread.get(row.recipientId) ?? 1, ...snooze }
            for (const sub of subs.filter((s) => s.userId === row.recipientId)) jobs.push(sendOne(sub, payload))
            const message: NativeMessage = { title: payload.title, body: payload.body, url: payload.url, tag: payload.tag, alarm, urgent, badge: payload.badge }
            for (const device of devices.filter((d) => d.userId === row.recipientId)) jobs.push(sendToApp(device, message))
        }
        await Promise.all(jobs)
    },

    async sendMorningDigest(now = new Date()) {
        const web = !!(await vapidKeys())
        const app = nativeConfigured()
        if (!web && !app) return 0
        const today = new Date(now.getTime() + env.CHECKLIST_TIMEZONE_OFFSET_MINUTES * 60_000).toISOString().slice(0, 10)
        const wanted = await db.select().from(notificationPreferences).where(eq(notificationPreferences.morningDigest, true))
        const due = wanted.filter((p) => p.lastDigestOn !== today)
        if (!due.length) return 0
        const ids = due.map((p) => p.userId)
        const [subs, devices, unread] = await Promise.all([
            web ? db.select().from(pushSubscriptions).where(inArray(pushSubscriptions.userId, ids)) : Promise.resolve([]),
            app ? db.select().from(nativePushTokens).where(inArray(nativePushTokens.userId, ids)) : Promise.resolve([]),
            unreadCounts(ids),
        ])
        let sent = 0
        for (const p of due) {
            const mine = subs.filter((s) => s.userId === p.userId)
            const myDevices = devices.filter((d) => d.userId === p.userId)
            const n = unread.get(p.userId) ?? 0
            await db.update(notificationPreferences).set({ lastDigestOn: today }).where(eq(notificationPreferences.userId, p.userId))
            if ((!mine.length && !myDevices.length) || n === 0) continue
            const payload = { title: "Good morning", body: `${n} ${n === 1 ? "update is" : "updates are"} waiting for you in KaryaOS.`, url: "/", tag: "morning-digest", badge: n }
            const message: NativeMessage = { ...payload, alarm: false, urgent: false }
            await Promise.all([...mine.map((s) => sendOne(s, payload)), ...myDevices.map((d) => sendToApp(d, message))])
            sent++
        }
        return sent
    },
}
