import { describe, expect, it } from "vitest"
import type { DepartmentRow, PersonRow } from "../checklistReports/checklistReport.service.js"
import { NO_TEAM_ID, shapeTeams, teamWindows, type TeamPerson } from "./teamPerformance.js"

const figures = (completed: number, missed: number, open = 0) => ({ completed, missed, open, completionPct: completed + missed > 0 ? (completed / (completed + missed)) * 100 : null, compliancePct: null })
const team = (departmentId: string | null, department: string, ...f: Parameters<typeof figures>) => ({ departmentId, department, ...figures(...f) }) as DepartmentRow
const row = (userId: string, ...f: Parameters<typeof figures>) => ({ userId, ...figures(...f) }) as PersonRow
const person = (userId: string, teamId: string | null, isHead = false): TeamPerson => ({ userId, name: userId, avatarUrl: null, teamId, isHead })

describe("team performance", () => {
    it("takes the week and month around today, or the last whole ones", () => {
        expect(teamWindows("current", "2026-12-31")).toEqual({ week: { from: "2026-12-28", to: "2027-01-03" }, month: { from: "2026-12-01", to: "2026-12-31" } })
        expect(teamWindows("last", "2027-01-04")).toEqual({ week: { from: "2026-12-28", to: "2027-01-03" }, month: { from: "2026-12-01", to: "2026-12-31" } })
    })

    it("puts the lowest month first, with each head at the top of their team", () => {
        const month = { departments: [team("sales", "Sales", 9, 1), team("stores", "Stores", 5, 5), team(null, "No department", 0, 4)], people: [row("ana", 5, 0), row("bo", 4, 1), row("cy", 5, 5)] }
        const week = { departments: [team("sales", "Sales", 1, 1, 2)], people: [row("bo", 1, 1, 2)] }
        const teams = shapeTeams(week, month, [person("ana", "sales"), person("bo", "sales"), person("cy", "stores"), person("dee", "sales", true), person("eli", "sales", true)].map((p) => (p.userId === "ana" ? { ...p, isHead: true } : p)))
        expect(teams.map((t) => t.id)).toEqual(["stores", "sales", NO_TEAM_ID])
        const sales = teams[1]!
        expect(sales.heads.map((h) => h.userId)).toEqual(["ana", "dee", "eli"])
        // Dee and Eli had nothing to fill, so they are named as heads but have no row of their own.
        expect(sales.people.map((p) => p.userId)).toEqual(["ana", "bo"])
        expect(sales.week).toEqual({ filled: 1, missed: 1, open: 2, completionPct: 50, compliancePct: null })
        expect(sales.people[0]!.week.completionPct).toBeNull()
    })

    it("leaves out a department with nothing due", () => {
        const empty = { departments: [team("sales", "Sales", 0, 0)], people: [] }
        expect(shapeTeams(empty, empty, [person("ana", "sales")])).toEqual([])
    })
})
