import { describe, expect, it } from "vitest"
import { ALARM_CHANNEL_ID, GENERAL_CHANNEL_ID, apnsBody, apnsHeaders, fcmBody, fcmTokenGone, type NativeMessage } from "./nativePush.js"

const alarm: NativeMessage = { title: "Opening checklist", body: "Closes in 10 min", url: "/checklists/c1", tag: "n-CHECKLIST_ALARM-c1", alarm: true, urgent: true, badge: 3 }
const update: NativeMessage = { ...alarm, title: "New comment", tag: "n-COMMENT-t1", alarm: false, urgent: false, badge: 1 }

describe("fcmBody", () => {
    it("rings an alarm on the alarm channel with the bundled tone at high priority", () => {
        const { message } = fcmBody("tok", alarm)
        expect(message.token).toBe("tok")
        expect(message.data).toEqual({ url: "/checklists/c1", tag: alarm.tag, alarm: "1" })
        expect(message.android.priority).toBe("HIGH")
        expect(message.android.ttl).toBe("7200s")
        expect(message.android.notification).toMatchObject({ channel_id: ALARM_CHANNEL_ID, sound: "checklist_alarm", visibility: "PUBLIC", notification_count: 3 })
    })

    it("sends an ordinary update on the general channel with the phone's own sound", () => {
        const { message } = fcmBody("tok", update)
        expect(message.android.priority).toBe("NORMAL")
        expect(message.android.notification).toMatchObject({ channel_id: GENERAL_CHANNEL_ID, default_sound: true, visibility: "PRIVATE" })
        expect(message.android.notification).not.toHaveProperty("sound")
    })
})

describe("fcmTokenGone", () => {
    it("drops tokens Firebase no longer knows", () => {
        expect(fcmTokenGone(404, null)).toBe(true)
        expect(fcmTokenGone(400, { error: { details: [{ errorCode: "UNREGISTERED" }] } })).toBe(true)
    })

    it("keeps tokens on other failures", () => {
        expect(fcmTokenGone(500, null)).toBe(false)
        expect(fcmTokenGone(400, { error: { details: [{ errorCode: "INVALID_ARGUMENT" }] } })).toBe(false)
    })
})

describe("apnsBody", () => {
    it("plays the alarm tone and breaks through Focus for alarms", () => {
        expect(apnsBody(alarm)).toEqual({
            aps: { alert: { title: alarm.title, body: alarm.body }, sound: "checklist_alarm.wav", badge: 3, "thread-id": alarm.tag, "interruption-level": "time-sensitive" },
            url: "/checklists/c1",
        })
    })

    it("uses the default sound for ordinary updates", () => {
        expect(apnsBody(update).aps).toMatchObject({ sound: "default", "interruption-level": "active" })
    })
})

describe("apnsHeaders", () => {
    const now = Date.UTC(2026, 11, 11, 4, 30)

    it("sends alarms right away and lets them expire after two hours", () => {
        expect(apnsHeaders(alarm, now)).toEqual({
            "apns-topic": "in.karyaos.app",
            "apns-push-type": "alert",
            "apns-priority": "10",
            "apns-expiration": String(now / 1000 + 7200),
            "apns-collapse-id": alarm.tag,
        })
    })

    it("lets ordinary updates wait for power and keeps the collapse id within Apple's 64 bytes", () => {
        const headers = apnsHeaders({ ...update, tag: "x".repeat(80) }, now)
        expect(headers["apns-priority"]).toBe("5")
        expect(headers["apns-expiration"]).toBe(String(now / 1000 + 43200))
        expect(headers["apns-collapse-id"]).toHaveLength(64)
    })
})
