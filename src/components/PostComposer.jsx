import { useEffect, useId, useRef, useState } from "react";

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

    return (
        <section className={`settings-card composer-card composer-${variant}`}>
            <form onSubmit={handleSubmit}>
                <div className="composer-top">
                    <div className="avatar">{user.displayName.slice(0, 1).toUpperCase()}</div>
                    <textarea
                        className="textarea-field composer-input"
                        value={content}
                        onChange={(e) => setContent(e.target.value)}
                        placeholder={placeholder}
                        maxLength={MAX_LENGTH}
                        rows={3}
                        autoFocus={autoFocus}
                    />
                </div>

                {error && (
                    <div className="notice notice-error" style={{ marginTop: 12 }}>
                        {error}
                    </div>
                )}

                <div className="composer-footer">
                    <span className="composer-hint">
                        Text-only ·{" "}
                        <strong className={remaining < 40 ? "char-count warn" : "char-count"}>
                            {content.length}/{MAX_LENGTH}
                        </strong>
                    </span>
                    <button
                        type="submit"
                        className="btn-primary"
                        disabled={submitting || trimmedLength === 0 || content.length > MAX_LENGTH}
                    >
                        {submitting
                            ? submitLabel === "Post"
                                ? "Posting..."
                                : "Saving..."
                            : submitLabel}
                    </button>
                </div>
            </form>
        </section>
    );
}

export function PostComposerModal({ user, post = null, onClose, onSubmit }) {
    const titleId = useId();
    const onCloseRef = useRef(onClose);
    const isEditing = Boolean(post);
    const postType = post?.parentId ? "reply" : "post";

    onCloseRef.current = onClose;

    useEffect(() => {
        const previousOverflow = document.body.style.overflow;
        document.body.style.overflow = "hidden";

        function handleKeyDown(event) {
            if (event.key === "Escape") onCloseRef.current();
        }

        document.addEventListener("keydown", handleKeyDown);
        return () => {
            document.body.style.overflow = previousOverflow;
            document.removeEventListener("keydown", handleKeyDown);
        };
    }, []);

    return (
        <div
            className="post-modal-backdrop"
            onMouseDown={(event) => {
                if (event.target === event.currentTarget) onCloseRef.current();
            }}
        >
            <section className="post-modal" role="dialog" aria-modal="true" aria-labelledby={titleId}>
                <header className="post-modal-header">
                    <button
                        type="button"
                        className="post-modal-close"
                        onClick={() => onCloseRef.current()}
                    >
                        Close
                    </button>
                    <h2 id={titleId}>{isEditing ? `Edit ${postType}` : "Create a post"}</h2>
                </header>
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
            </section>
        </div>
    );
}
