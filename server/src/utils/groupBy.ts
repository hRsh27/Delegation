export const groupInto = <T, K, V>(groups: Map<K, V[]>, rows: Iterable<T>, keyOf: (row: T) => K, valueOf: (row: T) => V): Map<K, V[]> => {
    for (const row of rows) {
        const key = keyOf(row)
        const group = groups.get(key)
        if (group) group.push(valueOf(row))
        else groups.set(key, [valueOf(row)])
    }
    return groups
}

export const groupValues = <T, K, V>(rows: Iterable<T>, keyOf: (row: T) => K, valueOf: (row: T) => V): Map<K, V[]> =>
    groupInto(new Map<K, V[]>(), rows, keyOf, valueOf)

export const groupBy = <T, K>(rows: Iterable<T>, keyOf: (row: T) => K): Map<K, T[]> =>
    groupValues(rows, keyOf, (row) => row)
