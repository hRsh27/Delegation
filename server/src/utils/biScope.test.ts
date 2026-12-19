import { describe, expect, it } from "vitest"
import { biScopeFor } from "./biScope.js"

describe("biScopeFor", () => {
    it("keeps the org desk's own filters", () => {
        expect(biScopeFor({ role: "PC" }, { storeId: "s1", departmentId: "d1" })).toEqual({ storeId: "s1", departmentId: "d1" })
    })

    it("pins a head to their own department, whatever they asked for", () => {
        expect(biScopeFor({ role: "MANAGER", departmentId: "mine" }, { storeId: "s1", departmentId: "other" })).toEqual({ departmentId: "mine" })
    })

    it("refuses a head with no department and everyone else", () => {
        expect(() => biScopeFor({ role: "SENIOR" }, {})).toThrow()
        expect(() => biScopeFor({ role: "USER", departmentId: "d1" }, {})).toThrow()
    })
})
