import { z } from "zod"
import { GENDERS } from "../../db/schema/core.js"

const nameSchema = z.string().trim().min(1, "Give the dress type a name").max(80, "Keep the name under 80 characters")

export const createDressTypeSchema = z.object({
    name: nameSchema,
    gender: z.enum(GENDERS).nullable().optional(),
})

export const updateDressTypeSchema = z.object({
    name: nameSchema.optional(),
    gender: z.enum(GENDERS).nullable().optional(),
    isActive: z.boolean().optional(),
})

const personIds = z.array(z.string().min(1).max(191)).max(500).default([]).transform((ids) => [...new Set(ids)])

export const changeDressTypePeopleSchema = z.object({
    /** A dress type's own id, or the id the overview gives an audit's list. */
    id: z.string().min(1).max(300),
    join: personIds,
    leave: personIds,
    /** Whoever joins comes off the other lists of the same audit. */
    onlyHere: z.boolean().default(true),
}).refine((v) => v.join.length + v.leave.length > 0, "Pick at least one person to add or take off")
    .refine((v) => !v.join.some((id) => v.leave.includes(id)), "The same person can't be added and taken off")

export type ChangeDressTypePeopleInput = z.infer<typeof changeDressTypePeopleSchema>
export type CreateDressTypeInput = z.infer<typeof createDressTypeSchema>
export type UpdateDressTypeInput = z.infer<typeof updateDressTypeSchema>
