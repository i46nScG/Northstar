import bcrypt from "bcryptjs";
import { prisma } from "../config/prisma.js";
import { createCsrfToken } from "../middlewares/csrf.js";
import { formatZodError, loginSchema, registerSchema } from "../utils/validation.js";
import { toSessionUser } from "../utils/sessionUser.js";

const isProduction = process.env.NODE_ENV === "production";

export function getMe(req, res) {
    res.json({
        user: req.session?.user ?? null,
        ...(req.suspendedAccount ? { suspended: true } : {}),
    });
}

export async function register(req, res, next) {
    try {
        if (req.session?.user) {
            return res.status(409).json({ error: "You are already signed in." });
        }

        const parsed = registerSchema.safeParse(req.body ?? {});
        if (!parsed.success) {
            return res.status(400).json({ error: formatZodError(parsed.error) });
        }

        const { username, displayName, email, password } = parsed.data;

        const existing = await prisma.user.findFirst({
            where: {
                OR: [{ username }, { email }],
            },
            select: { username: true, email: true },
        });

        if (existing) {
            const conflictMessage =
                existing.username === username
                    ? "That username is already taken."
                    : "An account with that email already exists.";
            return res.status(409).json({ error: conflictMessage });
        }

        const passwordHash = await bcrypt.hash(password, 12);

        await prisma.user.create({
            data: {
                username,
                displayName,
                email,
                passwordHash,
            },
        });

        res.status(201).json({
            message: "Your account has been created. You can now sign in.",
        });
    } catch (error) {
        if (error?.code === "P2002") {
            return res.status(409).json({
                error: "Username or email is already in use.",
            });
        }
        next(error);
    }
}

export async function login(req, res, next) {
    try {
        if (req.session?.user) {
            return res.json({ user: req.session.user });
        }

        const parsed = loginSchema.safeParse(req.body ?? {});
        if (!parsed.success) {
            return res.status(400).json({ error: formatZodError(parsed.error) });
        }

        const { identifier, password } = parsed.data;

        const user = await prisma.user.findFirst({
            where: {
                OR: [{ username: identifier }, { email: identifier }],
            },
        });

        if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
            return res.status(401).json({ error: "Incorrect username/email or password." });
        }

        if (user.isSuspended) {
            return res.status(403).json({
                error: "This account has been suspended by an administrator.",
            });
        }

        const sessionUser = toSessionUser(user);

        req.session.regenerate((error) => {
            if (error) return next(error);

            req.session.user = sessionUser;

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
}

export function logout(req, res, next) {
    if (!req.session) {
        res.clearCookie("sessionId", {
            httpOnly: true,
            secure: isProduction,
            sameSite: "lax",
        });
        return res.json({ message: "You have been signed out." });
    }
    req.session.destroy((error) => {
        if (error) return next(error);

        res.clearCookie("sessionId", {
            httpOnly: true,
            secure: isProduction,
            sameSite: "lax",
        });

        res.json({ message: "You have been signed out." });
    });
}
