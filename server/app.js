import "dotenv/config";
import express from "express";
import session from "express-session";
import { Redis } from "@upstash/redis";
import bcrypt from "bcryptjs";
import helmet from "helmet";
import { rateLimit } from "express-rate-limit";
import { randomBytes, timingSafeEqual } from "node:crypto";
import { fileURLToPath } from "node:url";
import path from "node:path";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, "..");

const app = express();
const redis = Redis.fromEnv();
const isProduction = process.env.NODE_ENV === "production";

if (!process.env.SESSION_SECRET || process.env.SESSION_SECRET.length < 32) {
    throw new Error("SESSION_SECRET must be at least 32 characters long.");
}

if (isProduction) app.set("trust proxy", 1);

app.disable("x-powered-by");
app.use(helmet());
app.use(express.json({ limit: "10kb" }));
app.use(express.urlencoded({ extended: false, limit: "10kb" }));

class UpstashSessionStore extends session.Store {
    async get(sid, callback) {
        try {
            const stored = await redis.get(`react-auth:session:${sid}`);
            if (!stored) return callback(null, null);

            const expires = stored.cookie?.expires
                ? new Date(stored.cookie.expires).getTime()
                : null;

            if (expires && expires <= Date.now()) {
                await redis.del(`react-auth:session:${sid}`);
                return callback(null, null);
            }

            callback(null, stored);
        } catch (error) {
            callback(error);
        }
    }

    async set(sid, sessionData, callback) {
        try {
            const expires = sessionData.cookie?.expires
                ? new Date(sessionData.cookie.expires).getTime()
                : Date.now() + (sessionData.cookie?.maxAge ?? 86_400_000);
            const ttlSeconds = Math.ceil((expires - Date.now()) / 1000);

            if (ttlSeconds <= 0) {
                await redis.del(`react-auth:session:${sid}`);
            } else {
                await redis.set(
                    `react-auth:session:${sid}`,
                    sessionData,
                    { ex: ttlSeconds },
                );
            }

            callback?.(null);
        } catch (error) {
            callback?.(error);
        }
    }

    async destroy(sid, callback) {
        try {
            await redis.del(`react-auth:session:${sid}`);
            callback?.(null);
        } catch (error) {
            callback?.(error);
        }
    }

    async touch(sid, sessionData, callback) {
        await this.set(sid, sessionData, callback);
    }
}

app.use(
    session({
        store: new UpstashSessionStore(),
        name: "sessionId",
        secret: process.env.SESSION_SECRET,
        resave: false,
        saveUninitialized: false,
        cookie: {
            httpOnly: true,
            secure: isProduction,
            sameSite: "lax",
            maxAge: 1000 * 60 * 60 * 24,
        },
    }),
);

const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 10,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    skipSuccessfulRequests: true,
    message: { error: "Too many attempts. Please try again later." },
});

function createCsrfToken(req) {
    if (!req.session.csrfToken) {
        req.session.csrfToken = randomBytes(32).toString("hex");
    }
    return req.session.csrfToken;
}

function csrfProtection(req, res, next) {
    if (["GET", "HEAD", "OPTIONS"].includes(req.method)) return next();

    const expectedToken = req.session.csrfToken;
    const submittedToken = req.get("x-csrf-token");

    if (!expectedToken || typeof submittedToken !== "string") {
        return res
            .status(403)
            .json({ error: "Invalid security token. Refresh and try again." });
    }

    const expected = Buffer.from(expectedToken);
    const submitted = Buffer.from(submittedToken);

    if (
        expected.length !== submitted.length ||
        !timingSafeEqual(expected, submitted)
    ) {
        return res
            .status(403)
            .json({ error: "Invalid security token. Refresh and try again." });
    }

    next();
}

app.get("/api/csrf", (req, res) => {
    res.json({ csrfToken: createCsrfToken(req) });
});

app.use("/api", csrfProtection);

function requireAuth(req, res, next) {
    if (!req.session.user) {
        return res.status(401).json({ error: "Authentication required." });
    }
    next();
}

function normalizeUsername(name) {
    return name.trim().toLowerCase();
}

function validateCredentials(name, password) {
    if (typeof name !== "string" || typeof password !== "string") {
        return "Please provide a valid username and password.";
    }

    if (!/^[a-zA-Z0-9_]{3,24}$/.test(name)) {
        return "Username must be 3–24 characters and use only letters, numbers, and underscores.";
    }

    if (password.length < 8 || password.length > 72) {
        return "Password must be between 8 and 72 characters.";
    }

    return null;
}

app.get("/api/auth/me", (req, res) => {
    res.json({ user: req.session.user ?? null });
});

app.post("/api/auth/register", authLimiter, async (req, res, next) => {
    try {
        if (req.session.user) {
            return res
                .status(409)
                .json({ error: "You are already signed in." });
        }

        const { name, password } = req.body ?? {};
        const validationError = validateCredentials(name, password);

        if (validationError) {
            return res.status(400).json({ error: validationError });
        }

        const username = normalizeUsername(name);
        const userKey = `react-auth:user:${username}`;
        const hashedPassword = await bcrypt.hash(password, 12);
        const created = await redis.set(
            userKey,
            {
                name: name.trim(),
                password: hashedPassword,
                createdAt: new Date().toISOString(),
            },
            { nx: true },
        );

        if (!created) {
            return res
                .status(409)
                .json({ error: "That username is already taken." });
        }

        res.status(201).json({
            message: "Your account has been created. You can now sign in.",
        });
    } catch (error) {
        next(error);
    }
});

app.post("/api/auth/login", authLimiter, async (req, res, next) => {
    try {
        if (req.session.user) {
            return res.json({ user: req.session.user });
        }

        const { name, password } = req.body ?? {};

        if (
            typeof name !== "string" ||
            typeof password !== "string" ||
            !name.trim() ||
            !password ||
            password.length > 72
        ) {
            return res.status(400).json({
                error: "Please provide a valid username and password.",
            });
        }

        const username = normalizeUsername(name);
        const user = await redis.get(`react-auth:user:${username}`);

        if (!user || !(await bcrypt.compare(password, user.password))) {
            return res
                .status(401)
                .json({ error: "Incorrect username or password." });
        }

        req.session.regenerate((error) => {
            if (error) return next(error);

            req.session.user = { name: user.name, username };

            req.session.save((saveError) => {
                if (saveError) return next(saveError);

                const csrfToken = createCsrfToken(req);
                req.session.save((tokenError) => {
                    if (tokenError) return next(tokenError);
                    res.json({ user: req.session.user, csrfToken });
                });
            });
        });
    } catch (error) {
        next(error);
    }
});

app.post("/api/auth/logout", requireAuth, (req, res, next) => {
    req.session.destroy((error) => {
        if (error) return next(error);

        res.clearCookie("sessionId", {
            httpOnly: true,
            secure: isProduction,
            sameSite: "lax",
        });

        res.json({ message: "You have been signed out." });
    });
});

if (isProduction && !process.env.VERCEL) {
    app.use(express.static(path.join(rootDir, "dist")));
    app.get(/.*/, (req, res) => {
        res.sendFile(path.join(rootDir, "dist", "index.html"));
    });
}

app.use((req, res) => {
    res.status(404).json({ error: "Endpoint not found." });
});

app.use((error, req, res, next) => {
    console.error(error);
    if (res.headersSent) return next(error);
    res.status(500).json({ error: "An unexpected server error occurred." });
});

export default app;
