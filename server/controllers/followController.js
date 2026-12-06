import { prisma } from "../config/prisma.js";
import { createNotification } from "../utils/notifications.js";

async function getFollowersCount(userId) {
    return prisma.follow.count({
        where: { followingId: userId, status: "ACCEPTED" },
    });
}

export async function followUser(req, res, next) {
    try {
        const username = String(req.params.username || "").trim().toLowerCase();
        if (!username) {
            return res.status(400).json({ error: "Username is required." });
        }

        const targetUser = await prisma.user.findUnique({
            where: { username },
            select: { id: true, isPrivate: true },
        });

        if (!targetUser) {
            return res.status(404).json({ error: "User not found." });
        }

        const followerId = req.session.user.id;
        if (followerId === targetUser.id) {
            return res
                .status(400)
                .json({ error: "You cannot follow yourself." });
        }

        const existing = await prisma.follow.findUnique({
            where: {
                followerId_followingId: {
                    followerId,
                    followingId: targetUser.id,
                },
            },
        });

        if (existing) {
            const followersCount = await getFollowersCount(targetUser.id);
            return res.json({
                status: existing.status,
                followersCount,
            });
        }

        const status = targetUser.isPrivate ? "PENDING" : "ACCEPTED";
        await prisma.follow.create({
            data: {
                followerId,
                followingId: targetUser.id,
                status,
            },
        });

        await createNotification({
            recipientId: targetUser.id,
            actorId: followerId,
            type: status === "PENDING" ? "FOLLOW_REQUEST" : "FOLLOW",
        });

        const followersCount = await getFollowersCount(targetUser.id);
        res.status(201).json({ status, followersCount });
    } catch (error) {
        next(error);
    }
}

export async function unfollowUser(req, res, next) {
    try {
        const username = String(req.params.username || "").trim().toLowerCase();
        if (!username) {
            return res.status(400).json({ error: "Username is required." });
        }

        const targetUser = await prisma.user.findUnique({
            where: { username },
            select: { id: true },
        });

        if (!targetUser) {
            return res.status(404).json({ error: "User not found." });
        }

        await prisma.follow.deleteMany({
            where: {
                followerId: req.session.user.id,
                followingId: targetUser.id,
            },
        });

        const followersCount = await getFollowersCount(targetUser.id);
        res.json({ status: null, followersCount });
    } catch (error) {
        next(error);
    }
}

export async function getFollowRequests(req, res, next) {
    try {
        const requests = await prisma.follow.findMany({
            where: {
                followingId: req.session.user.id,
                status: "PENDING",
            },
            orderBy: { createdAt: "desc" },
            select: {
                id: true,
                createdAt: true,
                follower: {
                    select: {
                        id: true,
                        username: true,
                        displayName: true,
                        bio: true,
                    },
                },
            },
        });

        res.json({ requests });
    } catch (error) {
        next(error);
    }
}

export async function acceptFollowRequest(req, res, next) {
    try {
        const followId = String(req.params.followId || "").trim();
        const existing = await prisma.follow.findUnique({
            where: { id: followId },
        });

        if (!existing || existing.followingId !== req.session.user.id) {
            return res
                .status(404)
                .json({ error: "Follow request not found." });
        }

        await prisma.follow.update({
            where: { id: followId },
            data: { status: "ACCEPTED" },
        });

        res.json({ message: "Follow request accepted.", id: followId });
    } catch (error) {
        next(error);
    }
}

export async function rejectFollowRequest(req, res, next) {
    try {
        const followId = String(req.params.followId || "").trim();
        const existing = await prisma.follow.findUnique({
            where: { id: followId },
        });

        if (!existing || existing.followingId !== req.session.user.id) {
            return res
                .status(404)
                .json({ error: "Follow request not found." });
        }

        await prisma.follow.delete({ where: { id: followId } });
        res.json({ message: "Follow request declined.", id: followId });
    } catch (error) {
        next(error);
    }
}
