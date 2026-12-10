import { useEffect, useState } from "react";

export default function useUnreadNotifications(user, request) {
    const [unreadCount, setUnreadCount] = useState(0);

    useEffect(() => {
        if (!user) {
            setUnreadCount(0);
            return;
        }

        let active = true;
        async function fetchUnread() {
            try {
                const data = await request("/api/notifications");
                if (active) setUnreadCount(data.unreadCount ?? 0);
            } catch {
                // Polling is best-effort; retain the current count on failure.
            }
        }

        fetchUnread();
        const intervalId = window.setInterval(fetchUnread, 30000);
        return () => {
            active = false;
            window.clearInterval(intervalId);
        };
    }, [user, request]);

    return [unreadCount, setUnreadCount];
}
