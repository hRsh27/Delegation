import path from "node:path"
import fs from "node:fs"
import { db } from "../../config/db.js"
import { tasks, taskAdditionalAssignees, taskComments, taskCommentAttachments, taskAttachments } from "../../db/schema/index.js"
import { users } from "../../db/schema/core.js"
import { eq, and, asc, inArray, type SQL } from "drizzle-orm"
import { createId } from "@paralleldrive/cuid2"
import { AppError } from "../../utils/AppError.js"
import { notificationService, notifySafely } from "../notifications/notification.service.js"
import type { AccessTokenPayload } from "../../middleware/auth/auth.js"
import type { CreateTaskCommentInput } from "./taskComment.validation.js"
import { emitTaskEvent } from "../../sockets/taskEvent.js"
import { NOT_DELETED, buildVisibilityCondition } from "../tasks/taskAccess.js"

/** Whoever can open a delegation can read its remarks and write one. */
const findVisibleTask = async (taskId: string, user: AccessTokenPayload) => {
    const [task] = await db.select().from(tasks)
        .where(and(eq(tasks.id, taskId), NOT_DELETED, await buildVisibilityCondition(user)))
        .limit(1);
    if (!task) throw AppError.notFound("Delegation not found");
    return task;
};

const findCommentsWithDetails = async (where: SQL) => {
    const rows = await db.select({
        comment: taskComments,
        author: { id: users.id, firstName: users.firstName, lastName: users.lastName, email: users.email, role: users.role },
    })
        .from(taskComments)
        .leftJoin(users, eq(taskComments.authorId, users.id))
        .where(where)
        .orderBy(asc(taskComments.createdAt));
    if (!rows.length) return [];

    const commentIds = rows.map((r) => r.comment.id);
    const attachmentRows = await db.select().from(taskCommentAttachments).where(inArray(taskCommentAttachments.commentId, commentIds));
    const attachmentsByComment = new Map<string, typeof attachmentRows>();
    for (const a of attachmentRows) {
        const list = attachmentsByComment.get(a.commentId) ?? [];
        list.push(a);
        attachmentsByComment.set(a.commentId, list);
    }

    return rows.map((r) => ({ ...r.comment, author: r.author, attachments: attachmentsByComment.get(r.comment.id) ?? [] }));
};

export const taskCommentService = {
    async list(taskId: string, user: AccessTokenPayload) {
        await findVisibleTask(taskId, user);
        return findCommentsWithDetails(eq(taskComments.taskId, taskId));
    },

    async create(taskId: string, input: CreateTaskCommentInput, files: Express.Multer.File[], user: AccessTokenPayload) {
        const task = await findVisibleTask(taskId, user).catch((err: unknown) => {
            files.forEach((f) => fs.unlink(f.path, () => {}));
            throw err;
        });

        const attachments = files.map((file) => ({
            url: `/uploads/task-comment-attachments/${path.basename(file.path)}`,
            originalFilename: file.originalname,
            mimeType: file.mimetype,
            sizeBytes: file.size,
        }));

        if (!input.body?.trim() && !attachments.length && !input.location) {
            throw AppError.badRequest("A comment needs text, an attachment, or a location.");
        }

        const commentId = createId();

        await db.transaction(async (tx) => {
            await tx.insert(taskComments).values({
                id: commentId,
                taskId: task.id,
                authorId: user.sub,
                body: input.body?.trim() ?? "",
                locationLat: input.location?.lat ?? null,
                locationLng: input.location?.lng ?? null,
                locationLabel: input.location?.label ?? null,
            });

            if (attachments.length) {
                // Numbered, so they are shown in the order they were picked.
                await tx.insert(taskCommentAttachments).values(
                    attachments.map((a, i) => ({ ...a, id: `${commentId}-${i}`, commentId })),
                );

                await tx.insert(taskAttachments).values(
                    attachments.map((a) => ({ ...a, taskId: task.id, uploadedBy: user.sub })),
                );
            }
        });

        emitTaskEvent("task:updated", { userId: task.userId, assigneeId: task.assigneeId, departmentId: task.departmentId }, task);

        if (task.status !== "draft") {
            const [helpers, authors] = await Promise.all([
                db.select({ id: taskAdditionalAssignees.userId }).from(taskAdditionalAssignees).where(eq(taskAdditionalAssignees.taskId, task.id)),
                db.selectDistinct({ id: taskComments.authorId }).from(taskComments).where(eq(taskComments.taskId, task.id)),
            ]);
            await notifySafely(() => notificationService.notifyCommentAdded({
                _id: task.id,
                title: task.title,
                participantIds: [task.assigneeId, task.userId, ...[...helpers, ...authors].map((person) => person.id)],
            }, "TASK", user.sub, input.body?.trim() ?? ""));
        }

        const [comment] = await findCommentsWithDetails(eq(taskComments.id, commentId));
        return comment!;
    },
};
