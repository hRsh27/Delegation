import { connect, type ClientHttp2Session } from "node:http2"
import jwt from "jsonwebtoken"
import { env } from "../../config/env.js"
import type { NativePushPlatform } from "../../db/schema/core.js"

// Push to the KaryaOS store app. Android goes through Firebase Cloud Messaging (HTTP v1), iPhone straight to Apple (APNs).
// Checklist alarms use their own Android channel and an iPhone sound file, both bundled in the app as checklist_alarm.wav,
// so they ring with the alarm tone even when the phone is locked and the app is closed.

export const ALARM_CHANNEL_ID = "checklist-alarms"
export const GENERAL_CHANNEL_ID = "general"
export const ALARM_SOUND_FILE = "checklist_alarm.wav"

export type NativeMessage = { title: string; body: string; url: string; tag: string; alarm: boolean; urgent: boolean; badge: number }
export type NativeSendResult = "sent" | "gone" | "failed"

const URGENT_TTL_S = 2 * 60 * 60
const NORMAL_TTL_S = 12 * 60 * 60
const REQUEST_TIMEOUT_MS = 10_000

/** Keys pasted into .env keep their line breaks as "\n". */
const pem = (key: string) => key.replace(/\\n/g, "\n")

export const fcmConfigured = () => !!(env.FCM_PROJECT_ID && env.FCM_CLIENT_EMAIL && env.FCM_PRIVATE_KEY)
export const apnsConfigured = () => !!(env.APNS_KEY_ID && env.APNS_TEAM_ID && env.APNS_PRIVATE_KEY && env.APNS_BUNDLE_ID)
export const nativeConfigured = () => fcmConfigured() || apnsConfigured()
export const platformConfigured = (platform: NativePushPlatform) => (platform === "ANDROID" ? fcmConfigured() : apnsConfigured())

// ---- Android (Firebase Cloud Messaging) ----

const FCM_TOKEN_URL = "https://oauth2.googleapis.com/token"
const FCM_SCOPE = "https://www.googleapis.com/auth/firebase.messaging"

export const fcmBody = (token: string, m: NativeMessage) => ({
    message: {
        token,
        notification: { title: m.title, body: m.body },
        data: { url: m.url, tag: m.tag, alarm: m.alarm ? "1" : "0" },
        android: {
            priority: m.urgent ? "HIGH" : "NORMAL",
            ttl: `${m.urgent ? URGENT_TTL_S : NORMAL_TTL_S}s`,
            notification: {
                channel_id: m.alarm ? ALARM_CHANNEL_ID : GENERAL_CHANNEL_ID,
                tag: m.tag,
                notification_count: m.badge,
                visibility: m.alarm ? "PUBLIC" : "PRIVATE",
                // Android 8+ takes the sound from the channel; older phones read it here.
                ...(m.alarm ? { sound: ALARM_SOUND_FILE.replace(/\.wav$/, "") } : { default_sound: true }),
            },
        },
    },
})

/** A token Firebase no longer knows: the app was removed or its data cleared. */
export const fcmTokenGone = (status: number, body: unknown) => {
    if (status === 404) return true
    const details = (body as { error?: { details?: { errorCode?: string }[] } })?.error?.details ?? []
    return details.some((d) => d.errorCode === "UNREGISTERED")
}

let fcmAccess: { value: string; expiresAt: number } | null = null

const fcmAccessToken = async () => {
    if (fcmAccess && fcmAccess.expiresAt > Date.now() + 60_000) return fcmAccess.value
    const assertion = jwt.sign({ scope: FCM_SCOPE }, pem(env.FCM_PRIVATE_KEY), {
        algorithm: "RS256", issuer: env.FCM_CLIENT_EMAIL, audience: FCM_TOKEN_URL, expiresIn: 3600,
    })
    const res = await fetch(FCM_TOKEN_URL, {
        method: "POST",
        headers: { "content-type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({ grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer", assertion }),
        signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    })
    if (!res.ok) throw new Error(`Firebase sign-in failed with ${res.status}`)
    const { access_token, expires_in } = (await res.json()) as { access_token: string; expires_in: number }
    fcmAccess = { value: access_token, expiresAt: Date.now() + expires_in * 1000 }
    return access_token
}

const sendFcm = async (token: string, m: NativeMessage): Promise<NativeSendResult> => {
    const res = await fetch(`https://fcm.googleapis.com/v1/projects/${encodeURIComponent(env.FCM_PROJECT_ID)}/messages:send`, {
        method: "POST",
        headers: { authorization: `Bearer ${await fcmAccessToken()}`, "content-type": "application/json" },
        body: JSON.stringify(fcmBody(token, m)),
        signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    })
    if (res.ok) return "sent"
    const body: unknown = await res.json().catch(() => null)
    if (fcmTokenGone(res.status, body)) return "gone"
    console.error("Firebase push failed", res.status, JSON.stringify(body)?.slice(0, 300))
    return "failed"
}

// ---- iPhone (Apple Push Notification service) ----

const APNS_HOST = { production: "https://api.push.apple.com", sandbox: "https://api.sandbox.push.apple.com" }
const APNS_GONE_REASONS = new Set(["BadDeviceToken", "DeviceTokenNotForTopic", "Unregistered"])
const APNS_JWT_LIFETIME_MS = 50 * 60_000
const APNS_IDLE_MS = 5 * 60_000

export const apnsBody = (m: NativeMessage) => ({
    aps: {
        alert: { title: m.title, body: m.body },
        sound: m.alarm ? ALARM_SOUND_FILE : "default",
        badge: m.badge,
        "thread-id": m.tag,
        // Time-sensitive alerts break through Focus modes, like a real alarm.
        "interruption-level": m.alarm ? "time-sensitive" : "active",
    },
    url: m.url,
})

export const apnsHeaders = (m: NativeMessage, nowMs: number) => ({
    "apns-topic": env.APNS_BUNDLE_ID,
    "apns-push-type": "alert",
    "apns-priority": m.urgent ? "10" : "5",
    "apns-expiration": String(Math.floor(nowMs / 1000) + (m.urgent ? URGENT_TTL_S : NORMAL_TTL_S)),
    "apns-collapse-id": m.tag.slice(0, 64),
})

let apnsAuth: { value: string; madeAt: number } | null = null

const apnsJwt = () => {
    if (apnsAuth && Date.now() - apnsAuth.madeAt < APNS_JWT_LIFETIME_MS) return apnsAuth.value
    const value = jwt.sign({}, pem(env.APNS_PRIVATE_KEY), { algorithm: "ES256", issuer: env.APNS_TEAM_ID, keyid: env.APNS_KEY_ID })
    apnsAuth = { value, madeAt: Date.now() }
    return value
}

let apnsSession: ClientHttp2Session | null = null

const apnsClient = () => {
    if (apnsSession && !apnsSession.closed && !apnsSession.destroyed) return apnsSession
    const session = connect(env.APNS_SANDBOX ? APNS_HOST.sandbox : APNS_HOST.production)
    const forget = () => { if (apnsSession === session) apnsSession = null }
    session.on("error", (err) => { console.error("Apple push connection failed", err); forget() })
    session.on("close", forget)
    session.setTimeout(APNS_IDLE_MS, () => session.close())
    apnsSession = session
    return session
}

const sendApns = (token: string, m: NativeMessage): Promise<NativeSendResult> => new Promise((resolve) => {
    const req = apnsClient().request({
        ":method": "POST",
        ":path": `/3/device/${encodeURIComponent(token)}`,
        authorization: `bearer ${apnsJwt()}`,
        ...apnsHeaders(m, Date.now()),
    })
    let status = 0
    let text = ""
    req.setEncoding("utf8")
    req.setTimeout(REQUEST_TIMEOUT_MS, () => req.close())
    req.on("response", (headers) => { status = Number(headers[":status"] ?? 0) })
    req.on("data", (chunk: string) => { text += chunk })
    req.on("error", (err) => { console.error("Apple push failed", err); resolve("failed") })
    req.on("close", () => {
        if (status === 200) return resolve("sent")
        const reason = (() => { try { return (JSON.parse(text) as { reason?: string }).reason } catch { return undefined } })()
        if (status === 410 || (reason && APNS_GONE_REASONS.has(reason))) return resolve("gone")
        if (status) console.error("Apple push failed", status, reason)
        resolve("failed")
    })
    req.end(JSON.stringify(apnsBody(m)))
})

export const sendNative = async (platform: NativePushPlatform, token: string, m: NativeMessage): Promise<NativeSendResult> => {
    if (!platformConfigured(platform)) return "failed"
    try {
        return await (platform === "ANDROID" ? sendFcm(token, m) : sendApns(token, m))
    } catch (err) {
        console.error(`${platform === "ANDROID" ? "Firebase" : "Apple"} push failed`, err)
        return "failed"
    }
}
