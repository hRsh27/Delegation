import express from "express"
import request from "supertest"
import { describe, expect, it } from "vitest"
import { apiSecurityHeaders, uploadSecurityHeaders } from "./securityHeaders.js"

const app = express()
app.use(apiSecurityHeaders())
app.use("/uploads", uploadSecurityHeaders("https://karyaos.in/"), (_req, res) => { res.send("file") })
app.get("/data", (_req, res) => { res.json({ ok: true }) })

describe("security headers", () => {
    it("locks API responses down", async () => {
        const res = await request(app).get("/data")
        expect(res.headers["strict-transport-security"]).toBe("max-age=63072000; includeSubDomains; preload")
        expect(res.headers["content-security-policy"]).toBe("default-src 'none';base-uri 'none';form-action 'none';frame-ancestors 'none'")
        expect(res.headers["x-frame-options"]).toBe("DENY")
        expect(res.headers["x-content-type-options"]).toBe("nosniff")
        expect(res.headers["referrer-policy"]).toBe("no-referrer")
        expect(res.headers["permissions-policy"]).toContain("camera=()")
        expect(res.headers["x-powered-by"]).toBeUndefined()
    })

    it("lets only the app frame uploads, and never run their scripts", async () => {
        const res = await request(app).get("/uploads/a.pdf")
        const csp = res.headers["content-security-policy"]
        expect(csp).toContain("frame-ancestors 'self' https://karyaos.in")
        expect(csp).toContain("default-src 'none'")
        expect(csp).not.toContain("script-src")
        expect(res.headers["x-frame-options"]).toBeUndefined()
        expect(res.headers["strict-transport-security"]).toContain("max-age=63072000")
    })
})
