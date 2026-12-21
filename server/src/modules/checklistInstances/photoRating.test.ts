import { describe, expect, it } from "vitest"
import { photoScoreAverage, ratesEachPhoto, unscoredPhotoCount } from "./photoRating.js"

describe("photo rating", () => {
    it("scores each photo only on a rating question that asks for photos", () => {
        expect(ratesEachPhoto({ itemType: "RATING", requiredImageCount: 3 })).toBe(true)
        expect(ratesEachPhoto({ itemType: "RATING", requiredImageCount: 0 })).toBe(false)
        expect(ratesEachPhoto({ itemType: "STANDARD", requiredImageCount: 2 })).toBe(false)
    })

    it("averages the photo scores to one decimal", () => {
        expect(photoScoreAverage([{ score: 5 }, { score: 4 }, { score: 3 }])).toBe(4)
        expect(photoScoreAverage([{ score: 5 }, { score: 4 }, { score: 4 }])).toBe(4.3)
        expect(photoScoreAverage([{ score: 2 }])).toBe(2)
    })

    it("leaves out photos the reviewer failed, and photos not scored yet", () => {
        expect(photoScoreAverage([{ score: 5 }, { score: 1, reviewStatus: "REJECTED" }])).toBe(5)
        expect(photoScoreAverage([{ score: 4 }, { score: null }])).toBe(4)
        expect(photoScoreAverage([{ score: null }])).toBeNull()
        expect(photoScoreAverage([])).toBeNull()
    })

    it("counts the clear photos still waiting for a score", () => {
        expect(unscoredPhotoCount([{ score: 3 }, { score: null }, {}])).toBe(2)
        expect(unscoredPhotoCount([{ score: null, reviewStatus: "REJECTED" }])).toBe(0)
    })
})
