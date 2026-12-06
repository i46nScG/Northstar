import { useState } from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import {
    ChatBubbleIcon,
    HeartFilledIcon,
    HeartIcon,
    TrashIcon,
} from "@radix-ui/react-icons";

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
        <motion.article
            className="post-card"
            layout
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8, scale: 0.98 }}
            transition={{ duration: 0.2, ease: "easeOut" }}
        >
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
                        <Link
                            to={`/user/${post.author.username}`}
                            className="post-display-name"
                        >
                            {post.author.displayName}
                        </Link>
                        <Link
                            to={`/user/${post.author.username}`}
                            className="post-username"
                        >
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

                <p className="post-content">{post.content}</p>

                <div className="post-actions">
                    <motion.button
                        type="button"
                        className={`action-btn ${post.isLiked ? "liked" : ""}`}
                        onClick={handleLike}
                        disabled={!onToggleLike || liking}
                        aria-label={post.isLiked ? "Unlike post" : "Like post"}
                        whileTap={{ scale: 0.88 }}
                        transition={{ type: "spring", stiffness: 500, damping: 20 }}
                    >
                        <motion.span
                            key={post.isLiked ? "liked" : "unliked"}
                            initial={{ scale: 0.65 }}
                            animate={{ scale: 1 }}
                            transition={{
                                type: "spring",
                                stiffness: 420,
                                damping: 14,
                            }}
                        >
                            {post.isLiked ? <HeartFilledIcon /> : <HeartIcon />}
                        </motion.span>
                        <motion.span
                            key={post.likeCount ?? 0}
                            initial={{ y: 4, opacity: 0.5 }}
                            animate={{ y: 0, opacity: 1 }}
                            transition={{ duration: 0.16 }}
                        >
                            {post.likeCount ?? 0}
                        </motion.span>
                    </motion.button>

                    <Link
                        to={`/post/${post.id}`}
                        className="action-btn"
                        aria-label="View replies"
                    >
                        <ChatBubbleIcon />
                        <span>{post.replyCount ?? 0}</span>
                    </Link>
                </div>
            </div>
        </motion.article>
    );
}
