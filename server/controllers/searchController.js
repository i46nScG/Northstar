import { prisma } from "../config/prisma.js";
import { buildPostSelect, serializePost } from "../utils/postHelpers.js";

export async function searchAll(req, res, next) {
    try {
        const q = String(req.query.q || "").trim();
        const type = String(req.query.type || "all").toLowerCase();
        const viewer = req.session?.user ?? null;
        const viewerId = viewer?.id ?? null;
        const isAdmin = viewer?.role === "ADMIN";

        if (!q) {
            return res.json({ users: [], posts: [] });
        }

        const cleanUserQuery = q.startsWith("@") ? q.slice(1) : q;

        const searchUsers =
            type === "all" || type === "users"
                ? prisma.user.findMany({
                      where: {
                          ...(isAdmin ? {} : { isSuspended: false }),
                          OR: [
                              {
                                  username: {
                                      contains: cleanUserQuery,
                                      mode: "insensitive",
                                  },
                              },
                              {
                                  displayName: {
                                      contains: q,
                                      mode: "insensitive",
                                  },
                              },
                          ],
                      },
                      take: 20,
                      orderBy: { username: "asc" },
                      select: {
                          id: true,
                          username: true,
                          displayName: true,
                          bio: true,
                          isPrivate: true,
                          role: true,
                          isSuspended: true,
                      },
                  })
                : Promise.resolve([]);

        const searchPosts =
            type === "all" || type === "posts"
                ? prisma.post.findMany({
                      where: {
                          parentId: null,
                          content: { contains: q, mode: "insensitive" },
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
                      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
                      take: 20,
                      select: buildPostSelect(viewerId),
                  })
                : Promise.resolve([]);

        const [users, rawPosts] = await Promise.all([searchUsers, searchPosts]);

        const posts = rawPosts.map((post) => serializePost(post, viewer));

        res.json({ users, posts });
    } catch (error) {
        next(error);
    }
}
