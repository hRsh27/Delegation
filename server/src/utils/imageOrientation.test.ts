import { describe, expect, it, beforeAll, afterAll } from "vitest"
import fs from "node:fs/promises"
import os from "node:os"
import path from "node:path"
import sharp from "sharp"
import { uprightInPlace, writeTurnedCopy, type QuarterTurns } from "./imageOrientation.js"

// EXIF orientations 5-8 swap width and height; 1-4 keep the landscape/portrait shape.
const SWAPS = new Set([5, 6, 7, 8])

describe("uprightInPlace", () => {
    let dir: string
    beforeAll(async () => { dir = await fs.mkdtemp(path.join(os.tmpdir(), "orient-")) })
    afterAll(async () => { await fs.rm(dir, { recursive: true, force: true }) })

    it.each([1, 2, 3, 4, 5, 6, 7, 8])("leaves a landscape 4:3 photo with EXIF orientation %i upright", async (orientation) => {
        const file = path.join(dir, `land-${orientation}.jpg`)
        await sharp({ create: { width: 400, height: 300, channels: 3, background: "#ff0000" } })
            .withMetadata({ orientation }).jpeg().toFile(file)

        await uprightInPlace(file)

        const out = await sharp(file).metadata()
        expect(out.orientation ?? 1).toBe(1)
        const [w, h] = SWAPS.has(orientation) ? [300, 400] : [400, 300]
        expect([out.width, out.height]).toEqual([w, h])
    })

    it("does not touch an upright photo", async () => {
        const file = path.join(dir, "plain.jpg")
        await sharp({ create: { width: 400, height: 300, channels: 3, background: "#00ff00" } }).jpeg().toFile(file)
        const before = await fs.readFile(file)
        expect(await uprightInPlace(file)).toBe(false)
        expect((await fs.readFile(file)).equals(before)).toBe(true)
    })
})

describe("writeTurnedCopy", () => {
    let dir: string
    beforeAll(async () => { dir = await fs.mkdtemp(path.join(os.tmpdir(), "turn-")) })
    afterAll(async () => { await fs.rm(dir, { recursive: true, force: true }) })

    // A red mark in the top left corner moves clockwise with the picture.
    it.each([[1, "right", "top"], [2, "right", "bottom"], [3, "left", "bottom"]] as [QuarterTurns, string, string][])("turns %i quarter(s) clockwise", async (turns, side, edge) => {
        const file = path.join(dir, `mark-${turns}.jpg`)
        const mark = await sharp({ create: { width: 100, height: 100, channels: 3, background: "#ff0000" } }).png().toBuffer()
        await sharp({ create: { width: 400, height: 300, channels: 3, background: "#ffffff" } }).composite([{ input: mark, left: 0, top: 0 }]).jpeg().toFile(file)

        const copy = await writeTurnedCopy(file, turns)

        const { data, info } = await sharp(copy.filePath).raw().toBuffer({ resolveWithObject: true })
        expect([info.width, info.height]).toEqual(turns === 2 ? [400, 300] : [300, 400])
        const x = side === "right" ? info.width - 40 : 40
        const y = edge === "bottom" ? info.height - 40 : 40
        const at = (y * info.width + x) * info.channels
        expect(data[at]).toBeGreaterThan(200)
        expect(data[at + 1]).toBeLessThan(60)
        expect(copy.filePath).not.toBe(file)
        expect((await fs.stat(copy.filePath)).size).toBe(copy.sizeBytes)
    })
})
