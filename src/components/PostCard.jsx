import { useId, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { motion } from "motion/react";
import {
    ChatBubbleIcon,
    DotsVerticalIcon,
    HeartFilledIcon,
    HeartIcon,
} from "@radix-ui/react-icons";
import { PostComposerModal } from "./PostComposer";
import { Button } from "./ui/button";
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from "./ui/dialog";
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuTrigger,
} from "./ui/dropdown-menu";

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
    const actionTriggerRef = useRef(null);
    const postType = post.parentId ? "reply" : "post";
    const canEdit = Boolean((post.canEdit ?? post.isOwner) && onEdit);
    const canDelete = Boolean((post.canDelete ?? post.isOwner) && onDelete);
    const authorIsAdmin = post.author?.role === "ADMIN";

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
        <motion.article
            className="flex items-start gap-[14px] rounded-[14px] border border-border bg-card p-5 max-[701px]:gap-[10px] max-[701px]:p-4 max-[421px]:gap-[9px] max-[421px]:p-[13px]"
            whileHover={{ y: -1 }}
        >
            <Link
                to={`/user/${post.author.username}`}
                className={`avatar shrink-0 no-underline max-[421px]:!size-9 max-[421px]:!rounded-[10px] max-[421px]:!text-[15px] ${authorIsAdmin ? "avatar-admin" : ""}`}
            >
                {post.author.displayName.slice(0, 1).toUpperCase()}
            </Link>

            <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-[10px]">
                    <div className="flex min-w-0 flex-wrap items-center gap-1.5">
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
                        <time className="text-xs text-muted-foreground" dateTime={post.createdAt}>
                            {formatDate(post.createdAt)}
                        </time>
                    </div>

                    {(canEdit || canDelete) && (
                        <DropdownMenu
                            modal={false}
                            open={menuOpen}
                            onOpenChange={setMenuOpen}
                        >
                            <DropdownMenuTrigger asChild>
                                <button
                                    ref={actionTriggerRef}
                                    type="button"
                                    className="inline-flex size-[34px] shrink-0 items-center justify-center rounded-[9px] border border-transparent bg-transparent text-muted-foreground hover:border-border hover:bg-muted hover:text-foreground aria-expanded:border-border aria-expanded:bg-muted aria-expanded:text-foreground [&>svg]:size-[18px] focus-visible:outline-2 focus-visible:outline-primary focus-visible:outline-offset-2"
                                    aria-label={`More options for ${postType}`}
                                >
                                    <DotsVerticalIcon aria-hidden="true" />
                                </button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end" aria-label={`${postType} actions`}>
                                {canEdit && (
                                    <DropdownMenuItem onSelect={() => setEditing(true)}>
                                        Edit {postType}
                                    </DropdownMenuItem>
                                )}
                                {canDelete && (
                                    <DropdownMenuItem
                                        className="text-destructive focus:text-destructive"
                                        onSelect={() => {
                                            setDeleteError("");
                                            setDeleteConfirmOpen(true);
                                        }}
                                    >
                                        Delete {postType}
                                    </DropdownMenuItem>
                                )}
                            </DropdownMenuContent>
                        </DropdownMenu>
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

                <div className="mt-3 flex items-center gap-4">
                    <motion.button
                        type="button"
                        className={`inline-flex items-center gap-1.5 rounded-md bg-transparent px-2 py-1 text-xs font-semibold no-underline hover:bg-muted disabled:cursor-default [&>svg]:size-4 ${
                            post.isLiked
                                ? "text-[#e03e52] hover:text-[#e03e52]"
                                : "text-muted-foreground hover:text-primary"
                        }`}
                        onClick={handleLike}
                        disabled={!onToggleLike || liking}
                        aria-label={post.isLiked ? "Unlike post" : "Like post"}
                        whileTap={{ scale: 0.88 }}
                    >
                        {post.isLiked ? <HeartFilledIcon /> : <HeartIcon />}
                        <span>{post.likeCount ?? 0}</span>
                    </motion.button>

                    <Link
                        to={`/post/${post.id}`}
                        className="inline-flex items-center gap-1.5 rounded-md bg-transparent px-2 py-1 text-xs font-semibold text-muted-foreground no-underline hover:bg-muted hover:text-primary [&>svg]:size-4"
                        aria-label="View replies"
                    >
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
                <Dialog open onOpenChange={(open) => !open && !deleting && closeDeleteConfirmation()}>
                    <DialogContent
                        className="w-[min(420px,100%)] max-w-none rounded-2xl border-border bg-card p-[22px] shadow-[0_16px_60px_rgba(0,0,0,0.28)]"
                        onEscapeKeyDown={(event) => deleting && event.preventDefault()}
                        onInteractOutside={(event) => deleting && event.preventDefault()}
                    >
                        <DialogHeader>
                            <DialogTitle className="font-[Manrope,sans-serif] text-[18px] font-bold text-foreground">
                                Delete {postType}?
                            </DialogTitle>
                        </DialogHeader>
                        <DialogDescription className="mt-2 text-[13px] leading-[1.5] text-muted-foreground">
                            {post.isOwner
                                ? `This can't be undone. Any replies to this ${postType} will also be deleted.`
                                : `Admin action: permanently delete @${post.author.username}'s ${postType}? This can't be undone, and any replies will also be deleted.`}
                        </DialogDescription>
                        {deleteError && (
                            <div className="notice notice-error !mt-[14px]">{deleteError}</div>
                        )}
                        <DialogFooter className="mt-[22px] flex-row justify-end gap-[10px]">
                            <Button
                                type="button"
                                variant="secondary"
                                autoFocus
                                onClick={closeDeleteConfirmation}
                                disabled={deleting}
                            >
                                Cancel
                            </Button>
                            <Button
                                type="button"
                                variant="destructive"
                                onClick={handleDelete}
                                disabled={deleting}
                            >
                                {deleting ? "Deleting..." : `Delete ${postType}`}
                            </Button>
                        </DialogFooter>
                    </DialogContent>
                </Dialog>
            )}
        </motion.article>
    );
}
