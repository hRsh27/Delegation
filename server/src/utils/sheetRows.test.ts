import { describe, expect, it } from "vitest"
import ExcelJS from "exceljs"
import { parseSheetRecords } from "./sheetRows.js"

const XLSX = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"

describe("parseSheetRecords", () => {
    it("keeps a long dash in a CSV saved by Excel on Windows", async () => {
        const { records } = await parseSheetRecords(Buffer.from("Name,Time Slot\r\nOpening,9:30 AM \x96 11:30 PM\r\n", "latin1"), "text/csv")
        expect(records).toEqual([{ Name: "Opening", "Time Slot": "9:30 AM – 11:30 PM" }])
    })

    it("keeps Hindi text and drops the marker in a UTF-8 CSV", async () => {
        const { records } = await parseSheetRecords(Buffer.from("\uFEFFName,Store\r\nसफाई,Rohru\r\n"), "text/csv")
        expect(records).toEqual([{ Name: "सफाई", Store: "Rohru" }])
    })

    it("reads rows with an extra or a missing cell", async () => {
        const { records } = await parseSheetRecords(Buffer.from("Name,Store\r\nA,Solan,\r\nB\r\n"), "text/csv")
        expect(records).toEqual([{ Name: "A", Store: "Solan" }, { Name: "B" }])
    })

    it("reads links, formatted text, formulas and times from Excel cells", async () => {
        const workbook = new ExcelJS.Workbook()
        const sheet = workbook.addWorksheet("Checklists")
        sheet.addRow(["Person", "Time Slot", "Closes", "Name"])
        sheet.addRow([
            { text: "a@example.com", hyperlink: "mailto:a@example.com" },
            { richText: [{ text: "9:30 AM " }, { text: "- 11:30 PM" }] },
            new Date(Date.UTC(1899, 11, 30, 23, 30)),
            { formula: "A1", result: "Opening" },
        ])
        const { records } = await parseSheetRecords(Buffer.from(await workbook.xlsx.writeBuffer()), XLSX)
        expect(records).toEqual([{ Person: "a@example.com", "Time Slot": "9:30 AM - 11:30 PM", Closes: "1899-12-30T23:30:00.000Z", Name: "Opening" }])
    })

    it("reads the first tab only, unless asked which others hold rows", async () => {
        const workbook = new ExcelJS.Workbook()
        const addTab = (name: string, rows: string[][], state: ExcelJS.WorksheetState = "visible") => workbook.addWorksheet(name, { state }).addRows(rows)
        addTab("Boys", [["Name", "Question"], ["Boys", "Belt"], ["Boys", "Badge"]])
        addTab("Notes", [["How to fill"], ["Read me"]])
        addTab("Girls", [["Question", "Name"], ["Ponytail", "Girls"]])
        addTab("Old", [["Name", "Question"], ["Old", "Cap"]], "hidden")
        const file = Buffer.from(await workbook.xlsx.writeBuffer())

        expect((await parseSheetRecords(file, XLSX)).records).toEqual([{ Name: "Boys", Question: "Belt" }, { Name: "Boys", Question: "Badge" }])

        const { records, tabs } = await parseSheetRecords(file, XLSX, (headers) => headers.includes("Question"))
        expect(records).toEqual([{ Name: "Boys", Question: "Belt" }, { Name: "Boys", Question: "Badge" }, { Question: "Ponytail", Name: "Girls" }])
        expect(tabs).toEqual([{ name: "Boys", rows: 2 }, { name: "Girls", rows: 1 }])
    })
})
