// @vitest-environment jsdom
import React, { StrictMode } from "react";
import { act, renderHook } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import useUnreadNotifications from "../src/hooks/useUnreadNotifications.js";

afterEach(() => {
    vi.useRealTimers();
});

describe("useUnreadNotifications", () => {
    it("polls once initially and every 30 seconds", async () => {
        vi.useFakeTimers();
        const request = vi.fn().mockResolvedValue({ unreadCount: 3 });
        const { result } = renderHook(() =>
            useUnreadNotifications({ id: "user-1" }, request),
        );

        await act(async () => {});
        const initialCallCount = request.mock.calls.length;
        expect(initialCallCount).toBeGreaterThanOrEqual(1);
        expect(result.current[0]).toBe(3);

        await act(async () => {
            vi.advanceTimersByTime(30000);
            await Promise.resolve();
        });
        expect(request.mock.calls.length).toBeGreaterThan(initialCallCount);
    });

    it("clears the count and does not poll when signed out", () => {
        vi.useFakeTimers();
        const request = vi.fn();
        const { result } = renderHook(() => useUnreadNotifications(null, request));

        expect(result.current[0]).toBe(0);
        act(() => vi.advanceTimersByTime(60000));
        expect(request).not.toHaveBeenCalled();
    });

    it("cleans up its interval and ignores responses after unmount", async () => {
        vi.useFakeTimers();
        let activeIntervals = 0;
        const originalSetInterval = window.setInterval.bind(window);
        const originalClearInterval = window.clearInterval.bind(window);
        const setIntervalSpy = vi
            .spyOn(window, "setInterval")
            .mockImplementation((callback, timeout, ...args) => {
                activeIntervals += 1;
                return originalSetInterval(callback, timeout, ...args);
            });
        const clearIntervalSpy = vi
            .spyOn(window, "clearInterval")
            .mockImplementation((intervalId) => {
                if (activeIntervals > 0) activeIntervals -= 1;
                originalClearInterval(intervalId);
            });
        const request = vi.fn().mockResolvedValue({ unreadCount: 5 });
        const wrapper = ({ children }) => <StrictMode>{children}</StrictMode>;
        const { unmount } = renderHook(
            () => useUnreadNotifications({ id: "user-1" }, request),
            { wrapper },
        );

        await act(async () => {});
        expect(setIntervalSpy).toHaveBeenCalled();
        expect(activeIntervals).toBe(1);
        unmount();
        expect(clearIntervalSpy).toHaveBeenCalled();
        expect(activeIntervals).toBe(0);

        const callsAfterUnmount = request.mock.calls.length;
        act(() => vi.advanceTimersByTime(60000));
        expect(request.mock.calls.length).toBe(callsAfterUnmount);

        setIntervalSpy.mockRestore();
        clearIntervalSpy.mockRestore();
    });
});
