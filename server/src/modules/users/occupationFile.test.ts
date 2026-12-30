import { describe, expect, it } from "vitest"
import { occupationRowsFromRecords, readOccupationFile } from "./occupationFile.js"

describe("occupation file", () => {
    it("reads a staff list", async () => {
        const csv = "Name,Email,Designation,Status\nAsha  Verma,Asha@Example.com,Sales Assistant,Active\nRavi,ravi@example.com,Driver,Inactive\n,,,\n"
        expect(await readOccupationFile(Buffer.from(csv), "text/csv")).toEqual([
            { name: "Asha Verma", email: "asha@example.com", occupation: "Sales Assistant", active: true },
            { name: "Ravi", email: "ravi@example.com", occupation: "Driver", active: false },
        ])
    })

    it("joins first and last names, and skips rows without a designation or a person", () => {
        expect(occupationRowsFromRecords([
            { "First name": "Asha", "Last name": "Verma", "Occupation": "GRE" },
            { "First name": "Ravi", "Last name": "", "Occupation": "" },
            { "Occupation": "GRE" },
        ])).toEqual([{ name: "Asha Verma", email: "", occupation: "GRE", active: true }])
    })

    it("says which columns are needed", async () => {
        await expect(readOccupationFile(Buffer.from("A,B\n1,2\n"), "text/csv")).rejects.toThrow("Name and Designation")
    })
})
