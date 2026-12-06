import { prisma } from "../config/prisma.js";
import { buildPostSelect, serializePost } from "../utils/postHelpers.js";

export async function searchAll(req, res, next) {
    try {
        const q = String(req.query.q || "").trim();
        const type = String(req.query.type || "all").toLowerCase();
        const viewerId = req.session.user?.id ?? null;

        if (!q) {
            return res.json({ users: [], posts: [] });
        }

        const cleanUserQuery = q.startsWith("@") ? q.slice(1) : q;

        const searchUsers =
            type === "all" || type === "users"
                ? prisma.user.findMany({
                      where: {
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
                      },
                  })
                : Promise.resolve([]);

        const searchPosts =
            type === "all" || type === "posts"
                ? prisma.post.findMany({
                      where: {
                          parentId: null,
                          content: { contains: q, mode: "insensitive" },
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
                      take: 20,
                      select: buildPostSelect(viewerId),
                  })
                : Promise.resolve([]);

        const [users, rawPosts] = await Promise.all([searchUsers, searchPosts]);

        const posts = rawPosts.map((post) => serializePost(post, viewerId));

        res.json({ users, posts });
    } catch (error) {
        next(error);
    }
}
