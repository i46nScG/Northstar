import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { NotificationSkeleton } from "../components/Skeletons";
import { apiRequest as fetchApi } from "../utils/api";
import { Button } from "../components/ui/button";
import {
    pageContainerClassName,
    pageHeaderClassName,
    pageTitleClassName,
} from "../lib/layout";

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

        fetchApi("/api/notifications", {
            fallbackError: "Failed to load notifications.",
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
            setNotifications((prev) => prev.map((item) => ({ ...item, read: true })));
            setUnreadCount(0);
            onUnreadChange?.(0);
        } catch (err) {
            setError(err.message);
        } finally {
            setMarking(false);
        }
    }

    return (
        <main className={pageContainerClassName}>
            <div className={pageHeaderClassName}>
                <div>
                    <span className="eyebrow">ACTIVITY</span>
                    <h1 className={pageTitleClassName}>Notifications</h1>
                </div>
                <div className="flex flex-wrap items-center gap-2 max-[701px]:w-full">
                    <Button asChild variant="secondary">
                        <Link to="/requests">Follow requests</Link>
                    </Button>
                    {unreadCount > 0 && (
                        <Button
                            type="button"
                            onClick={handleMarkAllRead}
                            disabled={marking}
                        >
                            {marking ? "Marking..." : "Mark all read"}
                        </Button>
                    )}
                </div>
            </div>

            {error && (
                <div className="notice notice-error !mb-4">
                    {error}
                </div>
            )}

            {loading ? (
                <div
                    className="settings-stack notification-skeleton-list"
                    role="status"
                    aria-label="Loading alerts"
                >
                    <NotificationSkeleton />
                </div>
            ) : notifications.length === 0 ? (
                <div className="private-lock-card">
                    <h3>No notifications yet</h3>
                    <p>You&apos;ll see likes, replies, and new followers here.</p>
                </div>
            ) : (
                <div className="settings-stack">
                    {notifications.map((notif) => {
                        const targetLink =
                            notif.type === "FOLLOW_REQUEST"
                                ? "/requests"
                                : notif.postId
                                  ? `/post/${notif.postId}`
                                  : `/user/${notif.actor.username}`;

                        return (
                            <div
                                key={notif.id}
                                className={`settings-card flex items-center justify-between gap-[14px] max-[701px]:flex-wrap max-[701px]:items-start ${
                                    notif.read ? "" : "!border-primary !bg-muted"
                                }`}
                            >
                                <div className="profile-identity max-[701px]:!basis-full">
                                    <div className="avatar">
                                        {notif.actor.displayName.slice(0, 1).toUpperCase()}
                                    </div>
                                    <div className="min-w-0">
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
                                            <span className="text-[13px]">
                                                {getNotificationText(notif.type)}
                                            </span>
                                        </div>
                                        {notif.post?.content && (
                                            <p className="mt-1.5 text-xs text-muted-foreground">
                                                &ldquo;
                                                {notif.post.content}
                                                &rdquo;
                                            </p>
                                        )}
                                    </div>
                                </div>

                                <Button asChild variant="secondary" size="sm">
                                    <Link to={targetLink}>View</Link>
                                </Button>
                            </div>
                        );
                    })}
                </div>
            )}
        </main>
    );
}
