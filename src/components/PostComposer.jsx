import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";

const MAX_LENGTH = 500;

export default function PostComposer({ user, onCreatePost }) {
    const [content, setContent] = useState("");
    const [submitting, setSubmitting] = useState(false);
    const [error, setError] = useState("");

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
            await onCreatePost(content.trim());
            setContent("");
        } catch (err) {
            setError(err.message);
        } finally {
            setSubmitting(false);
        }
    }

    return (
        <section className="settings-card composer-card">
            <form onSubmit={handleSubmit}>
                <div className="composer-top">
                    <div className="avatar">
                        {user.displayName.slice(0, 1).toUpperCase()}
                    </div>
                    <textarea
                        className="textarea-field composer-input"
                        value={content}
                        onChange={(e) => setContent(e.target.value)}
                        placeholder="What's on your mind? (Text only)"
                        maxLength={MAX_LENGTH}
                        rows={3}
                    />
                </div>

                <AnimatePresence initial={false}>
                    {error && (
                        <motion.div
                            className="notice notice-error"
                            style={{ marginTop: 12 }}
                            initial={{ opacity: 0, y: -4 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: -4 }}
                        >
                            {error}
                        </motion.div>
                    )}
                </AnimatePresence>

                <div className="composer-footer">
                    <span className="composer-hint">
                        Text-only ·{" "}
                        <strong
                            className={
                                remaining < 40 ? "char-count warn" : "char-count"
                            }
                        >
                            {content.length}/{MAX_LENGTH}
                        </strong>
                    </span>
                    <motion.button
                        type="submit"
                        className="btn-primary"
                        disabled={
                            submitting ||
                            trimmedLength === 0 ||
                            content.length > MAX_LENGTH
                        }
                        whileHover={{ y: -1 }}
                        whileTap={{ scale: 0.97 }}
                    >
                        {submitting ? "Posting..." : "Post"}
                    </motion.button>
                </div>
            </form>
        </section>
    );
}
