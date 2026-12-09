export function buildPostSelect(viewerId) {
    return {
        id: true,
        content: true,
        authorId: true,
        parentId: true,
        createdAt: true,
        updatedAt: true,
        author: {
            select: {
                id: true,
                username: true,
                displayName: true,
                isPrivate: true,
                role: true,
            },
        },
        _count: {
            select: {
                likes: true,
                replies: true,
            },
        },
        ...(viewerId
            ? {
                  likes: {
                      where: { userId: viewerId },
                      select: { id: true },
                  },
              }
            : {}),
    };
}

export function serializePost(post, viewer = null) {
    const viewerId = typeof viewer === "string" ? viewer : viewer?.id ?? null;
    const isAdmin = typeof viewer === "object" && viewer !== null && viewer.role === "ADMIN";
    const isOwner = Boolean(viewerId && post.authorId === viewerId);

    return {
        id: post.id,
        content: post.content,
        authorId: post.authorId,
        parentId: post.parentId,
        createdAt: post.createdAt,
        updatedAt: post.updatedAt,
        author: post.author,
        isOwner,
        canEdit: isOwner,
        canDelete: Boolean(viewerId && (isOwner || isAdmin)),
        likeCount: post._count?.likes ?? 0,
        replyCount: post._count?.replies ?? 0,
        isLiked: Boolean(post.likes && post.likes.length > 0),
    };
}
