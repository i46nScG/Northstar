import dotenv from "dotenv";
import express from "express";
import session from "express-session";
import helmet from "helmet";
import { fileURLToPath } from "node:url";
import path from "node:path";
import { UpstashSessionStore } from "./config/redis.js";
import { createCsrfToken, csrfProtection } from "./middlewares/csrf.js";
import { hydrateSessionUser } from "./utils/sessionUser.js";
import authRoutes from "./routes/authRoutes.js";
import accountRoutes from "./routes/accountRoutes.js";
import userRoutes from "./routes/userRoutes.js";
import postRoutes from "./routes/postRoutes.js";
import followRoutes from "./routes/followRoutes.js";
import searchRoutes from "./routes/searchRoutes.js";
import notificationRoutes from "./routes/notificationRoutes.js";
import adminRoutes from "./routes/adminRoutes.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, "..");

dotenv.config({
    path: process.env.NODE_ENV === "development" ? ".env.development" : ".env",
});

const app = express();
const isProduction = process.env.NODE_ENV === "production";

if (!process.env.SESSION_SECRET || process.env.SESSION_SECRET.length < 32) {
    throw new Error("SESSION_SECRET must be at least 32 characters long.");
}

if (isProduction) app.set("trust proxy", 1);

app.disable("x-powered-by");
app.use(
    helmet({
        contentSecurityPolicy: {
            directives: {
                scriptSrc: ["'self'", "https://challenges.cloudflare.com"],
                frameSrc: ["'self'", "https://challenges.cloudflare.com"],
            },
        },
    }),
);
app.use(express.json({ limit: "10kb" }));
app.use(express.urlencoded({ extended: false, limit: "10kb" }));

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

app.get("/api/csrf", (req, res) => {
    res.json({ csrfToken: createCsrfToken(req) });
});

app.use("/api", csrfProtection);
app.use("/api", hydrateSessionUser);
app.use("/api/auth", authRoutes);
app.use("/api/account", accountRoutes);
app.use("/api/users", userRoutes);
app.use("/api/posts", postRoutes);
app.use("/api/follows", followRoutes);
app.use("/api/search", searchRoutes);
app.use("/api/notifications", notificationRoutes);
app.use("/api/admin", adminRoutes);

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
