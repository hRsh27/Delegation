import { beforeEach, describe, expect, it, vi } from "vitest"

const state = vi.hoisted(() => ({
    envKeys: { VAPID_PUBLIC_KEY: "", VAPID_PRIVATE_KEY: "", VAPID_SUBJECT: "" },
    rows: [] as { publicKey: string; privateKey: string }[],
    inserts: 0,
    failSelect: 0,
    raceRow: null as { publicKey: string; privateKey: string } | null,
}))

vi.mock("../../config/env.js", () => ({
    env: {
        get VAPID_PUBLIC_KEY() { return state.envKeys.VAPID_PUBLIC_KEY },
        get VAPID_PRIVATE_KEY() { return state.envKeys.VAPID_PRIVATE_KEY },
        get VAPID_SUBJECT() { return state.envKeys.VAPID_SUBJECT },
        CHECKLIST_TIMEZONE_OFFSET_MINUTES: 330,
    },
}))

vi.mock("../../config/db.js", () => {
    const select = () => ({
        from: () => ({
            where: () => ({
                limit: async () => {
                    if (state.failSelect > 0) {
                        state.failSelect -= 1
                        throw new Error("db down")
                    }
                    return state.rows.slice(0, 1)
                },
            }),
        }),
    })
    const insert = () => ({
        values: (row: { publicKey: string; privateKey: string }) => ({
            onDuplicateKeyUpdate: async () => {
                state.inserts += 1
                if (state.rows.length === 0) state.rows.push(state.raceRow ?? { publicKey: row.publicKey, privateKey: row.privateKey })
            },
        }),
    })
    return { db: { select, insert } }
})

vi.mock("./urgentEmail.js", () => ({ ALARM_TYPE: "ALARM", URGENT_TYPE: /URGENT/, emailUrgentWithoutPush: async () => undefined }))
vi.mock("../checklistInstances/checklistAlarmToken.js", () => ({ signAlarmSnoozeToken: () => "token" }))

const setVapidDetails = vi.fn()
vi.mock("web-push", () => ({
    default: {
        setVapidDetails: (...args: unknown[]) => setVapidDetails(...args),
        generateVAPIDKeys: () => ({ publicKey: "generated-public", privateKey: "generated-private" }),
        sendNotification: async () => undefined,
    },
}))

const load = async () => (await import("./push.service.js")).pushService

describe("pushService keys", () => {
    beforeEach(() => {
        vi.resetModules()
        setVapidDetails.mockClear()
        vi.spyOn(console, "log").mockImplementation(() => undefined)
        vi.spyOn(console, "error").mockImplementation(() => undefined)
        state.envKeys.VAPID_PUBLIC_KEY = ""
        state.envKeys.VAPID_PRIVATE_KEY = ""
        state.rows = []
        state.inserts = 0
        state.failSelect = 0
        state.raceRow = null
    })

    it("uses the keys from .env when they are set", async () => {
        state.envKeys.VAPID_PUBLIC_KEY = "env-public"
        state.envKeys.VAPID_PRIVATE_KEY = "env-private"
        const push = await load()
        expect(await push.publicKey()).toBe("env-public")
        expect(state.inserts).toBe(0)
    })

    it("reuses a key pair already saved in the database", async () => {
        state.rows = [{ publicKey: "saved-public", privateKey: "saved-private" }]
        const push = await load()
        expect(await push.isConfigured()).toBe(true)
        expect(await push.publicKey()).toBe("saved-public")
        expect(state.inserts).toBe(0)
        expect(setVapidDetails).toHaveBeenCalledWith(expect.any(String), "saved-public", "saved-private")
    })

    it("makes and saves a pair once when there is none", async () => {
        const push = await load()
        expect(await push.publicKey()).toBe("generated-public")
        expect(await push.publicKey()).toBe("generated-public")
        expect(state.inserts).toBe(1)
        expect(state.rows).toEqual([{ publicKey: "generated-public", privateKey: "generated-private" }])
    })

    it("keeps the pair another process saved first", async () => {
        // Another process inserts between this one's read and its insert, so this insert is ignored.
        state.raceRow = { publicKey: "other-public", privateKey: "other-private" }
        const push = await load()
        expect(await push.publicKey()).toBe("other-public")
        expect(setVapidDetails).toHaveBeenCalledWith(expect.any(String), "other-public", "other-private")
    })

    it("tries again after the database was unreachable", async () => {
        state.failSelect = 1
        const push = await load()
        expect(await push.isConfigured()).toBe(false)
        expect(await push.isConfigured()).toBe(true)
    })
})
