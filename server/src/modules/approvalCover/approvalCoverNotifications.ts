import { env } from "../../config/env.js"
import { notifyMany } from "../notifications/notificationCore.js"

const DAY = new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short", timeZone: "UTC" })

/** An org-local "4 Jan" for a cover boundary. */
const dayText = (at: Date) => DAY.format(new Date(at.getTime() + env.CHECKLIST_TIMEZONE_OFFSET_MINUTES * 60_000))

type CoverNotice = { fromUserId: string; toUserId: string; fromName: string; toName: string }

export const notifyCoverStarted = async (cover: CoverNotice & { startsAt: Date; endsAt: Date; note: string | null }, now: Date = new Date()) => {
    const window = cover.startsAt.getTime() > now.getTime()
        ? `From ${dayText(cover.startsAt)} to ${dayText(cover.endsAt)}`
        : `Until ${dayText(cover.endsAt)}`
    const note = cover.note ? ` Note: "${cover.note}"` : ""
    await notifyMany([cover.toUserId], {
        type: "APPROVAL_COVER_STARTED",
        title: `You approve for ${cover.fromName}`,
        message: `${window} you can decide on ${cover.fromName}'s checklists, tickets and delegations, and you get their reminders.${note}`,
    })
}

export const notifyCoverStopped = async (cover: CoverNotice, actor: { id: string; name: string }) => {
    const by = actor.id === cover.fromUserId || actor.id === cover.toUserId ? "" : ` ${actor.name} stopped it.`
    const sends: Promise<unknown>[] = []
    if (actor.id !== cover.fromUserId) {
        sends.push(notifyMany([cover.fromUserId], {
            type: "APPROVAL_COVER_STOPPED",
            title: "Approval cover stopped",
            message: `${cover.toName} no longer approves for you, so your approvals come back to you.${by}`,
        }))
    }
    if (actor.id !== cover.toUserId) {
        sends.push(notifyMany([cover.toUserId], {
            type: "APPROVAL_COVER_STOPPED",
            title: "Approval cover stopped",
            message: `You no longer approve for ${cover.fromName}.${by}`,
        }))
    }
    await Promise.all(sends)
}

export const notifyCoverRestored = async (cover: CoverNotice & { endsAt: Date }, actorId: string) => {
    const until = dayText(cover.endsAt)
    const sends: Promise<unknown>[] = []
    if (actorId !== cover.fromUserId) {
        sends.push(notifyMany([cover.fromUserId], {
            type: "APPROVAL_COVER_RESTORED",
            title: "Approval cover back on",
            message: `The stop was undone. ${cover.toName} approves for you again until ${until}.`,
        }))
    }
    if (actorId !== cover.toUserId) {
        sends.push(notifyMany([cover.toUserId], {
            type: "APPROVAL_COVER_RESTORED",
            title: "Approval cover back on",
            message: `The stop was undone. You approve for ${cover.fromName} again until ${until}.`,
        }))
    }
    await Promise.all(sends)
}
