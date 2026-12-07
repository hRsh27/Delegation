import { z } from "zod"

const ids = z.array(z.string().trim().min(1).max(191)).max(500).default([])

export const updateNaPolicySchema = z.object({
    departmentIds: ids,
    storeIds: ids,
    naAllowed: z.boolean().optional(),
    naCommentRequired: z.boolean().optional(),
})
    .refine((v) => v.departmentIds.length + v.storeIds.length > 0, { message: "Pick at least one department or store." })
    .refine((v) => v.naAllowed !== undefined || v.naCommentRequired !== undefined, { message: "Say what to change." })

export type UpdateNaPolicyInput = z.infer<typeof updateNaPolicySchema>
