import { describe, expect, it } from "vitest"
import { daysInside, summariseLeave, type LeaveStatRow } from "./leaveStats.js"

const row = (over: Partial<LeaveStatRow>): LeaveStatRow => ({
    userId: "u1", startDate: "2026-12-01", endDate: "2026-12-01", dayPart: "FULL", status: "APPROVED", departmentId: "d1", departmentName: "Sales", ...over,
})

describe("daysInside", () => {
    it("counts both ends and clips to the window", () => {
        expect(daysInside("2026-12-01", "2026-12-03", "2026-12-01", "2026-12-31")).toBe(3)
        expect(daysInside("2026-11-28", "2026-12-02", "2026-12-01", "2026-12-31")).toBe(2)
        expect(daysInside("2026-12-30", "2027-01-04", "2026-12-01", "2026-12-31")).toBe(2)
        expect(daysInside("2026-11-01", "2026-11-05", "2026-12-01", "2026-12-31")).toBe(0)
    })
})

describe("summariseLeave", () => {
    it("counts statuses, and people and days from approved leave only", () => {
        const stats = summariseLeave([
            row({ startDate: "2026-12-01", endDate: "2026-12-03" }),
            row({ userId: "u2", departmentId: "d2", departmentName: "Accounts", startDate: "2026-12-05", endDate: "2026-12-05" }),
            row({ userId: "u1", startDate: "2026-12-10", endDate: "2026-12-11" }),
            row({ userId: "u3", status: "PENDING" }),
            row({ userId: "u4", status: "PENDING_FINAL" }),
            row({ userId: "u5", status: "DECLINED" }),
        ], "2026-12-01", "2026-12-31")
        expect(stats).toMatchObject({ total: 6, approved: 3, pending: 2, declined: 1, people: 2, personDays: 6 })
        expect(stats.byDepartment).toEqual([
            { id: "d1", name: "Sales", people: 1, personDays: 5 },
            { id: "d2", name: "Accounts", people: 1, personDays: 1 },
        ])
    })

    it("counts half a day as 0.5", () => {
        const stats = summariseLeave([row({ dayPart: "FIRST_HALF" }), row({ userId: "u2", endDate: "2026-12-02" })], "2026-12-01", "2026-12-31")
        expect(stats).toMatchObject({ people: 2, personDays: 2.5 })
    })

    it("groups people without a department together", () => {
        const stats = summariseLeave([row({ departmentId: null, departmentName: null })], "2026-12-01", "2026-12-31")
        expect(stats.byDepartment).toEqual([{ id: null, name: "No department", people: 1, personDays: 1 }])
    })
})
