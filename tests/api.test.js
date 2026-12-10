// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import { apiRequest } from "../src/utils/api.js";

afterEach(() => {
    vi.unstubAllGlobals();
});

describe("shared API request helper", () => {
    it("uses same-origin credentials, JSON parsing, and server error messages", async () => {
        const fetchMock = vi.fn().mockResolvedValue({
            ok: false,
            json: vi.fn().mockResolvedValue({ error: "Specific server error." }),
        });
        vi.stubGlobal("fetch", fetchMock);

        await expect(
            apiRequest("/api/test", { method: "POST", body: JSON.stringify({ value: 1 }) }),
        ).rejects.toThrow("Specific server error.");

        expect(fetchMock).toHaveBeenCalledWith("/api/test", {
            credentials: "same-origin",
            method: "POST",
            body: JSON.stringify({ value: 1 }),
            headers: { "Content-Type": "application/json" },
        });
    });

    it("falls back to the supplied message when JSON or server error is unavailable", async () => {
        const fetchMock = vi.fn().mockResolvedValue({
            ok: false,
            json: vi.fn().mockRejectedValue(new SyntaxError("invalid json")),
        });
        vi.stubGlobal("fetch", fetchMock);

        await expect(
            apiRequest("/api/test", { fallbackError: "Failed to load test." }),
        ).rejects.toThrow("Failed to load test.");
    });

    it("returns parsed successful JSON", async () => {
        vi.stubGlobal(
            "fetch",
            vi.fn().mockResolvedValue({
                ok: true,
                json: vi.fn().mockResolvedValue({ ok: true }),
            }),
        );

        await expect(apiRequest("/api/test")).resolves.toEqual({ ok: true });
    });
});
