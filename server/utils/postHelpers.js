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

export function serializePost(post, viewerId) {
    return {
        id: post.id,
        content: post.content,
        authorId: post.authorId,
        parentId: post.parentId,
        createdAt: post.createdAt,
        updatedAt: post.updatedAt,
        author: post.author,
        isOwner: Boolean(viewerId && post.authorId === viewerId),
        likeCount: post._count?.likes ?? 0,
        replyCount: post._count?.replies ?? 0,
        isLiked: Boolean(post.likes && post.likes.length > 0),
    };
}
