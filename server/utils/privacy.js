import { prisma } from "../config/prisma.js";

export async function canViewerSeeUserPosts(targetUser, viewer) {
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

export async function canViewFollowLists(targetUser, viewer) {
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
