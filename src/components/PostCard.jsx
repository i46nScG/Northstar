import { useEffect, useId, useRef, useState } from "react";
import { Link } from "react-router-dom";
import {
    ChatBubbleIcon,
    DotsVerticalIcon,
    HeartFilledIcon,
    HeartIcon,
} from "@radix-ui/react-icons";
import { PostComposerModal } from "./PostComposer";

function formatDate(dateString) {
    const date = new Date(dateString);
    return date.toLocaleString(undefined, {
        month: "short",
        day: "numeric",
        hour: "2-digit",
        minute: "2-digit",
    });
}

export default function PostCard({ post, onDelete, onEdit, onToggleLike }) {
    const [menuOpen, setMenuOpen] = useState(false);
    const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);
    const [editing, setEditing] = useState(false);
    const [deleting, setDeleting] = useState(false);
    const [deleteError, setDeleteError] = useState("");
    const [liking, setLiking] = useState(false);
    const actionMenuRef = useRef(null);
    const actionTriggerRef = useRef(null);
    const menuId = useId();
    const deleteTitleId = useId();
    const postType = post.parentId ? "reply" : "post";
    const canEdit = Boolean((post.canEdit ?? post.isOwner) && onEdit);
    const canDelete = Boolean((post.canDelete ?? post.isOwner) && onDelete);
    const authorIsAdmin = post.author?.role === "ADMIN";

    useEffect(() => {
        if (!menuOpen) return undefined;

        function handlePointerDown(event) {
            if (!actionMenuRef.current?.contains(event.target)) {
                setMenuOpen(false);
            }
        }

        function handleKeyDown(event) {
            if (event.key === "Escape") {
                setMenuOpen(false);
                actionTriggerRef.current?.focus();
            }
        }

        document.addEventListener("pointerdown", handlePointerDown);
        document.addEventListener("keydown", handleKeyDown);
        return () => {
            document.removeEventListener("pointerdown", handlePointerDown);
            document.removeEventListener("keydown", handleKeyDown);
        };
    }, [menuOpen]);

    useEffect(() => {
        if (!deleteConfirmOpen) return undefined;

        const previousOverflow = document.body.style.overflow;
        document.body.style.overflow = "hidden";

        function handleKeyDown(event) {
            if (event.key === "Escape" && !deleting) {
                closeDeleteConfirmation();
            }
        }

        document.addEventListener("keydown", handleKeyDown);
        return () => {
            document.body.style.overflow = previousOverflow;
            document.removeEventListener("keydown", handleKeyDown);
        };
    }, [deleteConfirmOpen, deleting]);

    async function handleDelete() {
        if (!onDelete || deleting) return;
        setDeleting(true);
        setDeleteError("");
        try {
            await onDelete(post.id);
            setDeleteConfirmOpen(false);
        } catch (error) {
            setDeleteError(error.message || `Unable to delete this ${postType}.`);
        } finally {
            setDeleting(false);
        }
    }

    function closeDeleteConfirmation() {
        setDeleteConfirmOpen(false);
        setDeleteError("");
        actionTriggerRef.current?.focus();
    }

    function closeEditor() {
        setEditing(false);
        actionTriggerRef.current?.focus();
    }

    async function handleEdit(content) {
        await onEdit(post.id, content);
        setEditing(false);
        actionTriggerRef.current?.focus();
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
                className={`avatar post-avatar ${authorIsAdmin ? "avatar-admin" : ""}`}
                style={{ textDecoration: "none" }}
            >
                {post.author.displayName.slice(0, 1).toUpperCase()}
            </Link>

            <div className="post-body">
                <div className="post-header">
                    <div className="post-author">
                        <Link
                            to={`/user/${post.author.username}`}
                            className={`post-display-name ${authorIsAdmin ? "admin-display-name" : ""}`}
                        >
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

                    {(canEdit || canDelete) && (
                        <div className="post-action-menu-wrap" ref={actionMenuRef}>
                            <button
                                ref={actionTriggerRef}
                                type="button"
                                className="post-action-trigger"
                                aria-label={`More options for ${postType}`}
                                aria-expanded={menuOpen}
                                aria-controls={menuOpen ? menuId : undefined}
                                onClick={() => setMenuOpen((open) => !open)}
                            >
                                <DotsVerticalIcon aria-hidden="true" />
                            </button>
                            {menuOpen && (
                                <div
                                    id={menuId}
                                    className="post-action-menu"
                                    role="group"
                                    aria-label={`${postType} actions`}
                                >
                                    {canEdit && (
                                        <button
                                            type="button"
                                            onClick={() => {
                                                setMenuOpen(false);
                                                setEditing(true);
                                            }}
                                        >
                                            Edit {postType}
                                        </button>
                                    )}
                                    {canDelete && (
                                        <button
                                            type="button"
                                            className="post-action-delete"
                                            onClick={() => {
                                                setMenuOpen(false);
                                                setDeleteError("");
                                                setDeleteConfirmOpen(true);
                                            }}
                                        >
                                            Delete {postType}
                                        </button>
                                    )}
                                </div>
                            )}
                        </div>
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
            {editing && (
                <PostComposerModal
                    user={{ displayName: post.author.displayName }}
                    post={post}
                    onClose={closeEditor}
                    onSubmit={handleEdit}
                />
            )}
            {deleteConfirmOpen && (
                <div
                    className="post-modal-backdrop post-confirm-backdrop"
                    onMouseDown={(event) => {
                        if (event.target === event.currentTarget && !deleting) {
                            closeDeleteConfirmation();
                        }
                    }}
                >
                    <section
                        className="post-confirm-modal"
                        role="dialog"
                        aria-modal="true"
                        aria-labelledby={deleteTitleId}
                    >
                        <h2 id={deleteTitleId}>Delete {postType}?</h2>
                        <p>
                            {post.isOwner
                                ? `This can't be undone. Any replies to this ${postType} will also be deleted.`
                                : `Admin action: permanently delete @${post.author.username}'s ${postType}? This can't be undone, and any replies will also be deleted.`}
                        </p>
                        {deleteError && (
                            <div className="notice notice-error">{deleteError}</div>
                        )}
                        <div className="post-confirm-actions">
                            <button
                                type="button"
                                className="nav-pill"
                                autoFocus
                                onClick={closeDeleteConfirmation}
                                disabled={deleting}
                            >
                                Cancel
                            </button>
                            <button
                                type="button"
                                className="btn-danger"
                                onClick={handleDelete}
                                disabled={deleting}
                            >
                                {deleting ? "Deleting..." : `Delete ${postType}`}
                            </button>
                        </div>
                    </section>
                </div>
            )}
        </article>
    );
}
