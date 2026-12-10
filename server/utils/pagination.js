export function parseBoundedInteger(rawValue, defaultValue, min, max) {
    const parsed = Number.parseInt(String(rawValue ?? defaultValue), 10);
    if (Number.isNaN(parsed) || parsed < min) return defaultValue;
    return Math.min(parsed, max);
}

export function parsePagePagination(query, defaultLimit = 15, maxLimit = 50) {
    const page = Math.max(1, Number.parseInt(String(query.page ?? "1"), 10) || 1);
    const rawLimit = Number.parseInt(String(query.limit ?? defaultLimit), 10) || defaultLimit;
    const limit = Math.min(Math.max(1, rawLimit), maxLimit);
    return { page, limit, skip: (page - 1) * limit };
}
