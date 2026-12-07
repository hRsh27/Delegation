import { describe, expect, it } from "vitest";
import { applyDepartmentPolicy, naCommentRequiredFor } from "./departmentPolicy.js";

const question = (patch: Partial<{ requiresLivePhoto: boolean; allowNotApplicable: boolean }> = {}) => ({
    requiresLivePhoto: true,
    allowNotApplicable: false,
    ...patch,
});

describe("applyDepartmentPolicy", () => {
    it("allows N/A and gallery photos when both switches are on", () => {
        const out = applyDepartmentPolicy(question(), { naAllowed: true, galleryAllowed: true, naCommentRequired: true });
        expect(out).toEqual({ requiresLivePhoto: false, allowNotApplicable: true, naCommentRequired: true });
    });

    it("leaves a setting alone when its switch is off", () => {
        const out = applyDepartmentPolicy(question(), { naAllowed: true, galleryAllowed: false, naCommentRequired: true });
        expect(out).toEqual({ requiresLivePhoto: true, allowNotApplicable: true, naCommentRequired: true });
    });

    it("gives a question that has no photo the N/A button too", () => {
        const out = applyDepartmentPolicy(question({ requiresLivePhoto: false }), { naAllowed: true, galleryAllowed: true, naCommentRequired: false });
        expect(out.allowNotApplicable).toBe(true);
        expect(out.naCommentRequired).toBe(false);
    });
});

describe("naCommentRequiredFor", () => {
    it("keeps the reason required when no department or store switches N/A on", () => {
        expect(naCommentRequiredFor([])).toBe(true);
        expect(naCommentRequiredFor([{ naAllowed: false, naCommentRequired: false }])).toBe(true);
    });

    it("drops the reason when every place that allows N/A says no comment", () => {
        expect(naCommentRequiredFor([{ naAllowed: true, naCommentRequired: false }, { naAllowed: false, naCommentRequired: true }])).toBe(false);
    });

    it("lets comment needed win when the department and store disagree", () => {
        expect(naCommentRequiredFor([{ naAllowed: true, naCommentRequired: false }, { naAllowed: true, naCommentRequired: true }])).toBe(true);
    });
});
