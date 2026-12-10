import pg from "pg";

const defaultTestDatabaseUrl =
    "postgresql://tokioshy@localhost/northstar_test?host=/var/run/postgresql&schema=public";
const testDatabaseUrl = process.env.TEST_DATABASE_URL || defaultTestDatabaseUrl;

function isExpectedTestDatabaseUrl(url) {
    try {
        const parsed = new URL(url);
        return (
            ["postgres:", "postgresql:"].includes(parsed.protocol) &&
            parsed.pathname === "/northstar_test"
        );
    } catch {
        return false;
    }
}

if (!isExpectedTestDatabaseUrl(testDatabaseUrl)) {
    throw new Error(
        "Refusing to run tests: TEST_DATABASE_URL must identify PostgreSQL database northstar_test.",
    );
}

process.env.NODE_ENV = "test";
process.env.SESSION_SECRET = "northstar-vitest-session-secret-at-least-32";
process.env.TURNSTILE_SECRET_KEY = "northstar-vitest-turnstile-secret";
process.env.DATABASE_URL = testDatabaseUrl;

const pool = new pg.Pool({ connectionString: testDatabaseUrl });
try {
    const result = await pool.query("SELECT current_database() AS database");
    if (result.rows[0]?.database !== "northstar_test") {
        throw new Error(
            "Refusing to run tests: connected database is not northstar_test.",
        );
    }
} finally {
    await pool.end();
}
