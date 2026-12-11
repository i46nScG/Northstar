import { useEffect, useState } from "react";
import { Button } from "./ui/button";
import { Textarea } from "./ui/textarea";
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
} from "./ui/dialog";

const MAX_LENGTH = 500;

export default function PostComposer({
    user,
    onCreatePost,
    onSubmitContent = onCreatePost,
    initialContent = "",
    submitLabel = "Post",
    placeholder = "What's on your mind?",
    autoFocus = false,
    variant = "feed",
}) {
    const [content, setContent] = useState(initialContent);
    const [submitting, setSubmitting] = useState(false);
    const [error, setError] = useState("");

    useEffect(() => {
        setContent(initialContent);
    }, [initialContent]);

    const trimmedLength = content.trim().length;
    const remaining = MAX_LENGTH - content.length;

    async function handleSubmit(event) {
        event.preventDefault();
        if (trimmedLength === 0 || content.length > MAX_LENGTH || submitting) {
            return;
        }

        setSubmitting(true);
        setError("");
        try {
            await onSubmitContent(content.trim());
            setContent("");
        } catch (err) {
            setError(err.message || "Unable to save this post.");
        } finally {
            setSubmitting(false);
        }
    }

    const composerClassName =
        variant === "modal"
            ? "m-0 rounded-none border-0 bg-transparent p-[18px_20px_20px]"
            : "mb-5 rounded-[14px] border border-border bg-card p-[18px_20px_14px]";

    return (
        <section className={composerClassName}>
            <form onSubmit={handleSubmit}>
                <div className="flex items-start gap-[14px] max-[701px]:gap-[10px]">
                    <div className="avatar">{user.displayName.slice(0, 1).toUpperCase()}</div>
                    <Textarea
                        className={`min-h-[110px] min-w-0 flex-1 resize-y ${variant === "modal" ? "min-h-[130px]" : ""}`}
                        value={content}
                        onChange={(e) => setContent(e.target.value)}
                        placeholder={placeholder}
                        maxLength={MAX_LENGTH}
                        rows={3}
                        autoFocus={autoFocus}
                    />
                </div>

                {error && (
                    <div className="notice notice-error !mt-3">
                        {error}
                    </div>
                )}

                <div className="mt-4 flex items-center justify-between gap-4 max-[421px]:items-start max-[421px]:gap-[10px]">
                    <span className="text-[11px] text-muted-foreground">
                        Text-only ·{" "}
                        <strong
                            className={
                                remaining < 40
                                    ? "font-semibold text-[#dc3545]"
                                    : "font-semibold text-muted-foreground"
                            }
                        >
                            {content.length}/{MAX_LENGTH}
                        </strong>
                    </span>
                    <Button
                        type="submit"
                        className="self-center rounded-full px-5"
                        disabled={submitting || trimmedLength === 0 || content.length > MAX_LENGTH}
                    >
                        {submitting
                            ? submitLabel === "Post"
                                ? "Posting..."
                                : "Saving..."
                            : submitLabel}
                    </Button>
                </div>
            </form>
        </section>
    );
}

export function PostComposerModal({ user, post = null, onClose, onSubmit }) {
    const isEditing = Boolean(post);
    const postType = post?.parentId ? "reply" : "post";

    return (
        <Dialog open onOpenChange={(open) => !open && onClose()}>
            <DialogContent className="max-w-[600px] overflow-hidden rounded-[18px] border-border bg-card p-0 shadow-[0_16px_60px_rgba(0,0,0,0.28)]">
                <DialogHeader className="flex min-h-[58px] flex-row items-center justify-between space-y-0 border-b border-border px-5 py-4">
                    <DialogTitle className="font-[Manrope,sans-serif] text-[15px] font-bold text-foreground">
                        {isEditing ? `Edit ${postType}` : "Create a post"}
                    </DialogTitle>
                </DialogHeader>
                <PostComposer
                    key={post?.id || "create-post"}
                    user={user}
                    initialContent={post?.content || ""}
                    onSubmitContent={onSubmit}
                    placeholder={isEditing ? `Edit your ${postType}...` : "What's happening?"}
                    submitLabel={isEditing ? "Save changes" : "Post"}
                    autoFocus
                    variant="modal"
                />
            </DialogContent>
        </Dialog>
    );
}
