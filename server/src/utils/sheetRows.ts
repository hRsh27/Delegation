import { parse as parseCsv } from "csv-parse/sync"
import ExcelJS from "exceljs"
import { PDFParse } from "pdf-parse"
import { AppError } from "./AppError.js"
import { cellText } from "./cellText.js"

const toText = (value: unknown): string => cellText(value, (date) => date.toISOString()).trim()

export type SheetRecord = Record<string, string>

/** Which Excel tab some rows came from. */
export type SheetTab = { name: string; rows: number }

type ParsedSheet = { records: SheetRecord[]; warnings: string[]; tabs?: SheetTab[] }

/** Says from its column names whether a tab after the first holds rows too. */
export type IsDataTab = (headers: string[]) => boolean

// Excel's plain "CSV" is saved in the Windows code page, not UTF-8, which would turn a long dash into an unreadable mark.
const decodeCsv = (buffer: Buffer): string => {
    try {
        return new TextDecoder("utf-8", { fatal: true }).decode(buffer)
    } catch {
        return new TextDecoder("windows-1252").decode(buffer)
    }
}

const parseCsvRecords = (buffer: Buffer): SheetRecord[] =>
    parseCsv(decodeCsv(buffer), { columns: true, skip_empty_lines: true, trim: true, relax_column_count: true }) as SheetRecord[]

const readHeaders = (sheet: ExcelJS.Worksheet): string[] => {
    const headers: string[] = []
    sheet.getRow(1).eachCell({ includeEmpty: true }, (cell, colNumber) => {
        headers[colNumber] = toText(cell.value)
    })
    return headers
}

const readTab = (sheet: ExcelJS.Worksheet): SheetRecord[] => {
    const headers = readHeaders(sheet)
    const records: SheetRecord[] = []
    for (let r = 2; r <= sheet.rowCount; r++) {
        const record: SheetRecord = {}
        sheet.getRow(r).eachCell({ includeEmpty: true }, (cell, colNumber) => {
            const header = headers[colNumber]
            if (header) record[header] = toText(cell.value)
        })
        records.push(record)
    }
    return records
}

const parseXlsx = async (buffer: Buffer, isDataTab?: IsDataTab): Promise<ParsedSheet> => {
    const workbook = new ExcelJS.Workbook()
    await workbook.xlsx.load(buffer as unknown as ArrayBuffer)
    const [first, ...others] = workbook.worksheets
    if (!first) return { records: [], warnings: [] }
    const more = isDataTab ? others.filter((sheet) => sheet.state === "visible" && isDataTab(readHeaders(sheet).filter(Boolean))) : []
    const read = [first, ...more].map((sheet) => ({ name: sheet.name, records: readTab(sheet) }))
    return {
        records: read.flatMap((tab) => tab.records),
        warnings: [],
        tabs: read.map((tab) => ({ name: tab.name, rows: tab.records.length })),
    }
}

const splitPdfLine = (line: string): string[] => {
    if (line.includes(",")) return line.split(",").map((s) => s.trim())
    if (line.includes("\t")) return line.split("\t").map((s) => s.trim())
    return line.split(/\s{2,}/).map((s) => s.trim())
}

const recordsFromHeaderedLines = (headerCells: string[], dataRows: string[][]): SheetRecord[] =>
    dataRows.map((cells) => {
        const record: SheetRecord = {}
        headerCells.forEach((h, idx) => { record[h] = cells[idx] ?? "" })
        return record
    })

const parsePdfRecords = async (buffer: Buffer): Promise<{ records: SheetRecord[]; warnings: string[] }> => {
    const warnings = ["PDF parsing is best-effort — double-check the rows below, or re-upload as CSV/Excel for reliable results."]
    const parser = new PDFParse({ data: buffer })
    try {
        const tableResult = await parser.getTable()
        const table = tableResult.pages?.[0]?.tables?.[0]
        if (table && table.length >= 2) {
            const [headerCells = [], ...dataCells] = table as string[][]
            const records = recordsFromHeaderedLines(headerCells.map((c) => String(c ?? "").trim()), dataCells)
            if (records.length) return { records, warnings }
        }

        const textResult = await parser.getText()
        const lines = textResult.text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean)
        if (!lines.length) return { records: [], warnings: [...warnings, "No readable text found in this PDF."] }

        const [headerLine = "", ...dataLines] = lines
        const records = recordsFromHeaderedLines(splitPdfLine(headerLine), dataLines.map(splitPdfLine))
        return { records, warnings }
    } finally {
        await parser.destroy()
    }
}

/** Reads the first Excel tab, and every later one that `isDataTab` accepts. */
export const parseSheetRecords = async (buffer: Buffer, mimetype: string, isDataTab?: IsDataTab): Promise<ParsedSheet> => {
    if (mimetype === "text/csv" || mimetype === "application/vnd.ms-excel") {
        return { records: parseCsvRecords(buffer), warnings: [] }
    }
    if (mimetype === "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet") {
        return parseXlsx(buffer, isDataTab)
    }
    if (mimetype === "application/pdf") {
        return parsePdfRecords(buffer)
    }
    throw AppError.unprocessable("Unsupported file type — upload a CSV, Excel (.xlsx), or PDF file.")
}
