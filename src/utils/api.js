export async function apiRequest(url, options = {}) {
    const fallbackError = options.fallbackError || "Something went wrong.";
    const { fallbackError: _fallbackError, ...fetchOptions } = options;
    const response = await fetch(url, {
        credentials: "same-origin",
        ...fetchOptions,
        headers: {
            ...(fetchOptions.body ? { "Content-Type": "application/json" } : {}),
            ...(fetchOptions.headers ?? {}),
        },
    });

    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
        throw new Error(data.error || fallbackError);
    }

    return data;
}
