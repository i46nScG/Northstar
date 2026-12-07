import { useState } from "react";
import { Link } from "react-router-dom";
import { ChatBubbleIcon, HeartFilledIcon, HeartIcon, TrashIcon } from "@radix-ui/react-icons";

function formatDate(dateString) {
    const date = new Date(dateString);
    return date.toLocaleString(undefined, {
        month: "short",
        day: "numeric",
        hour: "2-digit",
        minute: "2-digit",
    });
}

export default function PostCard({ post, onDelete, onToggleLike }) {
    const [deleting, setDeleting] = useState(false);
    const [liking, setLiking] = useState(false);

    async function handleDelete() {
        if (!onDelete || deleting) return;
        setDeleting(true);
        try {
            await onDelete(post.id);
        } finally {
            setDeleting(false);
        }
    }

    async function handleLike() {
        if (!onToggleLike || liking) return;
        setLiking(true);
        try {
            await onToggleLike(post);
        } finally {
            setLiking(false);
        }
    }

    return (
        <article className="post-card">
            <Link
                to={`/user/${post.author.username}`}
                className="avatar post-avatar"
                style={{ textDecoration: "none" }}
            >
                {post.author.displayName.slice(0, 1).toUpperCase()}
            </Link>

            <div className="post-body">
                <div className="post-header">
                    <div className="post-author">
                        <Link to={`/user/${post.author.username}`} className="post-display-name">
                            {post.author.displayName}
                        </Link>
                        <Link to={`/user/${post.author.username}`} className="post-username">
                            @{post.author.username}
                        </Link>
                        <span className="post-dot">·</span>
                        <time className="post-time" dateTime={post.createdAt}>
                            {formatDate(post.createdAt)}
                        </time>
                    </div>

                    {post.isOwner && onDelete && (
                        <button
                            type="button"
                            className="btn-icon-danger"
                            onClick={handleDelete}
                            disabled={deleting}
                            aria-label="Delete post"
                            title="Delete post"
                        >
                            <TrashIcon />
                        </button>
                    )}
                </div>

                {post.replyTo && (
                    <div className="reply-context">
                        <span>Replying to</span>
                        <Link to={`/post/${post.replyTo.id}`}>
                            @{post.replyTo.author.username}
                        </Link>
                        <Link
                            to={`/post/${post.replyTo.id}`}
                            className="reply-context-content"
                        >
                            {post.replyTo.content}
                        </Link>
                    </div>
                )}

                <p className="post-content">{post.content}</p>

                <div className="post-actions">
                    <button
                        type="button"
                        className={`action-btn ${post.isLiked ? "liked" : ""}`}
                        onClick={handleLike}
                        disabled={!onToggleLike || liking}
                        aria-label={post.isLiked ? "Unlike post" : "Like post"}
                    >
                        {post.isLiked ? <HeartFilledIcon /> : <HeartIcon />}
                        <span>{post.likeCount ?? 0}</span>
                    </button>

                    <Link to={`/post/${post.id}`} className="action-btn" aria-label="View replies">
                        <ChatBubbleIcon />
                        <span>{post.replyCount ?? 0}</span>
                    </Link>
                </div>
            </div>
        </article>
    );
}
