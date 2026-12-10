import { describe, expect, it } from "vitest";
import { parseBoundedInteger, parsePagePagination } from "../server/utils/pagination.js";

describe("pagination utilities", () => {
    it("uses defaults and clamps bounded limits", () => {
        expect(parseBoundedInteger(undefined, 20, 1, 50)).toBe(20);
        expect(parseBoundedInteger("0", 20, 1, 50)).toBe(20);
        expect(parseBoundedInteger("not-a-number", 20, 1, 50)).toBe(20);
        expect(parseBoundedInteger("500", 20, 1, 50)).toBe(50);
        expect(parseBoundedInteger("7", 20, 1, 50)).toBe(7);
    });

    it("preserves page pagination behavior", () => {
        expect(parsePagePagination({}, 15, 50)).toEqual({ page: 1, limit: 15, skip: 0 });
        expect(parsePagePagination({ page: "3", limit: "500" }, 15, 50)).toEqual({
            page: 3,
            limit: 50,
            skip: 100,
        });
        expect(parsePagePagination({ page: "-2", limit: "0" }, 15, 50)).toEqual({
            page: 1,
            limit: 15,
            skip: 0,
        });
    });
});
