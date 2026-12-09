import { z } from "zod";
import { prisma } from "../config/prisma.js";
import { invalidatePublicFeedCache } from "../utils/cache.js";
import { formatZodError } from "../utils/validation.js";

const updateRoleSchema = z.object({
    role: z.enum(["USER", "ADMIN"], {
        error: "Role must be USER or ADMIN.",
    }),
});

const updateSuspensionSchema = z.object({
    isSuspended: z.boolean({
        required_error: "isSuspended must be a boolean.",
    }),
});

function parsePagination(query, defaultLimit = 15, maxLimit = 50) {
    const page = Math.max(1, Number.parseInt(String(query.page ?? "1"), 10) || 1);
    const rawLimit = Number.parseInt(String(query.limit ?? defaultLimit), 10) || defaultLimit;
    const limit = Math.min(Math.max(1, rawLimit), maxLimit);
    return { page, limit, skip: (page - 1) * limit };
}

function buildDailyBuckets(days) {
    const now = new Date();
    const start = new Date(
        Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() - (days - 1)),
    );
    const buckets = new Map();

    for (let offset = 0; offset < days; offset += 1) {
        const day = new Date(start.getTime() + offset * 86_400_000);
        const key = day.toISOString().slice(0, 10);
        const label = day.toLocaleDateString("en-US", {
            month: "short",
            day: "numeric",
            timeZone: "UTC",
        });
        buckets.set(key, {
            date: key,
            label,
            users: 0,
            posts: 0,
            replies: 0,
            likes: 0,
        });
    }

    return { start, buckets };
}

export async function getAdminStats(req, res, next) {
    try {
        const rawDays = Number.parseInt(String(req.query.days ?? "14"), 10);
        const days = rawDays === 7 || rawDays === 30 ? rawDays : 14;
        const { start, buckets } = buildDailyBuckets(days);
        const sevenDaysAgo = new Date(Date.now() - 7 * 86_400_000);

        const [
            totalUsers,
            totalPosts,
            totalReplies,
            totalLikes,
            totalFollows,
            pendingFollowRequests,
            privateUsers,
            adminUsers,
            suspendedUsers,
            newUsersLast7d,
            newPostsLast7d,
            recentUsers,
            recentPosts,
            recentLikes,
            topUsersRaw,
        ] = await Promise.all([
            prisma.user.count(),
            prisma.post.count({ where: { parentId: null } }),
            prisma.post.count({ where: { parentId: { not: null } } }),
            prisma.like.count(),
            prisma.follow.count({ where: { status: "ACCEPTED" } }),
            prisma.follow.count({ where: { status: "PENDING" } }),
            prisma.user.count({ where: { isPrivate: true } }),
            prisma.user.count({ where: { role: "ADMIN" } }),
            prisma.user.count({ where: { isSuspended: true } }),
            prisma.user.count({ where: { createdAt: { gte: sevenDaysAgo } } }),
            prisma.post.count({ where: { createdAt: { gte: sevenDaysAgo } } }),
            prisma.user.findMany({
                where: { createdAt: { gte: start } },
                select: { createdAt: true },
            }),
            prisma.post.findMany({
                where: { createdAt: { gte: start } },
                select: { createdAt: true, parentId: true },
            }),
            prisma.like.findMany({
                where: { createdAt: { gte: start } },
                select: { createdAt: true },
            }),
            prisma.user.findMany({
                take: 6,
                orderBy: [{ followers: { _count: "desc" } }, { posts: { _count: "desc" } }],
                select: {
                    id: true,
                    username: true,
                    displayName: true,
                    role: true,
                    isPrivate: true,
                    isSuspended: true,
                    _count: {
                        select: {
                            posts: true,
                            followers: { where: { status: "ACCEPTED" } },
                        },
                    },
                },
            }),
        ]);

        for (const item of recentUsers) {
            const bucket = buckets.get(item.createdAt.toISOString().slice(0, 10));
            if (bucket) bucket.users += 1;
        }
        for (const item of recentPosts) {
            const bucket = buckets.get(item.createdAt.toISOString().slice(0, 10));
            if (bucket) {
                if (item.parentId) bucket.replies += 1;
                else bucket.posts += 1;
            }
        }
        for (const item of recentLikes) {
            const bucket = buckets.get(item.createdAt.toISOString().slice(0, 10));
            if (bucket) bucket.likes += 1;
        }

        const publicActiveUsers = Math.max(0, totalUsers - privateUsers);
        const standardUsers = Math.max(0, totalUsers - adminUsers);

        res.json({
            summary: {
                totalUsers,
                totalPosts,
                totalReplies,
                totalLikes,
                totalFollows,
                pendingFollowRequests,
                privateUsers,
                adminUsers,
                suspendedUsers,
                newUsersLast7d,
                newPostsLast7d,
            },
            dailyActivity: Array.from(buckets.values()),
            accountBreakdown: [
                { name: "Public", value: publicActiveUsers },
                { name: "Private", value: privateUsers },
            ],
            statusBreakdown: [
                { name: "Active", value: Math.max(0, totalUsers - suspendedUsers) },
                { name: "Suspended", value: suspendedUsers },
            ],
            roleBreakdown: [
                { name: "Members", value: standardUsers },
                { name: "Admins", value: adminUsers },
            ],
            topAccounts: topUsersRaw.map((account) => ({
                id: account.id,
                username: account.username,
                displayName: account.displayName,
                role: account.role,
                isPrivate: account.isPrivate,
                isSuspended: account.isSuspended,
                followersCount: account._count.followers,
                postsCount: account._count.posts,
            })),
        });
    } catch (error) {
        next(error);
    }
}

export async function getAdminUsers(req, res, next) {
    try {
        const q = String(req.query.q || "").trim();
        const filter = String(req.query.filter || "all").toLowerCase();
        const { page, limit, skip } = parsePagination(req.query, 15, 50);

        const cleanQuery = q.startsWith("@") ? q.slice(1) : q;

        const where = {
            ...(q
                ? {
                      OR: [
                          { username: { contains: cleanQuery, mode: "insensitive" } },
                          { displayName: { contains: q, mode: "insensitive" } },
                          { email: { contains: q, mode: "insensitive" } },
                      ],
                  }
                : {}),
            ...(filter === "admins"
                ? { role: "ADMIN" }
                : filter === "private"
                  ? { isPrivate: true }
                  : filter === "suspended"
                    ? { isSuspended: true }
                    : {}),
        };

        const [total, users] = await Promise.all([
            prisma.user.count({ where }),
            prisma.user.findMany({
                where,
                orderBy: [{ createdAt: "desc" }, { id: "desc" }],
                skip,
                take: limit,
                select: {
                    id: true,
                    username: true,
                    displayName: true,
                    email: true,
                    bio: true,
                    isPrivate: true,
                    role: true,
                    isSuspended: true,
                    createdAt: true,
                    _count: {
                        select: {
                            posts: true,
                            followers: { where: { status: "ACCEPTED" } },
                            following: { where: { status: "ACCEPTED" } },
                        },
                    },
                },
            }),
        ]);

        res.json({
            users: users.map((user) => ({
                id: user.id,
                username: user.username,
                displayName: user.displayName,
                email: user.email,
                bio: user.bio,
                isPrivate: user.isPrivate,
                role: user.role,
                isSuspended: user.isSuspended,
                createdAt: user.createdAt,
                postsCount: user._count.posts,
                followersCount: user._count.followers,
                followingCount: user._count.following,
            })),
            total,
            page,
            totalPages: Math.max(1, Math.ceil(total / limit)),
        });
    } catch (error) {
        next(error);
    }
}

export async function getAdminUserDetail(req, res, next) {
    try {
        const userId = String(req.params.id || "").trim();
        if (!userId) {
            return res.status(400).json({ error: "User ID is required." });
        }

        const user = await prisma.user.findUnique({
            where: { id: userId },
            select: {
                id: true,
                username: true,
                displayName: true,
                email: true,
                bio: true,
                isPrivate: true,
                role: true,
                isSuspended: true,
                createdAt: true,
                _count: {
                    select: {
                        posts: true,
                        likes: true,
                    },
                },
            },
        });

        if (!user) {
            return res.status(404).json({ error: "User not found." });
        }

        const [followers, following, pendingRequests] = await Promise.all([
            prisma.follow.findMany({
                where: { followingId: user.id, status: "ACCEPTED" },
                orderBy: [{ createdAt: "desc" }],
                take: 100,
                select: {
                    id: true,
                    createdAt: true,
                    follower: {
                        select: {
                            id: true,
                            username: true,
                            displayName: true,
                            role: true,
                            isPrivate: true,
                        },
                    },
                },
            }),
            prisma.follow.findMany({
                where: { followerId: user.id, status: "ACCEPTED" },
                orderBy: [{ createdAt: "desc" }],
                take: 100,
                select: {
                    id: true,
                    createdAt: true,
                    following: {
                        select: {
                            id: true,
                            username: true,
                            displayName: true,
                            role: true,
                            isPrivate: true,
                        },
                    },
                },
            }),
            prisma.follow.findMany({
                where: { followingId: user.id, status: "PENDING" },
                orderBy: [{ createdAt: "desc" }],
                take: 100,
                select: {
                    id: true,
                    createdAt: true,
                    follower: {
                        select: {
                            id: true,
                            username: true,
                            displayName: true,
                            role: true,
                            isPrivate: true,
                        },
                    },
                },
            }),
        ]);

        res.json({
            user: {
                id: user.id,
                username: user.username,
                displayName: user.displayName,
                email: user.email,
                bio: user.bio,
                isPrivate: user.isPrivate,
                role: user.role,
                isSuspended: user.isSuspended,
                createdAt: user.createdAt,
                postsCount: user._count.posts,
                likesCount: user._count.likes,
                followersCount: followers.length,
                followingCount: following.length,
                pendingRequestsCount: pendingRequests.length,
            },
            followers: followers.map((item) => ({
                followId: item.id,
                createdAt: item.createdAt,
                ...item.follower,
            })),
            following: following.map((item) => ({
                followId: item.id,
                createdAt: item.createdAt,
                ...item.following,
            })),
            pendingRequests: pendingRequests.map((item) => ({
                followId: item.id,
                createdAt: item.createdAt,
                ...item.follower,
            })),
        });
    } catch (error) {
        next(error);
    }
}

export async function updateAdminUserRole(req, res, next) {
    try {
        const userId = String(req.params.id || "").trim();
        const parsed = updateRoleSchema.safeParse(req.body ?? {});
        if (!parsed.success) {
            return res.status(400).json({ error: formatZodError(parsed.error) });
        }

        if (userId === req.session.user.id && parsed.data.role !== "ADMIN") {
            return res.status(400).json({
                error: "You cannot remove your own administrator role.",
            });
        }

        const existing = await prisma.user.findUnique({
            where: { id: userId },
            select: { id: true },
        });
        if (!existing) {
            return res.status(404).json({ error: "User not found." });
        }

        const updated = await prisma.user.update({
            where: { id: userId },
            data: { role: parsed.data.role },
            select: {
                id: true,
                username: true,
                displayName: true,
                role: true,
                isSuspended: true,
            },
        });

        await invalidatePublicFeedCache();

        res.json({
            user: updated,
            message:
                updated.role === "ADMIN"
                    ? `@${updated.username} has been promoted to Admin.`
                    : `@${updated.username} is now a standard member.`,
        });
    } catch (error) {
        next(error);
    }
}

export async function updateAdminUserSuspension(req, res, next) {
    try {
        const userId = String(req.params.id || "").trim();
        const parsed = updateSuspensionSchema.safeParse(req.body ?? {});
        if (!parsed.success) {
            return res.status(400).json({ error: formatZodError(parsed.error) });
        }

        if (userId === req.session.user.id) {
            return res.status(400).json({
                error: "You cannot suspend your own account.",
            });
        }

        const existing = await prisma.user.findUnique({
            where: { id: userId },
            select: { id: true },
        });
        if (!existing) {
            return res.status(404).json({ error: "User not found." });
        }

        const updated = await prisma.user.update({
            where: { id: userId },
            data: { isSuspended: parsed.data.isSuspended },
            select: {
                id: true,
                username: true,
                displayName: true,
                role: true,
                isSuspended: true,
            },
        });

        res.json({
            user: updated,
            message: updated.isSuspended
                ? `@${updated.username} has been suspended.`
                : `@${updated.username} has been reactivated.`,
        });
    } catch (error) {
        next(error);
    }
}

export async function deleteAdminUser(req, res, next) {
    try {
        const userId = String(req.params.id || "").trim();
        if (!userId) {
            return res.status(400).json({ error: "User ID is required." });
        }

        if (userId === req.session.user.id) {
            return res.status(400).json({
                error: "You cannot delete your own account from the admin panel.",
            });
        }

        const existing = await prisma.user.findUnique({
            where: { id: userId },
            select: { id: true, username: true },
        });

        if (!existing) {
            return res.status(404).json({ error: "User not found." });
        }

        await prisma.user.delete({ where: { id: userId } });
        await invalidatePublicFeedCache();

        res.json({
            id: userId,
            message: `Account @${existing.username} and all associated content have been deleted.`,
        });
    } catch (error) {
        next(error);
    }
}

export async function deleteAdminFollow(req, res, next) {
    try {
        const followId = String(req.params.followId || "").trim();
        if (!followId) {
            return res.status(400).json({ error: "Follow relationship ID is required." });
        }

        const existing = await prisma.follow.findUnique({
            where: { id: followId },
            select: {
                id: true,
                followerId: true,
                followingId: true,
                status: true,
            },
        });

        if (!existing) {
            return res.status(404).json({ error: "Follow relationship not found." });
        }

        await prisma.follow.delete({ where: { id: followId } });

        const [followerFollowingCount, followingFollowersCount] = await Promise.all([
            prisma.follow.count({
                where: { followerId: existing.followerId, status: "ACCEPTED" },
            }),
            prisma.follow.count({
                where: { followingId: existing.followingId, status: "ACCEPTED" },
            }),
        ]);

        res.json({
            followId,
            followerId: existing.followerId,
            followingId: existing.followingId,
            followerFollowingCount,
            followingFollowersCount,
            message:
                existing.status === "PENDING"
                    ? "Follow request removed."
                    : "Follow relationship removed.",
        });
    } catch (error) {
        next(error);
    }
}

export async function getAdminPosts(req, res, next) {
    try {
        const q = String(req.query.q || "").trim();
        const type = String(req.query.type || "all").toLowerCase();
        const { page, limit, skip } = parsePagination(req.query, 15, 50);

        const cleanQuery = q.startsWith("@") ? q.slice(1) : q;

        const where = {
            ...(type === "posts"
                ? { parentId: null }
                : type === "replies"
                  ? { parentId: { not: null } }
                  : {}),
            ...(q
                ? {
                      OR: [
                          { content: { contains: q, mode: "insensitive" } },
                          {
                              author: {
                                  username: { contains: cleanQuery, mode: "insensitive" },
                              },
                          },
                          {
                              author: {
                                  displayName: { contains: q, mode: "insensitive" },
                              },
                          },
                      ],
                  }
                : {}),
        };

        const [total, posts] = await Promise.all([
            prisma.post.count({ where }),
            prisma.post.findMany({
                where,
                orderBy: [{ createdAt: "desc" }, { id: "desc" }],
                skip,
                take: limit,
                select: {
                    id: true,
                    content: true,
                    parentId: true,
                    createdAt: true,
                    author: {
                        select: {
                            id: true,
                            username: true,
                            displayName: true,
                            role: true,
                            isPrivate: true,
                        },
                    },
                    parent: {
                        select: {
                            id: true,
                            content: true,
                            author: {
                                select: {
                                    username: true,
                                },
                            },
                        },
                    },
                    _count: {
                        select: {
                            likes: true,
                            replies: true,
                        },
                    },
                },
            }),
        ]);

        res.json({
            posts: posts.map((post) => ({
                id: post.id,
                content: post.content,
                parentId: post.parentId,
                createdAt: post.createdAt,
                author: post.author,
                replyTo: post.parent
                    ? {
                          id: post.parent.id,
                          content: post.parent.content,
                          username: post.parent.author.username,
                      }
                    : null,
                likeCount: post._count.likes,
                replyCount: post._count.replies,
            })),
            total,
            page,
            totalPages: Math.max(1, Math.ceil(total / limit)),
        });
    } catch (error) {
        next(error);
    }
}

export async function deleteAdminPost(req, res, next) {
    try {
        const postId = String(req.params.id || "").trim();
        if (!postId) {
            return res.status(400).json({ error: "Post ID is required." });
        }

        const existing = await prisma.post.findUnique({
            where: { id: postId },
            select: { id: true },
        });

        if (!existing) {
            return res.status(404).json({ error: "Post not found." });
        }

        await prisma.post.delete({ where: { id: postId } });
        await invalidatePublicFeedCache();

        res.json({ id: postId, message: "Post deleted." });
    } catch (error) {
        next(error);
    }
}
