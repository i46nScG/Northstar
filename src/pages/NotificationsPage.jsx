import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";

function getNotificationText(type) {
    switch (type) {
        case "FOLLOW":
            return "started following you";
        case "FOLLOW_REQUEST":
            return "requested to follow you";
        case "LIKE":
            return "liked your post";
        case "REPLY":
            return "replied to your post";
        default:
            return "interacted with you";
    }
}

export default function NotificationsPage({ apiRequest, onUnreadChange }) {
    const [notifications, setNotifications] = useState([]);
    const [unreadCount, setUnreadCount] = useState(0);
    const [loading, setLoading] = useState(true);
    const [marking, setMarking] = useState(false);
    const [error, setError] = useState("");

    useEffect(() => {
        let active = true;
        setLoading(true);

        fetch("/api/notifications", { credentials: "same-origin" })
            .then(async (res) => {
                const json = await res.json().catch(() => ({}));
                if (!res.ok) {
                    throw new Error(
                        json.error || "Failed to load notifications.",
                    );
                }
                return json;
            })
            .then((data) => {
                if (!active) return;
                setNotifications(data.notifications || []);
                const count = data.unreadCount ?? 0;
                setUnreadCount(count);
                onUnreadChange?.(count);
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
    }, [onUnreadChange]);

    async function handleMarkAllRead() {
        if (marking || unreadCount === 0) return;
        setMarking(true);
        try {
            await apiRequest("/api/notifications/read", { method: "PATCH" });
            setNotifications((prev) =>
                prev.map((item) => ({ ...item, read: true })),
            );
            setUnreadCount(0);
            onUnreadChange?.(0);
        } catch (err) {
            setError(err.message);
        } finally {
            setMarking(false);
        }
    }

    return (
        <main className="page-container">
            <div className="page-header">
                <div>
                    <span className="eyebrow">ACTIVITY</span>
                    <h1>Notifications</h1>
                </div>
                <div className="request-actions">
                    <Link to="/requests" className="nav-pill">
                        Follow requests
                    </Link>
                    {unreadCount > 0 && (
                        <button
                            type="button"
                            className="btn-primary"
                            onClick={handleMarkAllRead}
                            disabled={marking}
                        >
                            {marking ? "Marking..." : "Mark all read"}
                        </button>
                    )}
                </div>
            </div>

            {error && (
                <div className="notice notice-error" style={{ marginBottom: 16 }}>
                    {error}
                </div>
            )}

            {loading ? (
                <div className="settings-card">Loading notifications...</div>
            ) : notifications.length === 0 ? (
                <div className="private-lock-card">
                    <h3>No notifications yet</h3>
                    <p>
                        You&apos;ll see likes, replies, and new followers here.
                    </p>
                </div>
            ) : (
                <div className="settings-stack">
                    <AnimatePresence initial={false}>
                        {notifications.map((notif) => {
                            const targetLink =
                                notif.type === "FOLLOW_REQUEST"
                                    ? "/requests"
                                    : notif.postId
                                      ? `/post/${notif.postId}`
                                      : `/user/${notif.actor.username}`;

                            return (
                                <motion.div
                                    key={notif.id}
                                    className={`settings-card notif-card ${
                                        notif.read ? "" : "unread"
                                    }`}
                                    layout
                                    initial={{ opacity: 0, y: 8 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    exit={{ opacity: 0, x: -10 }}
                                    transition={{ duration: 0.18 }}
                                >
                                    <div className="profile-identity">
                                        <div className="avatar">
                                            {notif.actor.displayName
                                                .slice(0, 1)
                                                .toUpperCase()}
                                        </div>
                                        <div>
                                            <div>
                                                <Link
                                                    to={`/user/${notif.actor.username}`}
                                                    className="post-display-name"
                                                >
                                                    {notif.actor.displayName}
                                                </Link>{" "}
                                                <span className="post-username">
                                                    @{notif.actor.username}
                                                </span>{" "}
                                                <span style={{ fontSize: 13 }}>
                                                    {getNotificationText(
                                                        notif.type,
                                                    )}
                                                </span>
                                            </div>
                                            {notif.post?.content && (
                                                <p className="notif-snippet">
                                                    &ldquo;
                                                    {notif.post.content}
                                                    &rdquo;
                                                </p>
                                            )}
                                        </div>
                                    </div>

                                    <Link to={targetLink} className="nav-pill">
                                        View
                                    </Link>
                                </motion.div>
                            );
                        })}
                    </AnimatePresence>
                </div>
            )}
        </main>
    );
}
