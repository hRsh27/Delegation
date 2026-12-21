import { afterAll, beforeAll, describe, expect, it } from "vitest"
import { createId } from "@paralleldrive/cuid2"
import { eq } from "drizzle-orm"
import { db } from "../../config/db.js"
import { stores } from "../../db/schema/core.js"
import { checklistDefinitions } from "../../db/schema/checklistDefinition.js"
import { checklistInstanceAssignees, checklistInstanceImages, checklistInstanceItems, checklistInstances } from "../../db/schema/checklistInstance.js"
import type { AccessTokenPayload } from "../../middleware/auth/auth.js"
import { assertThrowawayDatabase, createTestUsers, removeTestUsers } from "../../test/integrationHarness.js"
import { settingsService } from "../settings/settings.service.js"
import { checklistInstanceImageService } from "../checklistInstanceImages/checklistInstanceImage.service.js"
import { setItemDone } from "./checklistInstanceActions.js"
import { refreshPhotoRating, unscoredPhotoQuestions } from "./photoRating.js"

const storeId = createId()
const definitionId = createId()
const instanceId = createId()
const itemId = createId()
let auditor: AccessTokenPayload
let userIds: string[] = []

const addPhoto = async () => {
    const id = createId()
    await db.insert(checklistInstanceImages).values({
        id, url: `/uploads/checklist-instances/${id}.jpg`, sizeBytes: 10, mimeType: "image/jpeg", captureMethod: "LIVE",
        checklistInstanceItemId: itemId, uploadedBy: auditor.sub,
    })
    return id
}
const item = async () => (await db.select().from(checklistInstanceItems).where(eq(checklistInstanceItems.id, itemId)))[0]!

beforeAll(async () => {
    assertThrowawayDatabase()
    await settingsService.init()
    const [auditorRow, adminRow] = await createTestUsers(["USER", "ADMIN"])
    userIds = [auditorRow!.id, adminRow!.id]
    auditor = { sub: auditorRow!.id, role: "USER" }
    await db.insert(stores).values({ id: storeId, name: `Photo rating ${storeId}` })
    const now = Date.now()
    await db.insert(checklistDefinitions).values({ id: definitionId, name: "Store audit", recurrence: "DAILY", scoringMode: "POINTS", startDate: new Date(now - 86_400_000), createdBy: adminRow!.id })
    await db.insert(checklistInstances).values({
        id: instanceId, definitionId, title: "Store audit", recurrence: "DAILY", storeId, periodKey: instanceId, scopeKey: instanceId,
        periodStart: new Date(now - 3_600_000), periodEnd: new Date(now + 86_400_000),
    })
    await db.insert(checklistInstanceAssignees).values({ instanceId, userId: auditor.sub })
    await db.insert(checklistInstanceItems).values({ id: itemId, instanceId, label: "Window display", itemType: "RATING", ratingScale: 5, requiredImageCount: 2 })
})

afterAll(async () => {
    await db.delete(checklistInstances).where(eq(checklistInstances.id, instanceId))
    await db.delete(checklistDefinitions).where(eq(checklistDefinitions.id, definitionId))
    await removeTestUsers(userIds)
    await db.delete(stores).where(eq(stores.id, storeId))
})

describe("scoring each photo on a rating question", () => {
    let first: string
    let second: string

    it("won't finish before every required photo is there", async () => {
        first = await addPhoto()
        await expect(setItemDone(itemId, true, auditor)).rejects.toThrow("Add 1 more photo and score it first.")
    })

    it("won't finish while a photo has no score", async () => {
        second = await addPhoto()
        await checklistInstanceImageService.score(first, 5, auditor)
        await expect(setItemDone(itemId, true, auditor)).rejects.toThrow("1 photo still needs a score.")
        expect(await unscoredPhotoQuestions(instanceId)).toEqual(["Window display"])
    })

    it("refuses a score outside the scale", async () => {
        await expect(checklistInstanceImageService.score(second, 6, auditor)).rejects.toThrow("between 1 and 5")
    })

    it("finishes with the average of the photo scores, whatever value was sent", async () => {
        await checklistInstanceImageService.score(second, 4, auditor)
        await setItemDone(itemId, true, auditor, { numericValue: 1 })
        expect(await item()).toMatchObject({ isDone: true, numericValue: 4.5 })
        expect(await unscoredPhotoQuestions(instanceId)).toEqual([])
    })

    it("locks the scores once the question is finished", async () => {
        await expect(checklistInstanceImageService.score(first, 1, auditor)).rejects.toThrow("scores are locked")
    })

    it("keeps the average in step when the reviewer fails a photo", async () => {
        await db.update(checklistInstanceImages).set({ reviewStatus: "REJECTED" }).where(eq(checklistInstanceImages.id, second))
        expect(await refreshPhotoRating(itemId)).toBe(true)
        expect((await item()).numericValue).toBe(5)
    })
})
