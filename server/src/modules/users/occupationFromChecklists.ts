/** What a checklist's name says about the work of the person who fills it. The first rule that fits a name wins. */
const WORK_WORDS: readonly (readonly [occupation: string, words: RegExp])[] = [
    ["Housekeeping", /\b(house[\s-]?keep(ing|er)|clean(ing|er))\b/i],
    ["Security", /\b(security|guard)\b/i],
    ["GRE", /\b(gre|greeter|guest relations?)\b/i],
    ["Cashier", /\bcashiers?\b/i],
    ["Billing Executive", /\bbilling\b/i],
    ["Accounts Head", /\baccounts? head\b/i],
    ["Accounts Executive", /\baccounts? executive\b/i],
    ["Accounts", /\baccounts?\b/i],
    ["MIS Executive", /\bmis\b/i],
    ["IT", /\bit (hardware|support|executive)\b/i],
    ["QC", /\bqc\b/i],
    ["ASP", /\basp\b/i],
    ["Sales", /\bsales?\b/i],
];

const words = (text: string) => ` ${text.toLowerCase().replace(/[^\p{L}\p{M}\p{N}]+/gu, " ").trim()} `;

const occupationIn = (checklist: string, inUse: readonly string[]): string | null => {
    const name = words(checklist);
    const known = inUse.filter((occupation) => words(occupation).trim() && name.includes(words(occupation))).sort((a, b) => b.length - a.length)[0];
    if (known) return known;
    const found = WORK_WORDS.find(([, pattern]) => pattern.test(checklist))?.[0];
    return found ? inUse.find((occupation) => occupation.toLowerCase() === found.toLowerCase()) ?? found : null;
};

/** The occupation most of a person's checklists point to, preferring ones already in use. None when their names don't say. */
export const occupationFromChecklists = (checklists: readonly string[], inUse: readonly string[]): string | null => {
    const votes = new Map<string, number>();
    for (const checklist of checklists) {
        const occupation = occupationIn(checklist, inUse);
        if (occupation) votes.set(occupation, (votes.get(occupation) ?? 0) + 1);
    }
    return [...votes].sort((a, b) => b[1] - a[1])[0]?.[0] ?? null;
};
