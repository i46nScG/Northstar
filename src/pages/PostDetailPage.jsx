import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { ArrowLeftIcon } from "@radix-ui/react-icons";
import PostCard from "../components/PostCard";
import { PostDetailSkeleton } from "../components/Skeletons";
import { apiRequest as fetchApi } from "../utils/api";
import { Button } from "../components/ui/button";
import { Textarea } from "../components/ui/textarea";
import { pageContainerClassName } from "../lib/layout";

const MAX_LENGTH = 500;

export default function PostDetailPage({ currentUser, apiRequest }) {
    const { id } = useParams();
    const navigate = useNavigate();

    const [post, setPost] = useState(null);
    const [replies, setReplies] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    const [replyContent, setReplyContent] = useState("");
    const [submitting, setSubmitting] = useState(false);
    const [replyError, setReplyError] = useState("");

    useEffect(() => {
        let active = true;
        setLoading(true);
        setError("");

        fetchApi(`/api/posts/${encodeURIComponent(id)}`, {
            fallbackError: "Failed to load post.",
        })
            .then((data) => {
                if (!active) return;
                setPost(data.post);
                setReplies(data.replies || []);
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
    }, [id]);

    async function handleToggleLike(targetPost) {
        if (!currentUser) return;
        const method = targetPost.isLiked ? "DELETE" : "POST";
        const data = await apiRequest(`/api/posts/${encodeURIComponent(targetPost.id)}/like`, {
            method,
        });

        if (targetPost.id === post?.id) {
            setPost((prev) => ({
                ...prev,
                isLiked: data.liked,
                likeCount: data.likeCount,
            }));
        } else {
            setReplies((prev) =>
                prev.map((item) =>
                    item.id === targetPost.id
                        ? {
                              ...item,
                              isLiked: data.liked,
                              likeCount: data.likeCount,
                          }
                        : item,
                ),
            );
        }
    }

    async function handleDeletePost(postId) {
        await apiRequest(`/api/posts/${encodeURIComponent(postId)}`, {
            method: "DELETE",
        });

        if (postId === post?.id) {
            navigate("/home", { replace: true });
        } else {
            setReplies((prev) => prev.filter((item) => item.id !== postId));
            setPost((prev) =>
                prev ? { ...prev, replyCount: Math.max(0, (prev.replyCount || 1) - 1) } : prev,
            );
        }
    }

    async function handleEditPost(postId, content) {
        const data = await apiRequest(`/api/posts/${encodeURIComponent(postId)}`, {
            method: "PATCH",
            body: JSON.stringify({ content }),
        });

        if (postId === post?.id) {
            setPost((prev) => (prev ? { ...prev, ...data.post } : prev));
        } else {
            setReplies((prev) =>
                prev.map((item) => (item.id === postId ? { ...item, ...data.post } : item)),
            );
        }
    }

    async function handleCreateReply(event) {
        event.preventDefault();
        if (!replyContent.trim() || replyContent.length > MAX_LENGTH || submitting) {
            return;
        }
        setSubmitting(true);
        setReplyError("");
        try {
            const data = await apiRequest(`/api/posts/${encodeURIComponent(id)}/replies`, {
                method: "POST",
                body: JSON.stringify({ content: replyContent.trim() }),
            });
            setReplies((prev) => [...prev, data.reply]);
            setPost((prev) => (prev ? { ...prev, replyCount: (prev.replyCount || 0) + 1 } : prev));
            setReplyContent("");
        } catch (err) {
            setReplyError(err.message);
        } finally {
            setSubmitting(false);
        }
    }

    if (loading) {
        return (
            <main className={pageContainerClassName}>
                <PostDetailSkeleton />
            </main>
        );
    }

    if (error || !post) {
        return (
            <main className={pageContainerClassName}>
                <Link
                    to="/home"
                    className="inline-flex items-center gap-2 text-[13px] font-semibold text-muted-foreground no-underline hover:text-foreground"
                >
                    <ArrowLeftIcon /> Back to feed
                </Link>
                <div className="settings-card mt-4">
                    <h2>Unable to view post</h2>
                    <p className="text-[13px] text-muted-foreground">
                        {error || "Post not found."}
                    </p>
                </div>
            </main>
        );
    }

    return (
        <main className={pageContainerClassName}>
            <Link
                to="/home"
                className="inline-flex items-center gap-2 text-[13px] font-semibold text-muted-foreground no-underline hover:text-foreground"
            >
                <ArrowLeftIcon /> Back to feed
            </Link>

            <div className="mt-4">
                <PostCard
                    post={post}
                    onDelete={handleDeletePost}
                    onEdit={handleEditPost}
                    onToggleLike={currentUser ? handleToggleLike : undefined}
                />
            </div>

            {currentUser && (
                <section className="mt-4 rounded-[14px] border border-border bg-card p-[18px_20px_14px]">
                    <form onSubmit={handleCreateReply}>
                        <div className="flex items-start gap-[14px] max-[701px]:gap-[10px]">
                            <div className="avatar">
                                {currentUser.displayName.slice(0, 1).toUpperCase()}
                            </div>
                            <Textarea
                                className="min-h-[110px] min-w-0 flex-1 resize-y"
                                value={replyContent}
                                onChange={(e) => setReplyContent(e.target.value)}
                                placeholder={`Reply to @${post.author.username}`}
                                maxLength={MAX_LENGTH}
                                rows={2}
                            />
                        </div>

                        {replyError && (
                            <div className="notice notice-error !mt-3">
                                {replyError}
                            </div>
                        )}

                        <div className="mt-4 flex items-center justify-between gap-4 max-[421px]:items-start max-[421px]:gap-[10px]">
                            <span className="text-[11px] text-muted-foreground">
                                Text-only reply ·{" "}
                                <strong className="font-semibold text-muted-foreground">
                                    {replyContent.length}/{MAX_LENGTH}
                                </strong>
                            </span>
                            <Button
                                type="submit"
                                disabled={
                                    submitting ||
                                    replyContent.trim().length === 0 ||
                                    replyContent.length > MAX_LENGTH
                                }
                            >
                                {submitting ? "Replying..." : "Reply"}
                            </Button>
                        </div>
                    </form>
                </section>
            )}

            <section className="feed-list">
                {replies.length === 0 ? (
                    <div className="private-lock-card">
                        <h3>No replies yet</h3>
                        <p>Start the conversation with a text reply.</p>
                    </div>
                ) : (
                    replies.map((reply) => (
                        <PostCard
                            key={reply.id}
                            post={reply}
                            onDelete={handleDeletePost}
                            onEdit={handleEditPost}
                            onToggleLike={currentUser ? handleToggleLike : undefined}
                        />
                    ))
                )}
            </section>
        </main>
    );
}
