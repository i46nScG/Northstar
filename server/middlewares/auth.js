import { rateLimit } from "express-rate-limit";

export const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 10,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    skipSuccessfulRequests: true,
    message: { error: "Too many attempts. Please try again later." },
});

export const postLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 30,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    keyGenerator: (req) => `user:${req.session.user.id}`,
    message: {
        error: "You are posting too fast. Please wait a few minutes and try again.",
    },
});

export function requireAuth(req, res, next) {
    if (req.suspendedAccount) {
        return res.status(403).json({ error: "Your account has been suspended." });
    }
    if (!req.session?.user) {
        return res.status(401).json({ error: "Authentication required." });
    }
    next();
}

export function requireAdmin(req, res, next) {
    if (req.suspendedAccount) {
        return res.status(403).json({ error: "Your account has been suspended." });
    }
    if (!req.session?.user) {
        return res.status(401).json({ error: "Authentication required." });
    }
    if (req.session.user.role !== "ADMIN") {
        return res.status(403).json({ error: "Administrator access required." });
    }
    next();
}
