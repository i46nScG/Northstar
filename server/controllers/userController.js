import { prisma } from "../config/prisma.js";

export async function getUserProfile(req, res, next) {
    try {
        const username = String(req.params.username || "")
            .trim()
            .toLowerCase();
        if (!username) {
            return res.status(400).json({ error: "Username is required." });
        }

        const user = await prisma.user.findUnique({
            where: { username },
            select: {
                id: true,
                username: true,
                displayName: true,
                bio: true,
                isPrivate: true,
                role: true,
                isSuspended: true,
                createdAt: true,
            },
        });

        if (!user) {
            return res.status(404).json({ error: "User not found." });
        }

        const viewer = req.session?.user ?? null;
        const viewerId = viewer?.id ?? null;
        const isOwner = viewerId === user.id;
        const isAdmin = viewer?.role === "ADMIN";

        const [followersCount, followingCount, followRecord] = await Promise.all([
            prisma.follow.count({
                where: { followingId: user.id, status: "ACCEPTED" },
            }),
            prisma.follow.count({
                where: { followerId: user.id, status: "ACCEPTED" },
            }),
            viewerId && !isOwner
                ? prisma.follow.findUnique({
                      where: {
                          followerId_followingId: {
                              followerId: viewerId,
                              followingId: user.id,
                          },
                      },
                      select: { status: true },
                  })
                : null,
        ]);

        const followStatus = followRecord?.status ?? null;
        const canViewPosts =
            !user.isPrivate || isOwner || isAdmin || followStatus === "ACCEPTED";

        res.json({
            profile: {
                ...user,
                followersCount,
                followingCount,
            },
            isOwner,
            isAdminViewer: isAdmin,
            followStatus,
            canViewPosts,
        });
    } catch (error) {
        next(error);
    }
}
