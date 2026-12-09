import { prisma } from "../config/prisma.js";
import { createNotification } from "../utils/notifications.js";

const DEFAULT_FOLLOW_LIST_LIMIT = 20;
const MAX_FOLLOW_LIST_LIMIT = 50;

async function getFollowersCount(userId) {
    return prisma.follow.count({
        where: { followingId: userId, status: "ACCEPTED" },
    });
}

async function getFollowingCount(userId) {
    return prisma.follow.count({
        where: { followerId: userId, status: "ACCEPTED" },
    });
}

function parseFollowListLimit(rawLimit) {
    const parsed = Number.parseInt(String(rawLimit ?? DEFAULT_FOLLOW_LIST_LIMIT), 10);
    if (Number.isNaN(parsed) || parsed < 1) return DEFAULT_FOLLOW_LIST_LIMIT;
    return Math.min(parsed, MAX_FOLLOW_LIST_LIMIT);
}

async function canViewFollowLists(targetUser, viewer) {
    const viewerId = viewer?.id ?? null;
    const isAdmin = viewer?.role === "ADMIN";
    if (!targetUser.isPrivate || viewerId === targetUser.id || isAdmin) return true;
    if (!viewerId) return false;

    const follow = await prisma.follow.findUnique({
        where: {
            followerId_followingId: {
                followerId: viewerId,
                followingId: targetUser.id,
            },
        },
        select: { status: true },
    });

    return follow?.status === "ACCEPTED";
}

async function getFollowList(req, res, next, listType) {
    try {
        const username = String(req.params.username || "")
            .trim()
            .toLowerCase();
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

        const viewer = req.session?.user ?? null;
        if (!(await canViewFollowLists(targetUser, viewer))) {
            return res.status(403).json({ error: "This account's follow lists are private." });
        }

        const limit = parseFollowListLimit(req.query.limit);
        const cursor =
            typeof req.query.cursor === "string" && req.query.cursor.trim()
                ? req.query.cursor.trim()
                : null;
        const relationField = listType === "followers" ? "follower" : "following";
        const relationOwnerField = listType === "followers" ? "followingId" : "followerId";
        const follows = await prisma.follow.findMany({
            where: {
                [relationOwnerField]: targetUser.id,
                status: "ACCEPTED",
            },
            orderBy: [{ createdAt: "desc" }, { id: "desc" }],
            take: limit + 1,
            ...(cursor ? { cursor: { id: cursor }, skip: 1 } : {}),
            select: {
                id: true,
                [relationField]: {
                    select: {
                        id: true,
                        username: true,
                        displayName: true,
                        role: true,
                    },
                },
            },
        });

        const hasMore = follows.length > limit;
        const page = hasMore ? follows.slice(0, limit) : follows;
        const nextCursor = hasMore ? page.at(-1).id : null;

        res.json({
            users: page.map((follow) => ({
                ...follow[relationField],
                followId: follow.id,
            })),
            nextCursor,
        });
    } catch (error) {
        next(error);
    }
}

export function getFollowers(req, res, next) {
    return getFollowList(req, res, next, "followers");
}

export function getFollowing(req, res, next) {
    return getFollowList(req, res, next, "following");
}

export async function followUser(req, res, next) {
    try {
        const username = String(req.params.username || "")
            .trim()
            .toLowerCase();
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
            return res.status(400).json({ error: "You cannot follow yourself." });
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
        const username = String(req.params.username || "")
            .trim()
            .toLowerCase();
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
        const followingCount = await getFollowingCount(req.session.user.id);
        res.json({ status: null, followersCount, followingCount });
    } catch (error) {
        next(error);
    }
}

export async function removeFollower(req, res, next) {
    try {
        const username = String(req.params.username || "")
            .trim()
            .toLowerCase();
        if (!username) {
            return res.status(400).json({ error: "Username is required." });
        }

        const follower = await prisma.user.findUnique({
            where: { username },
            select: { id: true },
        });

        if (!follower) {
            return res.status(404).json({ error: "Follower not found." });
        }

        const relation = await prisma.follow.findUnique({
            where: {
                followerId_followingId: {
                    followerId: follower.id,
                    followingId: req.session.user.id,
                },
            },
            select: { id: true, status: true },
        });

        if (!relation || relation.status !== "ACCEPTED") {
            return res.status(404).json({ error: "Follower not found." });
        }

        await prisma.follow.delete({ where: { id: relation.id } });
        const followersCount = await getFollowersCount(req.session.user.id);

        res.json({ message: "Follower removed.", followersCount });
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
                        role: true,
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
            return res.status(404).json({ error: "Follow request not found." });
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
            return res.status(404).json({ error: "Follow request not found." });
        }

        await prisma.follow.delete({ where: { id: followId } });
        res.json({ message: "Follow request declined.", id: followId });
    } catch (error) {
        next(error);
    }
}
