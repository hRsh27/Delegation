import { describe, expect, it } from "vitest"
import { approveAccessSchema, declineAccessSchema, requestAccessSchema } from "./accessRequest.validation.js"

const request = { firstName: "Asha", email: "Asha@Example.com", password: "Strong123" }

describe("requestAccessSchema", () => {
    it("lower-cases the email and turns blank optional text into null", () => {
        const parsed = requestAccessSchema.parse({ ...request, lastName: "", note: "  " })
        expect(parsed.email).toBe("asha@example.com")
        expect(parsed.lastName).toBeNull()
        expect(parsed.note).toBeNull()
    })

    it("rejects a weak password", () => {
        expect(requestAccessSchema.safeParse({ ...request, password: "weak" }).success).toBe(false)
    })

    it("rejects a missing name", () => {
        expect(requestAccessSchema.safeParse({ ...request, firstName: " " }).success).toBe(false)
    })
})

describe("approveAccessSchema", () => {
    it("allows ordinary roles", () => {
        expect(approveAccessSchema.parse({ role: "USER" }).role).toBe("USER")
    })

    it.each(["ADMIN", "OWNER"])("never grants %s from a request", (role) => {
        expect(approveAccessSchema.safeParse({ role }).success).toBe(false)
    })
})

describe("declineAccessSchema", () => {
    it("treats an empty note as no note", () => {
        expect(declineAccessSchema.parse({ note: "" }).note).toBeNull()
    })
})
