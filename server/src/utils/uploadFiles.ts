import fs from "node:fs"
import path from "node:path"

const UPLOADS_ROOT = path.resolve("uploads")

/** Where an uploaded file sits on disk, or null when the link points outside the uploads folder. */
export const uploadedFilePath = (url: string): string | null => {
    const target = path.resolve(UPLOADS_ROOT, url.replace(/^\/?uploads\//, ""))
    return target.startsWith(UPLOADS_ROOT + path.sep) ? target : null
}

export const removeUploadedFile = (url: string) => {
    const target = uploadedFilePath(url)
    if (!target) return
    fs.unlink(target, (err) => {
        if (err && err.code !== "ENOENT") console.error("Failed to delete uploaded file:", err)
    })
}
