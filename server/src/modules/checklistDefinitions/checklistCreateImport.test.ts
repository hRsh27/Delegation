import { describe, expect, it } from "vitest"
import { buildGroupPreviews, groupKeyOf, parseRecurrenceText, readRowTimes, scheduleTimesFor, type CreateImportMatchedRow } from "./checklistCreateImport.service.js"
import { ANSWER_MODES, ANSWER_MODE_TEXT, answerItemFields, parseAnswerMode, parseOptions, readAnswerMode, type AnswerMode } from "./checklistCreateAnswer.js"

const row = (over: Partial<CreateImportMatchedRow["raw"]> & { rowIndex: number; answer?: AnswerMode; options?: string[]; personId?: string | null; storeId?: string | null }): CreateImportMatchedRow => ({
    rowIndex: over.rowIndex,
    raw: {
        checklistName: over.checklistName ?? "Stock & Tagging",
        recurrenceText: over.recurrenceText ?? "Daily",
        question: over.question ?? "In-transit stock age checked",
        personName: over.personName ?? "Sandeep Rahi",
        storeName: over.storeName ?? "Solan",
    },
    answer: over.answer ?? "YES_PHOTO_NO_REMARKS",
    options: over.options ?? [],
    recurrence: parseRecurrenceText(over.recurrenceText ?? "Daily"),
    personId: over.personId === undefined ? "u1" : over.personId,
    personMatchConfidence: over.personId === null ? "none" : "exact",
    storeId: over.storeId === undefined ? "s1" : over.storeId,
    storeMatchConfidence: over.storeId === null ? "none" : "exact",
})

describe("answer modes", () => {
    it("reads the sheet's answer text, defaulting to Yes/No with photo and remarks", () => {
        expect(parseAnswerMode("Photo only")).toBe("PHOTO_ONLY")
        expect(parseAnswerMode("  photo  ")).toBe("PHOTO_ONLY")
        expect(parseAnswerMode("Yes")).toBe("PHOTO_ONLY")
        expect(parseAnswerMode("Yes with photo, No with remarks")).toBe("YES_PHOTO_NO_REMARKS")
        expect(parseAnswerMode("")).toBe("YES_PHOTO_NO_REMARKS")
        expect(parseAnswerMode("No")).toBe("YES_PHOTO_NO_REMARKS")
    })

    it("maps photo-only to a single photo input and Yes/No to photo-on-Yes and remark-on-No", () => {
        expect(answerItemFields("PHOTO_ONLY")).toMatchObject({ itemType: "STANDARD", requiredImageCount: 1 })
        expect(answerItemFields("YES_PHOTO_NO_REMARKS")).toMatchObject({
            itemType: "YES_NO",
            requiredImageCount: 0,
            yesActions: ["REQUIRE_PHOTO"],
            noActions: ["ASK_REASON"],
        })
    })
})

describe("question types", () => {
    it("reads every dropdown text back to its own type", () => {
        for (const mode of ANSWER_MODES) expect(readAnswerMode(ANSWER_MODE_TEXT[mode])).toBe(mode)
    })

    it("reads common spellings", () => {
        expect(parseAnswerMode("yes / no")).toBe("YES_NO")
        expect(parseAnswerMode("PASS_FAIL")).toBe("PASS_FAIL")
        expect(parseAnswerMode("Pass-Fail")).toBe("PASS_FAIL")
        expect(parseAnswerMode("tick")).toBe("CHECKBOX")
        expect(parseAnswerMode("Date and time")).toBe("DATE_TIME")
        expect(parseAnswerMode("drop down")).toBe("DROPDOWN")
    })

    it("reads the popup's short labels", () => {
        const short: [string, string][] = [["Y/N + proof", "YES_PHOTO_NO_REMARKS"], ["Y/N", "YES_NO"], ["Pass/Fail + proof", "PASS_PHOTO_FAIL_REMARKS"], ["Pass/Fail", "PASS_FAIL"], ["Tick", "CHECKBOX"], ["Photo", "PHOTO_ONLY"], ["Text", "TEXT"], ["Date", "DATE_TIME"], ["Sign", "SIGNATURE"], ["Choice", "MULTIPLE_CHOICE"], ["Rating", "RATING"]]
        for (const [text, mode] of short) expect(readAnswerMode(text)).toBe(mode)
    })

    it("flags unknown text but falls back to the default", () => {
        expect(readAnswerMode("banana")).toBeNull()
        expect(parseAnswerMode("banana")).toBe("YES_PHOTO_NO_REMARKS")
        expect(readAnswerMode("")).toBe("YES_PHOTO_NO_REMARKS")
    })

    it("maps each type to the builder's item fields", () => {
        expect(answerItemFields("YES_NO")).toMatchObject({ itemType: "YES_NO", yesActions: undefined, noActions: undefined })
        expect(answerItemFields("PASS_FAIL")).toMatchObject({ itemType: "PASS_FAIL", yesActions: undefined, noActions: undefined })
        expect(answerItemFields("PASS_PHOTO_FAIL_REMARKS")).toMatchObject({ itemType: "PASS_FAIL", yesActions: ["REQUIRE_PHOTO"], noActions: ["ASK_REASON"] })
        expect(answerItemFields("CHECKBOX")).toMatchObject({ itemType: "STANDARD", requiredImageCount: 0 })
        expect(answerItemFields("VIDEO")).toMatchObject({ itemType: "VIDEO_UPLOAD", requiredImageCount: 1 })
        expect(answerItemFields("RATING")).toMatchObject({ itemType: "RATING", ratingScale: 5 })
        expect(answerItemFields("DROPDOWN", ["A", "B"])).toMatchObject({ itemType: "DROPDOWN", options: ["A", "B"] })
    })

    it("splits options on | or new lines, else on commas", () => {
        expect(parseOptions("Clean | Dirty | Clean")).toEqual(["Clean", "Dirty"])
        expect(parseOptions("Red, Green")).toEqual(["Red", "Green"])
        expect(parseOptions("1,000 | 2,000")).toEqual(["1,000", "2,000"])
        expect(parseOptions("")).toEqual([])
    })

    it("keeps options on choice questions and marks a mismatch between rows", () => {
        const [group] = buildGroupPreviews([
            row({ rowIndex: 1, answer: "DROPDOWN", options: ["A", "B"] }),
            row({ rowIndex: 2, answer: "DROPDOWN", options: ["A", "C"], personId: "u2" }),
        ])
        expect(group!.items).toEqual([{ label: "In-transit stock age checked", answer: "DROPDOWN", options: ["A", "B"], conflict: true }])
    })
})

describe("reading the Type column", () => {
    it("reads the plain recurrence words, any case", () => {
        expect(parseRecurrenceText("Daily")).toBe("DAILY")
        expect(parseRecurrenceText("weekly")).toBe("WEEKLY")
        expect(parseRecurrenceText("MONTHLY")).toBe("MONTHLY")
    })

    it("reads the enum's own names too", () => {
        expect(parseRecurrenceText("TWICE_WEEKLY")).toBe("TWICE_WEEKLY")
        expect(parseRecurrenceText("one_time")).toBe("ONE_TIME")
    })

    it("reads the friendlier aliases", () => {
        expect(parseRecurrenceText("Twice a week")).toBe("TWICE_WEEKLY")
        expect(parseRecurrenceText("Annual")).toBe("YEARLY")
        expect(parseRecurrenceText("Once")).toBe("ONE_TIME")
    })

    it("gives up on nonsense or blank text", () => {
        expect(parseRecurrenceText("")).toBeNull()
        expect(parseRecurrenceText("Fortnightly")).toBeNull()
    })
})

describe("grouping rows into checklists", () => {
    it("keeps one checklist name under one type as a single group", () => {
        const rows = [row({ rowIndex: 1 }), row({ rowIndex: 2, question: "Daily counting of HO locations done" })]
        const groups = buildGroupPreviews(rows)
        expect(groups).toHaveLength(1)
        expect(groups[0]!.items.map((i) => i.label)).toEqual(["In-transit stock age checked", "Daily counting of HO locations done"])
    })

    it("splits the same checklist name into separate groups per type", () => {
        const rows = [row({ rowIndex: 1, recurrenceText: "Daily" }), row({ rowIndex: 2, recurrenceText: "Weekly" })]
        expect(buildGroupPreviews(rows)).toHaveLength(2)
    })

    it("treats checklist names as the same group regardless of case or spacing", () => {
        const rows = [row({ rowIndex: 1, checklistName: "Stock & Tagging" }), row({ rowIndex: 2, checklistName: "  stock & tagging  " })]
        expect(buildGroupPreviews(rows)).toHaveLength(1)
    })

    it("shares one checklist across several people and stores", () => {
        const rows = [
            row({ rowIndex: 1, personName: "Sandeep Rahi", personId: "u1", storeName: "Solan", storeId: "s1" }),
            row({ rowIndex: 2, personName: "Ranveer", personId: "u2", storeName: "Rohru", storeId: "s2" }),
        ]
        const [group] = buildGroupPreviews(rows)
        expect(group!.personIds.sort()).toEqual(["u1", "u2"])
        expect(group!.storeIds.sort()).toEqual(["s1", "s2"])
    })

    it("dedupes the exact same question appearing on more than one row", () => {
        const rows = [row({ rowIndex: 1, question: "Same task" }), row({ rowIndex: 2, question: "same task", personId: "u2" })]
        const [group] = buildGroupPreviews(rows)
        expect(group!.items).toHaveLength(1)
    })

    it("flags a question whose answer type disagrees between rows", () => {
        const rows = [row({ rowIndex: 1, question: "Same task", answer: "PHOTO_ONLY" }), row({ rowIndex: 2, question: "Same task", answer: "YES_PHOTO_NO_REMARKS" })]
        const [group] = buildGroupPreviews(rows)
        expect(group!.items).toHaveLength(1)
        expect(group!.items[0]!.conflict).toBe(true)
    })

    it("lists a person or store it could not match by name, without losing the row", () => {
        const rows = [row({ rowIndex: 1, personName: "Someone New", personId: null, storeName: "Nowhere", storeId: null })]
        const [group] = buildGroupPreviews(rows)
        expect(group!.personIds).toEqual([])
        expect(group!.unmatchedPeople).toEqual(["Someone New"])
        expect(group!.unmatchedStores).toEqual(["Nowhere"])
    })

    it("keeps checklists with no recognised type as their own group, not merged with a typed one", () => {
        const rows = [row({ rowIndex: 1, recurrenceText: "Daily" }), row({ rowIndex: 2, recurrenceText: "Not a real type" })]
        expect(buildGroupPreviews(rows)).toHaveLength(2)
        expect(groupKeyOf("Stock & Tagging", null)).not.toBe(groupKeyOf("Stock & Tagging", "DAILY"))
    })
})

describe("times from the sheet", () => {
    it("reads Opens/Closes columns and a time slot column", () => {
        expect(readRowTimes({ opensText: "9:30 AM", closesText: "6:30 PM", lateText: "9 PM", slotText: "" }))
            .toEqual({ opensTime: "09:30", cutoffTime: "18:30", lateUntilTime: "21:00", problems: [] })
        expect(readRowTimes({ opensText: "", closesText: "", lateText: "", slotText: "9:30 AM – 6:30 PM" }))
            .toEqual({ opensTime: "09:30", cutoffTime: "18:30", lateUntilTime: null, problems: [] })
    })

    it("lists a time it could not read instead of guessing", () => {
        expect(readRowTimes({ opensText: "", closesText: "evening", lateText: "", slotText: "" }).problems).toEqual(['Closes "evening"'])
    })

    it("flags rows of one checklist that disagree on time", () => {
        const a = { ...row({ rowIndex: 1 }), times: { opensTime: "09:30", cutoffTime: "18:30", lateUntilTime: null, problems: [] } }
        const b = { ...row({ rowIndex: 2, question: "Other" }), times: { opensTime: "09:30", cutoffTime: "17:00", lateUntilTime: null, problems: [] } }
        const [group] = buildGroupPreviews([a, b])
        expect(group!.cutoffTime).toBe("18:30")
        expect(group!.timeConflict).toBe(true)
    })
})

describe("times used when creating", () => {
    it("falls back to 9:30, 6:30 PM and late till 9 PM for daily checklists", () => {
        expect(scheduleTimesFor({ recurrence: "DAILY" }, {})).toEqual({ opensTime: "09:30", cutoffTime: "18:30", lateUntilTime: "21:00" })
    })

    it("lets the sheet beat the batch and the batch beat the default", () => {
        expect(scheduleTimesFor({ recurrence: "DAILY", cutoffTime: "17:00" }, { opensTime: "10:00", cutoffTime: "19:00" }))
            .toEqual({ opensTime: "10:00", cutoffTime: "17:00", lateUntilTime: "21:00" })
    })

    it("drops a late window that would not be valid instead of failing", () => {
        expect(scheduleTimesFor({ recurrence: "DAILY", opensTime: "18:00", cutoffTime: "23:00" }, {}).lateUntilTime).toBeUndefined()
    })

    it("never sets times on weekly or monthly checklists", () => {
        expect(scheduleTimesFor({ recurrence: "WEEKLY", cutoffTime: "17:00" }, {})).toEqual({ opensTime: undefined, cutoffTime: undefined, lateUntilTime: undefined })
    })
})
