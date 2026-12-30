import { env } from "../../config/env.js"
import { departmentHeadIds } from "../departments/departmentTeams.js"
import { leaveUserIdsOn } from "./leaveLookup.js"
import { activeVerifierIds, formatWaiting, notifyMany } from "../notifications/notificationCore.js"

const DAY = new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short", timeZone: "UTC" })

export const leaveRangeText = (startDate: string, endDate: string) => {
    const from = DAY.format(new Date(`${startDate}T00:00:00Z`))
    return startDate === endDate ? from : `${from} to ${DAY.format(new Date(`${endDate}T00:00:00Z`))}`
}

const MOMENT = new Intl.DateTimeFormat("en-IN", { weekday: "short", day: "numeric", month: "short", hour: "numeric", minute: "2-digit", timeZone: "UTC" })

/** An org-local "Tue, 16 Dec, 10:00 am" for the automatic approval time. */
export const leaveMomentText = (at: Date) => MOMENT.format(new Date(at.getTime() + env.CHECKLIST_TIMEZONE_OFFSET_MINUTES * 60_000))

type Person = { id: string; name: string; departmentId: string | null }

/** Everyone who can decide on this person's leave: the heads of the department, Admin and PC. */
const approversFor = async (person: Pick<Person, "id" | "departmentId">) => {
    const [heads, desk] = await Promise.all([
        person.departmentId ? departmentHeadIds([person.departmentId], [person.id]) : [],
        activeVerifierIds(),
    ])
    return [...new Set([...heads, ...desk])].filter((id) => id !== person.id)
}

export const notifyLeaveRequested = async (person: Person, startDate: string, endDate: string, autoApproveAt: Date) => {
    await notifyMany(await approversFor(person), {
        type: "LEAVE_REQUESTED",
        title: "Leave request",
        message: `${person.name} asked for leave on ${leaveRangeText(startDate, endDate)}. Approve or decline it on the Leave page. If nobody decides, it is approved automatically on ${leaveMomentText(autoApproveAt)}.`,
    })
}

/** Tells the person, and the other approvers so that nobody opens a request that is already settled. */
export const notifyLeaveDecided = async (person: Person, approved: boolean, by: { id: string; name: string }, startDate: string, endDate: string, note: string | null) => {
    const range = leaveRangeText(startDate, endDate)
    await notifyMany([person.id], {
        type: approved ? "LEAVE_APPROVED" : "LEAVE_DECLINED",
        title: approved ? "Leave approved" : "Leave declined",
        message: approved
            ? `${by.name} approved your leave on ${range}. Your checklists are skipped on those days.`
            : `${by.name} declined your leave on ${range}.${note ? ` Note: ${note}` : ""}`,
    })
    await notifyMany((await approversFor(person)).filter((id) => id !== by.id), {
        type: "LEAVE_DECIDED",
        title: approved ? "Leave approved" : "Leave declined",
        message: `${by.name} ${approved ? "approved" : "declined"} ${person.name}'s leave on ${range}.`,
    })
}

/** Nobody decided in time: tell the person and whoever should have decided. */
export const notifyLeaveAutoApproved = async (person: Person, startDate: string, endDate: string) => {
    const range = leaveRangeText(startDate, endDate)
    await notifyMany([person.id], {
        type: "LEAVE_APPROVED",
        title: "Leave approved automatically",
        message: `Your leave on ${range} was approved automatically because nobody decided in time. Your checklists are skipped on those days.`,
    })
    await notifyMany(await approversFor(person), {
        type: "LEAVE_AUTO_APPROVED",
        title: "Leave approved automatically",
        message: `${person.name}'s leave on ${range} was approved automatically because nobody decided in time. You can still remove it on the Leave page.`,
    })
}

type WaitingLeave = { person: Person; startDate: string; endDate: string; hours: number; autoApproveAt: Date }

/** Reminds everyone who can decide, apart from those who are on leave themselves today. */
export const notifyLeaveReminder = async (leave: WaitingLeave, today: string) => {
    const approvers = await approversFor(leave.person)
    const away = await leaveUserIdsOn(today, approvers)
    await notifyMany(approvers.filter((id) => !away.has(id)), {
        type: "LEAVE_REMINDER",
        title: "Leave request still waiting",
        message: `${leave.person.name} asked for leave on ${leaveRangeText(leave.startDate, leave.endDate)} and has waited ${formatWaiting(leave.hours)}. It is approved automatically on ${leaveMomentText(leave.autoApproveAt)} unless you decline it first.`,
    })
}
