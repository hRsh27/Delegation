import { AppError } from "../../utils/AppError.js"
import { readTable } from "../../utils/readTable.js"

export const OCCUPATION_FILE_MAX_ROWS = 1000
const OCCUPATION_MAX = 80

type Field = "name" | "firstName" | "lastName" | "email" | "occupation" | "status"

const HEADERS: Record<string, Field> = {
    "name": "name", "full name": "name", "employee name": "name", "employee": "name", "staff name": "name",
    "first name": "firstName", "last name": "lastName", "surname": "lastName",
    "email": "email", "e-mail": "email", "email id": "email", "email address": "email",
    "designation": "occupation", "occupation": "occupation", "job title": "occupation", "position": "occupation",
    "status": "status",
}

/** One person in a staff list. `active` is false only when the list itself says they have left. */
export type OccupationFileRow = { name: string; email: string; occupation: string; active: boolean }

const clean = (value: string) => value.trim().replace(/\s+/g, " ")

export const occupationRowsFromRecords = (records: readonly Record<string, string>[]): OccupationFileRow[] =>
    records.flatMap((record) => {
        const f: Partial<Record<Field, string>> = {}
        for (const [header, value] of Object.entries(record)) {
            const field = HEADERS[clean(header).toLowerCase()]
            if (field) f[field] ??= clean(String(value ?? ""))
        }
        const name = f.name || clean(`${f.firstName ?? ""} ${f.lastName ?? ""}`)
        if (!f.occupation || !(name || f.email)) return []
        return [{ name, email: (f.email ?? "").toLowerCase(), occupation: f.occupation.slice(0, OCCUPATION_MAX), active: !/^(inactive|left|resigned|no)$/i.test(f.status ?? "") }]
    }).slice(0, OCCUPATION_FILE_MAX_ROWS)

export const readOccupationFile = async (buffer: Buffer, mimetype: string): Promise<OccupationFileRow[]> => {
    const rows = occupationRowsFromRecords(await readTable(buffer, mimetype))
    if (!rows.length) throw AppError.unprocessable("No designations found. The file needs columns called Name and Designation.")
    return rows
}
