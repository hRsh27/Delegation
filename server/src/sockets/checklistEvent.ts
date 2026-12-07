import { eq } from "drizzle-orm"
import { db } from "../config/db.js"
import { checklistInstanceAssignees } from "../db/schema/index.js"
import { emitRoomEvent, type RoomTarget } from "./roomFanout.js"
import { getIO } from "./socket.js"

type ChecklistRoomTarget = Pick<RoomTarget, "storeId">

const ALWAYS_TOLD = ["role:ADMIN", "role:PC", "role:OWNER"]

const instanceIdOf = (payload: unknown): string | null => {
    if (payload === null || typeof payload !== "object" || !("instanceId" in payload)) return null
    const id = (payload as { instanceId: unknown }).instanceId
    return typeof id === "string" && id ? id : null
}

/**
 * Tells each person on the run directly. The store room alone misses staff whose own store differs from the run's,
 * or who have none (exhibition teams travel), so a new or changed run would not show on their phone until a reload.
 * Anyone already told through the store or an admin room is skipped, so nobody refetches twice.
 */
export const notifyRunAssignees = async (event: string, storeId: string | null | undefined, instanceId: string, payload: unknown) => {
    const rows = await db.select({ userId: checklistInstanceAssignees.userId })
        .from(checklistInstanceAssignees)
        .where(eq(checklistInstanceAssignees.instanceId, instanceId))
    if (!rows.length) return
    const told = storeId ? [...ALWAYS_TOLD, `store:${storeId}`] : ALWAYS_TOLD
    getIO().to([...new Set(rows.map((r) => `user:${r.userId}`))]).except(told).emit(event, payload)
}

export const emitChecklistEvent = (event: string, target: ChecklistRoomTarget, payload: unknown) => {
    try {
        emitRoomEvent(event, target, payload)
    } catch (err) {
        console.error(`Failed to emit checklist socket event "${event}":`, err)
        return
    }
    const instanceId = instanceIdOf(payload)
    if (!instanceId) return
    notifyRunAssignees(event, target.storeId, instanceId, payload)
        .catch((err) => console.error(`Failed to tell the people on checklist run ${instanceId} about "${event}":`, err))
}
