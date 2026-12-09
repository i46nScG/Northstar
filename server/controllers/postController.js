import { prisma } from "../config/prisma.js";
import {
    getCachedPublicFeed,
    invalidatePublicFeedCache,
    setCachedPublicFeed,
} from "../utils/cache.js";
import { createNotification } from "../utils/notifications.js";
import { buildPostSelect, serializePost } from "../utils/postHelpers.js";
import { createPostSchema, formatZodError } from "../utils/validation.js";

const DEFAULT_LIMIT = 20;
const MAX_LIMIT = 50;
const FEED_CANDIDATE_LIMIT = 250;

function parseLimit(rawLimit) {
    const parsed = Number.parseInt(String(rawLimit ?? DEFAULT_LIMIT), 10);
    if (Number.isNaN(parsed) || parsed < 1) return DEFAULT_LIMIT;
    return Math.min(parsed, MAX_LIMIT);
}

async function canViewerSeeUserPosts(targetUser, viewer) {
    const viewerId = typeof viewer === "string" ? viewer : viewer?.id ?? null;
    const isAdmin = typeof viewer === "object" && viewer !== null && viewer.role === "ADMIN";
    if (!targetUser.isPrivate || isAdmin) return true;
    if (!viewerId) return false;
    if (viewerId === targetUser.id) return true;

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

export async function getHomeFeed(req, res, next) {
    try {
        const viewer = req.session?.user ?? null;
        const viewerId = viewer?.id ?? null;
        const limit = parseLimit(req.query.limit);
        const cursor =
            typeof req.query.cursor === "string" && req.query.cursor.trim()
                ? req.query.cursor.trim()
                : null;

        const isDefaultPublicRequest = !viewerId && !cursor && limit === DEFAULT_LIMIT;

        if (isDefaultPublicRequest) {
            const cached = await getCachedPublicFeed();
            if (cached) {
                return res.json(cached);
            }
        }

        const candidates = await prisma.post.findMany({
            where: {
                parentId: null,
                OR: [
                    { author: { isPrivate: false } },
                    ...(viewerId
                        ? [
                              { authorId: viewerId },
                              {
                                  author: {
                                      followers: {
                                          some: {
                                              followerId: viewerId,
                                              status: "ACCEPTED",
                                          },
                                      },
                                  },
                              },
                          ]
                        : []),
                ],
            },
            orderBy: [{ createdAt: "desc" }, { id: "desc" }],
            take: FEED_CANDIDATE_LIMIT,
            select: buildPostSelect(viewerId),
        });

        const followedAuthorIds = viewerId
            ? new Set(
                  (
                      await prisma.follow.findMany({
                          where: {
                              followerId: viewerId,
                              followingId: {
                                  in: [...new Set(candidates.map((post) => post.authorId))],
                              },
                              status: "ACCEPTED",
                          },
                          select: { followingId: true },
                      })
                  ).map((follow) => follow.followingId),
              )
            : new Set();
        const now = Date.now();
        const rankedPosts = candidates
            .map((post) => {
                const ageInHours = (now - post.createdAt.getTime()) / (1000 * 60 * 60);
                const followBoost = followedAuthorIds.has(post.authorId) ? 5 : 0;
                const score =
                    (post._count.likes * 1.5 + post._count.replies * 3 + followBoost + 1) /
                    Math.pow(ageInHours + 2, 1.6);

                return { post, score };
            })
            .sort(
                (left, right) =>
                    right.score - left.score ||
                    right.post.createdAt.getTime() - left.post.createdAt.getTime(),
            )
            .map(({ post }) => post);

        const cursorIndex = cursor
            ? rankedPosts.findIndex((post) => post.id === cursor)
            : -1;
        const startIndex = cursor ? (cursorIndex === -1 ? rankedPosts.length : cursorIndex + 1) : 0;
        const page = rankedPosts.slice(startIndex, startIndex + limit + 1);
        const hasMore = page.length > limit;
        const items = hasMore ? page.slice(0, limit) : page;
        const nextCursor = hasMore ? items[items.length - 1].id : null;

        const payload = {
            posts: items.map((post) => serializePost(post, viewer)),
            nextCursor,
        };

        if (isDefaultPublicRequest) {
            await setCachedPublicFeed(payload);
        }

        res.json(payload);
    } catch (error) {
        next(error);
    }
}

export async function getUserPosts(req, res, next) {
    try {
        const viewer = req.session?.user ?? null;
        const viewerId = viewer?.id ?? null;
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

        const allowed = await canViewerSeeUserPosts(targetUser, viewer);
        if (!allowed) {
            return res.status(403).json({
                error: "This account is private.",
                posts: [],
                nextCursor: null,
            });
        }

        const limit = parseLimit(req.query.limit);
        const cursor =
            typeof req.query.cursor === "string" && req.query.cursor.trim()
                ? req.query.cursor.trim()
                : null;

        const posts = await prisma.post.findMany({
            where: { authorId: targetUser.id, parentId: null },
            orderBy: [{ createdAt: "desc" }, { id: "desc" }],
            take: limit + 1,
            ...(cursor ? { cursor: { id: cursor }, skip: 1 } : {}),
            select: buildPostSelect(viewerId),
        });

        const hasMore = posts.length > limit;
        const items = hasMore ? posts.slice(0, limit) : posts;
        const nextCursor = hasMore ? items[items.length - 1].id : null;

        res.json({
            posts: items.map((post) => serializePost(post, viewer)),
            nextCursor,
        });
    } catch (error) {
        next(error);
    }
}

export async function getUserReplies(req, res, next) {
    try {
        const viewer = req.session?.user ?? null;
        const viewerId = viewer?.id ?? null;
        const isAdmin = viewer?.role === "ADMIN";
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

        const allowed = await canViewerSeeUserPosts(targetUser, viewer);
        if (!allowed) {
            return res.status(403).json({
                error: "This account is private.",
                posts: [],
                nextCursor: null,
            });
        }

        const limit = parseLimit(req.query.limit);
        const cursor =
            typeof req.query.cursor === "string" && req.query.cursor.trim()
                ? req.query.cursor.trim()
                : null;

        const replies = await prisma.post.findMany({
            where: {
                authorId: targetUser.id,
                parentId: { not: null },
                ...(isAdmin
                    ? {}
                    : {
                          parent: {
                              author: {
                                  OR: [
                                      { isPrivate: false },
                                      ...(viewerId
                                          ? [
                                                { id: viewerId },
                                                {
                                                    followers: {
                                                        some: {
                                                            followerId: viewerId,
                                                            status: "ACCEPTED",
                                                        },
                                                    },
                                                },
                                            ]
                                          : []),
                                  ],
                              },
                          },
                      }),
            },
            orderBy: [{ createdAt: "desc" }, { id: "desc" }],
            take: limit + 1,
            ...(cursor ? { cursor: { id: cursor }, skip: 1 } : {}),
            select: {
                ...buildPostSelect(viewerId),
                parent: { select: buildPostSelect(viewerId) },
            },
        });

        const hasMore = replies.length > limit;
        const items = hasMore ? replies.slice(0, limit) : replies;
        const nextCursor = hasMore ? items[items.length - 1].id : null;

        res.json({
            posts: items.map((reply) => ({
                ...serializePost(reply, viewer),
                replyTo: serializePost(reply.parent, viewer),
            })),
            nextCursor,
        });
    } catch (error) {
        next(error);
    }
}

export async function getPostDetail(req, res, next) {
    try {
        const viewer = req.session?.user ?? null;
        const viewerId = viewer?.id ?? null;
        const isAdmin = viewer?.role === "ADMIN";
        const postId = String(req.params.id || "").trim();

        const post = await prisma.post.findUnique({
            where: { id: postId },
            select: buildPostSelect(viewerId),
        });

        if (!post) {
            return res.status(404).json({ error: "Post not found." });
        }

        const allowed = await canViewerSeeUserPosts(post.author, viewer);
        if (!allowed) {
            return res.status(403).json({ error: "This account is private." });
        }

        const replies = await prisma.post.findMany({
            where: {
                parentId: post.id,
                ...(isAdmin
                    ? {}
                    : {
                          OR: [
                              { author: { isPrivate: false } },
                              ...(viewerId
                                  ? [
                                        { authorId: viewerId },
                                        {
                                            author: {
                                                followers: {
                                                    some: {
                                                        followerId: viewerId,
                                                        status: "ACCEPTED",
                                                    },
                                                },
                                            },
                                        },
                                    ]
                                  : []),
                          ],
                      }),
            },
            orderBy: [{ createdAt: "asc" }, { id: "asc" }],
            select: buildPostSelect(viewerId),
        });

        res.json({
            post: serializePost(post, viewer),
            replies: replies.map((reply) => serializePost(reply, viewer)),
        });
    } catch (error) {
        next(error);
    }
}

export async function createPost(req, res, next) {
    try {
        if (!req.is("application/json")) {
            return res.status(415).json({
                error: "Only text-only JSON posts are supported. Media uploads are not allowed.",
            });
        }

        const parsed = createPostSchema.safeParse(req.body ?? {});
        if (!parsed.success) {
            return res.status(400).json({ error: formatZodError(parsed.error) });
        }

        const post = await prisma.post.create({
            data: {
                content: parsed.data.content,
                authorId: req.session.user.id,
            },
            select: buildPostSelect(req.session.user.id),
        });

        await invalidatePublicFeedCache();

        res.status(201).json({
            post: serializePost(post, req.session.user),
            message: "Post published.",
        });
    } catch (error) {
        next(error);
    }
}

export async function createReply(req, res, next) {
    try {
        if (!req.is("application/json")) {
            return res.status(415).json({
                error: "Only text-only JSON replies are supported. Media uploads are not allowed.",
            });
        }

        const parentId = String(req.params.id || "").trim();
        const parent = await prisma.post.findUnique({
            where: { id: parentId },
            select: {
                id: true,
                author: { select: { id: true, isPrivate: true } },
            },
        });

        if (!parent) {
            return res.status(404).json({ error: "Post not found." });
        }

        const allowed = await canViewerSeeUserPosts(parent.author, req.session.user);
        if (!allowed) {
            return res.status(403).json({ error: "You cannot reply to this private post." });
        }

        const parsed = createPostSchema.safeParse(req.body ?? {});
        if (!parsed.success) {
            return res.status(400).json({ error: formatZodError(parsed.error) });
        }

        const reply = await prisma.post.create({
            data: {
                content: parsed.data.content,
                authorId: req.session.user.id,
                parentId: parent.id,
            },
            select: buildPostSelect(req.session.user.id),
        });

        await Promise.all([
            invalidatePublicFeedCache(),
            createNotification({
                recipientId: parent.author.id,
                actorId: req.session.user.id,
                type: "REPLY",
                postId: parent.id,
            }),
        ]);

        res.status(201).json({
            reply: serializePost(reply, req.session.user),
            message: "Reply published.",
        });
    } catch (error) {
        next(error);
    }
}

export async function updatePost(req, res, next) {
    try {
        if (!req.is("application/json")) {
            return res.status(415).json({
                error: "Only text-only JSON posts are supported. Media uploads are not allowed.",
            });
        }

        const postId = String(req.params.id || "").trim();
        if (!postId) {
            return res.status(400).json({ error: "Post ID is required." });
        }

        const existing = await prisma.post.findUnique({
            where: { id: postId },
            select: { id: true, authorId: true },
        });

        if (!existing) {
            return res.status(404).json({ error: "Post not found." });
        }

        if (existing.authorId !== req.session.user.id) {
            return res.status(403).json({ error: "You can only edit your own posts." });
        }

        const parsed = createPostSchema.safeParse(req.body ?? {});
        if (!parsed.success) {
            return res.status(400).json({ error: formatZodError(parsed.error) });
        }

        const post = await prisma.post.update({
            where: { id: postId },
            data: { content: parsed.data.content },
            select: buildPostSelect(req.session.user.id),
        });

        await invalidatePublicFeedCache();

        res.json({
            post: serializePost(post, req.session.user),
            message: "Post updated.",
        });
    } catch (error) {
        next(error);
    }
}

export async function likePost(req, res, next) {
    try {
        const postId = String(req.params.id || "").trim();
        const userId = req.session.user.id;

        const post = await prisma.post.findUnique({
            where: { id: postId },
            select: {
                id: true,
                author: { select: { id: true, isPrivate: true } },
            },
        });

        if (!post) {
            return res.status(404).json({ error: "Post not found." });
        }

        const allowed = await canViewerSeeUserPosts(post.author, req.session.user);
        if (!allowed) {
            return res.status(403).json({ error: "This account is private." });
        }

        const existingLike = await prisma.like.findUnique({
            where: { userId_postId: { userId, postId } },
            select: { id: true },
        });

        if (!existingLike) {
            await prisma.like.create({ data: { userId, postId } });
            await createNotification({
                recipientId: post.author.id,
                actorId: userId,
                type: "LIKE",
                postId,
            });
            await invalidatePublicFeedCache();
        }

        const likeCount = await prisma.like.count({ where: { postId } });
        res.json({ liked: true, likeCount });
    } catch (error) {
        next(error);
    }
}

export async function unlikePost(req, res, next) {
    try {
        const postId = String(req.params.id || "").trim();
        const userId = req.session.user.id;

        const deleted = await prisma.like.deleteMany({
            where: { userId, postId },
        });

        if (deleted.count > 0) {
            await invalidatePublicFeedCache();
        }

        const likeCount = await prisma.like.count({ where: { postId } });
        res.json({ liked: false, likeCount });
    } catch (error) {
        next(error);
    }
}

export async function deletePost(req, res, next) {
    try {
        const postId = String(req.params.id || "").trim();
        if (!postId) {
            return res.status(400).json({ error: "Post ID is required." });
        }

        const existing = await prisma.post.findUnique({
            where: { id: postId },
            select: { id: true, authorId: true },
        });

        if (!existing) {
            return res.status(404).json({ error: "Post not found." });
        }

        if (
            existing.authorId !== req.session.user.id &&
            req.session.user.role !== "ADMIN"
        ) {
            return res.status(403).json({ error: "You can only delete your own posts." });
        }

        await prisma.post.delete({ where: { id: postId } });
        await invalidatePublicFeedCache();

        res.json({ message: "Post deleted.", id: postId });
    } catch (error) {
        next(error);
    }
}
