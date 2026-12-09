import { prisma } from "../config/prisma.js";

const isProduction = process.env.NODE_ENV === "production";

export function toSessionUser(user) {
    return {
        id: user.id,
        username: user.username,
        displayName: user.displayName,
        email: user.email,
        bio: user.bio,
        isPrivate: user.isPrivate,
        role: user.role ?? "USER",
    };
}

function clearAuthSession(req, res) {
    return new Promise((resolve) => {
        req.session.destroy(() => {
            res.clearCookie("sessionId", {
                httpOnly: true,
                secure: isProduction,
                sameSite: "lax",
            });
            resolve();
        });
    });
}

export async function hydrateSessionUser(req, res, next) {
    const sessionUserId = req.session?.user?.id;
    if (!sessionUserId) {
        return next();
    }

    try {
        const user = await prisma.user.findUnique({
            where: { id: sessionUserId },
            select: {
                id: true,
                username: true,
                displayName: true,
                email: true,
                bio: true,
                isPrivate: true,
                role: true,
                isSuspended: true,
            },
        });

        if (!user || user.isSuspended) {
            if (user?.isSuspended) {
                req.suspendedAccount = true;
            }
            await clearAuthSession(req, res);
            return next();
        }

        req.session.user = toSessionUser(user);
        next();
    } catch (error) {
        next(error);
    }
}
