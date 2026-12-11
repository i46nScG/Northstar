import { useCallback, useEffect, useRef, useState } from "react";
import PostComposer from "../components/PostComposer";
import PostCard from "../components/PostCard";
import { PostSkeleton } from "../components/Skeletons";
import { apiRequest as fetchApi } from "../utils/api";
import { Button } from "../components/ui/button";
import {
    pageContainerClassName,
    pageHeaderClassName,
    pageTitleClassName,
} from "../lib/layout";

export default function FeedPage({ user, apiRequest, createdPost, onCreatePost }) {
    const [posts, setPosts] = useState([]);
    const [nextCursor, setNextCursor] = useState(null);
    const [loading, setLoading] = useState(true);
    const [loadingMore, setLoadingMore] = useState(false);
    const [error, setError] = useState("");
    const pinnedPostsRef = useRef(new Map());

    const loadFeed = useCallback(async (cursor = null) => {
        const query = cursor ? `?cursor=${encodeURIComponent(cursor)}&limit=20` : "?limit=20";
        return fetchApi(`/api/posts${query}`, {
            fallbackError: "Failed to load feed.",
        });
    }, []);

    useEffect(() => {
        let active = true;
        setLoading(true);
        setError("");

        loadFeed()
            .then((data) => {
                if (!active) return;
                setPosts((currentPosts) => {
                    const fetchedIds = new Set(data.posts.map((post) => post.id));
                    const pinnedPosts = [...pinnedPostsRef.current.values()];
                    const pinnedIds = new Set(pinnedPosts.map((post) => post.id));
                    const newlyCreated = currentPosts.filter(
                        (post) => !fetchedIds.has(post.id) && !pinnedIds.has(post.id),
                    );
                    return [
                        ...pinnedPosts,
                        ...newlyCreated,
                        ...data.posts.filter((post) => !pinnedIds.has(post.id)),
                    ];
                });
                setNextCursor(data.nextCursor);
            })
            .catch((err) => {
                if (active) setError(err.message);
            })
            .finally(() => {
                if (active) setLoading(false);
            });

        return () => {
            active = false;
        };
    }, [loadFeed]);

    useEffect(() => {
        if (!createdPost) return;
        pinnedPostsRef.current.set(createdPost.id, createdPost);
        setLoading(false);
        setPosts((prev) => [
            createdPost,
            ...prev.filter((post) => post.id !== createdPost.id),
        ]);
    }, [createdPost]);

    async function handleDeletePost(postId) {
        await apiRequest(`/api/posts/${encodeURIComponent(postId)}`, {
            method: "DELETE",
        });
        setPosts((prev) => prev.filter((item) => item.id !== postId));
    }

    async function handleEditPost(postId, content) {
        const data = await apiRequest(`/api/posts/${encodeURIComponent(postId)}`, {
            method: "PATCH",
            body: JSON.stringify({ content }),
        });
        setPosts((prev) =>
            prev.map((item) => (item.id === postId ? { ...item, ...data.post } : item)),
        );
    }

    async function handleToggleLike(post) {
        const method = post.isLiked ? "DELETE" : "POST";
        const data = await apiRequest(`/api/posts/${encodeURIComponent(post.id)}/like`, { method });
        setPosts((prev) =>
            prev.map((item) =>
                item.id === post.id
                    ? { ...item, isLiked: data.liked, likeCount: data.likeCount }
                    : item,
            ),
        );
    }

    async function handleLoadMore() {
        if (!nextCursor || loadingMore) return;
        setLoadingMore(true);
        try {
            const data = await loadFeed(nextCursor);
            setPosts((prev) => {
                const existingIds = new Set(prev.map((post) => post.id));
                return [...prev, ...data.posts.filter((post) => !existingIds.has(post.id))];
            });
            setNextCursor(data.nextCursor);
        } catch (err) {
            setError(err.message);
        } finally {
            setLoadingMore(false);
        }
    }

    return (
        <main className={pageContainerClassName}>
            <div className={pageHeaderClassName}>
                <div>
                    <span className="eyebrow">HOME TIMELINE</span>
                    <h1 className={pageTitleClassName}>Feed</h1>
                </div>
            </div>

            <PostComposer user={user} onCreatePost={onCreatePost} />

            {error && (
                <div className="notice notice-error" style={{ marginTop: 16 }}>
                    {error}
                </div>
            )}

            <section className="feed-list">
                {loading ? (
                    <div className="feed-list skeleton-post-list" role="status" aria-label="Loading posts">
                        <PostSkeleton />
                    </div>
                ) : posts.length === 0 ? (
                    <div className="private-lock-card">
                        <h3>No posts yet</h3>
                        <p>Be the first to share a text post.</p>
                    </div>
                ) : (
                    <>
                        {posts.map((post) => (
                            <PostCard
                                key={post.id}
                                post={post}
                                onDelete={handleDeletePost}
                                onEdit={handleEditPost}
                                onToggleLike={handleToggleLike}
                            />
                        ))}
                        {nextCursor && (
                            loadingMore ? (
                                <div
                                    className="feed-list skeleton-post-list"
                                    role="status"
                                    aria-label="Loading more posts"
                                >
                                    <PostSkeleton count={2} />
                                </div>
                            ) : (
                                <Button
                                    type="button"
                                    variant="secondary"
                                    className="mt-[6px] self-center"
                                    onClick={handleLoadMore}
                                >
                                    Load more posts
                                </Button>
                            )
                        )}
                    </>
                )}
            </section>
        </main>
    );
}
