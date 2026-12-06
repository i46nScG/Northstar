import bcrypt from "bcryptjs";
import { prisma } from "../config/prisma.js";
import { invalidatePublicFeedCache } from "../utils/cache.js";
import {
    formatZodError,
    updateEmailSchema,
    updatePasswordSchema,
    updatePrivacySchema,
    updateProfileSchema,
    updateUsernameSchema,
} from "../utils/validation.js";

function toSessionUser(user) {
    return {
        id: user.id,
        username: user.username,
        displayName: user.displayName,
        email: user.email,
        bio: user.bio,
        isPrivate: user.isPrivate,
    };
}

function saveSessionUser(req, res, user, message) {
    req.session.user = toSessionUser(user);
    req.session.save((error) => {
        if (error) {
            return res
                .status(500)
                .json({ error: "Failed to save session." });
        }
        res.json({ user: req.session.user, message });
    });
}

export async function updateProfile(req, res, next) {
    try {
        const parsed = updateProfileSchema.safeParse(req.body ?? {});
        if (!parsed.success) {
            return res.status(400).json({ error: formatZodError(parsed.error) });
        }

        const updated = await prisma.user.update({
            where: { id: req.session.user.id },
            data: {
                displayName: parsed.data.displayName,
                bio: parsed.data.bio,
            },
        });

        await invalidatePublicFeedCache();
        saveSessionUser(req, res, updated, "Profile updated.");
    } catch (error) {
        next(error);
    }
}

export async function updateUsername(req, res, next) {
    try {
        const parsed = updateUsernameSchema.safeParse(req.body ?? {});
        if (!parsed.success) {
            return res.status(400).json({ error: formatZodError(parsed.error) });
        }

        const { username } = parsed.data;
        if (username === req.session.user.username) {
            return res.json({
                user: req.session.user,
                message: "Username is unchanged.",
            });
        }

        const existing = await prisma.user.findUnique({
            where: { username },
            select: { id: true },
        });
        if (existing) {
            return res
                .status(409)
                .json({ error: "That username is already taken." });
        }

        const updated = await prisma.user.update({
            where: { id: req.session.user.id },
            data: { username },
        });

        await invalidatePublicFeedCache();
        saveSessionUser(req, res, updated, "Username updated.");
    } catch (error) {
        if (error?.code === "P2002") {
            return res
                .status(409)
                .json({ error: "That username is already taken." });
        }
        next(error);
    }
}

export async function updateEmail(req, res, next) {
    try {
        const parsed = updateEmailSchema.safeParse(req.body ?? {});
        if (!parsed.success) {
            return res.status(400).json({ error: formatZodError(parsed.error) });
        }

        const { email, currentPassword } = parsed.data;
        const user = await prisma.user.findUnique({
            where: { id: req.session.user.id },
        });

        if (!user || !(await bcrypt.compare(currentPassword, user.passwordHash))) {
            return res
                .status(401)
                .json({ error: "Current password is incorrect." });
        }

        if (email === user.email) {
            return res.json({
                user: req.session.user,
                message: "Email is unchanged.",
            });
        }

        const existing = await prisma.user.findUnique({
            where: { email },
            select: { id: true },
        });
        if (existing) {
            return res
                .status(409)
                .json({ error: "An account with that email already exists." });
        }

        const updated = await prisma.user.update({
            where: { id: user.id },
            data: { email },
        });

        saveSessionUser(req, res, updated, "Email updated.");
    } catch (error) {
        if (error?.code === "P2002") {
            return res
                .status(409)
                .json({ error: "An account with that email already exists." });
        }
        next(error);
    }
}

export async function updatePassword(req, res, next) {
    try {
        const parsed = updatePasswordSchema.safeParse(req.body ?? {});
        if (!parsed.success) {
            return res.status(400).json({ error: formatZodError(parsed.error) });
        }

        const { currentPassword, newPassword } = parsed.data;
        const user = await prisma.user.findUnique({
            where: { id: req.session.user.id },
        });

        if (!user || !(await bcrypt.compare(currentPassword, user.passwordHash))) {
            return res
                .status(401)
                .json({ error: "Current password is incorrect." });
        }

        const passwordHash = await bcrypt.hash(newPassword, 12);
        await prisma.user.update({
            where: { id: user.id },
            data: { passwordHash },
        });

        res.json({ message: "Password updated successfully." });
    } catch (error) {
        next(error);
    }
}

export async function updatePrivacy(req, res, next) {
    try {
        const parsed = updatePrivacySchema.safeParse(req.body ?? {});
        if (!parsed.success) {
            return res.status(400).json({ error: formatZodError(parsed.error) });
        }

        const updated = await prisma.user.update({
            where: { id: req.session.user.id },
            data: { isPrivate: parsed.data.isPrivate },
        });

        if (!updated.isPrivate) {
            await prisma.follow.updateMany({
                where: { followingId: updated.id, status: "PENDING" },
                data: { status: "ACCEPTED" },
            });
        }

        await invalidatePublicFeedCache();

        saveSessionUser(
            req,
            res,
            updated,
            updated.isPrivate
                ? "Your account is now private."
                : "Your account is now public.",
        );
    } catch (error) {
        next(error);
    }
}
