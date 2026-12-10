import { defineConfig } from "vitest/config";

export default defineConfig({
    test: {
        environment: "node",
        setupFiles: ["./tests/setup.js"],
        include: ["tests/**/*.test.{js,jsx}"],
        fileParallelism: false,
        clearMocks: true,
        restoreMocks: true,
    },
});
