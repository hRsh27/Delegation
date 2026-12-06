const pad2 = (n: number) => String(n).padStart(2, '0');

export const toDateStr = (d: Date): string => `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;

export const parseDateStr = (v: string): Date | null => (v ? new Date(`${v}T00:00:00`) : null);
