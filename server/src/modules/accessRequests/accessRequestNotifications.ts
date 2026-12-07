import { and, eq } from "drizzle-orm"
import { db } from "../../config/db.js"
import { env } from "../../config/env.js"
import { sendMail } from "../../config/mailer.js"
import { users } from "../../db/schema/core.js"
import { notifyMany } from "../notifications/notificationCore.js"
import { settingsService } from "../settings/settings.service.js"
import { escapeHtml } from "../../utils/escapeHtml.js"

export const ACCESS_REQUESTED = "ACCESS_REQUESTED"

const activeAdminIds = async () =>
    (await db.select({ id: users.id }).from(users).where(and(eq(users.role, "ADMIN"), eq(users.isActive, true)))).map((u) => u.id)

export const notifyAccessRequested = async (name: string, email: string) => {
    await notifyMany(await activeAdminIds(), {
        type: ACCESS_REQUESTED,
        title: "New access request",
        message: `${name} (${email}) asked for an account. Approve or decline it in People.`,
    })
}

const DECISION_MAIL = {
    approved: {
        subject: (org: string) => `Your ${org} account is ready`,
        body: (name: string, org: string) =>
            `<p>Hi ${escapeHtml(name)},</p><p>Your request to join ${escapeHtml(org)} was approved. Sign in with your email and the password you chose.</p><p><a href="${escapeHtml(env.CLIENT_URL)}/login">Sign in</a></p>`,
    },
    declined: {
        subject: (org: string) => `Your ${org} access request`,
        body: (name: string, org: string, note?: string | null) =>
            `<p>Hi ${escapeHtml(name)},</p><p>Your request to join ${escapeHtml(org)} was not approved.${note ? ` Note: ${escapeHtml(note)}` : ""}</p><p>If you think this is a mistake, contact your manager.</p>`,
    },
} as const

export const mailAccessDecision = async (decision: keyof typeof DECISION_MAIL, to: string, name: string, note?: string | null) => {
    if (!env.SMTP_HOST) return
    const org = settingsService.getCached().orgName
    const mail = DECISION_MAIL[decision]
    await sendMail({ to, subject: mail.subject(org), html: mail.body(name, org, note) })
}
