import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowLeftIcon } from "@radix-ui/react-icons";
import PostCard from "../components/PostCard";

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

        fetch(`/api/posts/${encodeURIComponent(id)}`, {
            credentials: "same-origin",
        })
            .then(async (res) => {
                const json = await res.json().catch(() => ({}));
                if (!res.ok) {
                    throw new Error(json.error || "Failed to load post.");
                }
                return json;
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
        const data = await apiRequest(
            `/api/posts/${encodeURIComponent(targetPost.id)}/like`,
            { method },
        );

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
                prev
                    ? { ...prev, replyCount: Math.max(0, (prev.replyCount || 1) - 1) }
                    : prev,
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
            const data = await apiRequest(
                `/api/posts/${encodeURIComponent(id)}/replies`,
                {
                    method: "POST",
                    body: JSON.stringify({ content: replyContent.trim() }),
                },
            );
            setReplies((prev) => [...prev, data.reply]);
            setPost((prev) =>
                prev
                    ? { ...prev, replyCount: (prev.replyCount || 0) + 1 }
                    : prev,
            );
            setReplyContent("");
        } catch (err) {
            setReplyError(err.message);
        } finally {
            setSubmitting(false);
        }
    }

    if (loading) {
        return (
            <main className="page-container">
                <div className="settings-card">Loading post...</div>
            </main>
        );
    }

    if (error || !post) {
        return (
            <main className="page-container">
                <Link to="/home" className="back-link">
                    <ArrowLeftIcon /> Back to feed
                </Link>
                <div className="settings-card" style={{ marginTop: 16 }}>
                    <h2>Unable to view post</h2>
                    <p style={{ color: "var(--muted)", fontSize: 13 }}>
                        {error || "Post not found."}
                    </p>
                </div>
            </main>
        );
    }

    return (
        <main className="page-container">
            <Link to="/home" className="back-link">
                <ArrowLeftIcon /> Back to feed
            </Link>

            <div style={{ marginTop: 16 }}>
                <PostCard
                    post={post}
                    onDelete={handleDeletePost}
                    onToggleLike={currentUser ? handleToggleLike : undefined}
                />
            </div>

            {currentUser && (
                <section
                    className="settings-card composer-card"
                    style={{ marginTop: 16 }}
                >
                    <form onSubmit={handleCreateReply}>
                        <div className="composer-top">
                            <div className="avatar">
                                {currentUser.displayName
                                    .slice(0, 1)
                                    .toUpperCase()}
                            </div>
                            <textarea
                                className="textarea-field composer-input"
                                value={replyContent}
                                onChange={(e) => setReplyContent(e.target.value)}
                                placeholder={`Reply to @${post.author.username} (Text only)`}
                                maxLength={MAX_LENGTH}
                                rows={2}
                            />
                        </div>

                        {replyError && (
                            <div
                                className="notice notice-error"
                                style={{ marginTop: 12 }}
                            >
                                {replyError}
                            </div>
                        )}

                        <div className="composer-footer">
                            <span className="composer-hint">
                                Text-only reply ·{" "}
                                <strong className="char-count">
                                    {replyContent.length}/{MAX_LENGTH}
                                </strong>
                            </span>
                            <motion.button
                                type="submit"
                                className="btn-primary"
                                disabled={
                                    submitting ||
                                    replyContent.trim().length === 0 ||
                                    replyContent.length > MAX_LENGTH
                                }
                                whileHover={{ y: -1 }}
                                whileTap={{ scale: 0.97 }}
                            >
                                {submitting ? "Replying..." : "Reply"}
                            </motion.button>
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
                    <AnimatePresence initial={false}>
                        {replies.map((reply) => (
                            <PostCard
                                key={reply.id}
                                post={reply}
                                onDelete={handleDeletePost}
                                onToggleLike={
                                    currentUser ? handleToggleLike : undefined
                                }
                            />
                        ))}
                    </AnimatePresence>
                )}
            </section>
        </main>
    );
}
