export const SHEET_FILES = ['.csv', '.xlsx'] as const;

const FILE_LABEL: Record<string, string> = { '.csv': 'CSV', '.xlsx': 'Excel', '.xls': 'Excel', '.pdf': 'PDF' };

const extensionOf = (name: string) => (name.includes('.') ? `.${name.split('.').pop()!.toLowerCase()}` : '');

export const isAcceptedFile = (name: string, accept: readonly string[]) => accept.includes(extensionOf(name));

/** ['.csv', '.xlsx', '.xls'] reads "CSV", "Excel". */
export const fileLabels = (accept: readonly string[]) => [...new Set(accept.map((ext) => FILE_LABEL[ext] ?? ext))];
