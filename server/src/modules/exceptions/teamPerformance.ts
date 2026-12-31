import { periodAround } from "../checklistReports/reportPeriods.js"
import type { DepartmentRow, PersonRow, ReportMetrics } from "../checklistReports/checklistReport.service.js"

export const TEAM_PERIODS = ["current", "last"] as const
export type TeamPeriod = (typeof TEAM_PERIODS)[number]
export type TeamWindow = { from: string; to: string }
export type TeamWindows = { week: TeamWindow; month: TeamWindow }

/** Checklists that came due: filled + missed. One still open is in no percentage, the same as in Scores. */
export type TeamScore = { filled: number; missed: number; open: number; completionPct: number | null; compliancePct: number | null }

type Person = { userId: string; name: string; avatarUrl: string | null }
export type TeamMember = Person & { isHead: boolean; week: TeamScore; month: TeamScore }
export type TeamRow = { id: string; name: string; heads: Person[]; week: TeamScore; month: TeamScore; people: TeamMember[] }

/** An active person. `teamId` is the department their work counts in. */
export type TeamPerson = Person & { teamId: string | null; isHead: boolean }
type Report = { people: readonly PersonRow[]; departments: readonly DepartmentRow[] }

export const NO_TEAM_ID = "no-department"

const dayBefore = (day: string) => new Date(Date.parse(`${day}T00:00:00.000Z`) - 86_400_000).toISOString().slice(0, 10)

/** The week and the month around today, or the last whole ones before them. */
export const teamWindows = (period: TeamPeriod, today: string): TeamWindows => {
    const around = (kind: "week" | "month") => {
        const current = periodAround(kind, today)
        return period === "current" ? current : periodAround(kind, dayBefore(current.from))
    }
    return { week: around("week"), month: around("month") }
}

const scoreOf = (m: ReportMetrics | undefined): TeamScore => ({
    filled: m?.completed ?? 0,
    missed: m?.missed ?? 0,
    open: m?.open ?? 0,
    completionPct: m?.completionPct ?? null,
    compliancePct: m?.compliancePct ?? null,
})
const hasWork = ({ week, month }: { week: TeamScore; month: TeamScore }) => [week, month].some((s) => s.filled + s.missed + s.open > 0)
const lowestFirst = (a: { name: string; month: TeamScore }, b: { name: string; month: TeamScore }) =>
    (a.month.completionPct ?? 101) - (b.month.completionPct ?? 101) || a.name.localeCompare(b.name)

/** Each department with its head and its people, the lowest month first. */
export const shapeTeams = (week: Report, month: Report, people: readonly TeamPerson[]): TeamRow[] => {
    const byTeam = new Map<string, TeamPerson[]>()
    for (const person of people) {
        const id = person.teamId ?? NO_TEAM_ID
        const list = byTeam.get(id)
        if (list) list.push(person)
        else byTeam.set(id, [person])
    }
    const personIn = (report: Report) => new Map(report.people.map((p) => [p.userId, p]))
    const teamIn = (report: Report) => new Map(report.departments.map((d) => [d.departmentId ?? NO_TEAM_ID, d]))
    const [weekPeople, monthPeople, weekTeams, monthTeams] = [personIn(week), personIn(month), teamIn(week), teamIn(month)]

    return [...new Set([...weekTeams.keys(), ...monthTeams.keys()])]
        .map((id): TeamRow => {
            const members = byTeam.get(id) ?? []
            return {
                id,
                name: (monthTeams.get(id) ?? weekTeams.get(id))!.department,
                heads: members.filter((p) => p.isHead).map(({ userId, name, avatarUrl }) => ({ userId, name, avatarUrl })),
                week: scoreOf(weekTeams.get(id)),
                month: scoreOf(monthTeams.get(id)),
                people: members
                    .map(({ userId, name, avatarUrl, isHead }): TeamMember => ({ userId, name, avatarUrl, isHead, week: scoreOf(weekPeople.get(userId)), month: scoreOf(monthPeople.get(userId)) }))
                    .filter(hasWork)
                    .sort((a, b) => Number(b.isHead) - Number(a.isHead) || lowestFirst(a, b)),
            }
        })
        .filter(hasWork)
        .sort((a, b) => Number(a.id === NO_TEAM_ID) - Number(b.id === NO_TEAM_ID) || lowestFirst(a, b))
}
