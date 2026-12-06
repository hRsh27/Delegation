import { z } from "zod"
import { ROLES, type Role } from "../../db/schema/core.js"
import { objectId } from "../../utils/index.js"
import { emailSchema, passwordSchema } from "../users/user.validation.js"
import { phoneSchema } from "../users/phone.js"

const GRANTABLE_ROLES = ROLES.filter((role): role is Exclude<Role, "ADMIN" | "OWNER"> => role !== "ADMIN" && role !== "OWNER")

export const requestAccessSchema = z.object({
    firstName: z.string().trim().min(1, "Name is required").max(191),
    lastName: z.string().trim().max(191).optional().transform((v) => v || null),
    email: emailSchema,
    phone: phoneSchema.optional(),
    password: passwordSchema,
    note: z.string().trim().max(500).optional().transform((v) => v || null),
})

export const approveAccessSchema = z.object({
    role: z.enum(GRANTABLE_ROLES as [typeof GRANTABLE_ROLES[number], ...typeof GRANTABLE_ROLES[number][]]),
    customRoleId: objectId.nullable().optional(),
    departmentId: objectId.optional(),
    storeId: objectId.optional(),
    reportsToId: objectId.nullable().optional(),
})

export const declineAccessSchema = z.object({
    note: z.string().trim().max(191).optional().transform((v) => v || null),
})

export const listAccessQuerySchema = z.object({
    status: z.enum(["PENDING", "APPROVED", "DECLINED"]).default("PENDING"),
})

export type RequestAccessInput = z.infer<typeof requestAccessSchema>
export type ApproveAccessInput = z.infer<typeof approveAccessSchema>
