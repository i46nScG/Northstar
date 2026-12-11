import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
} from "./ui/dialog";
import { Button } from "./ui/button";

const PAGE_SIZE = 20;

export default function FollowListDialog({
    username,
    type,
    canManage,
    isOwner = false,
    isAdmin = false,
    apiRequest,
    onCountChange,
    onClose,
}) {
    const [users, setUsers] = useState([]);
    const [nextCursor, setNextCursor] = useState(null);
    const [loading, setLoading] = useState(true);
    const [loadingMore, setLoadingMore] = useState(false);
    const [busyUserId, setBusyUserId] = useState(null);
    const [error, setError] = useState("");

    const listPath = `/api/follows/${encodeURIComponent(username)}/${type}`;
    const title = type === "followers" ? "Followers" : "Following";

    useEffect(() => {
        let active = true;
        setUsers([]);
        setNextCursor(null);
        setLoading(true);
        setError("");

        apiRequest(listPath)
            .then((data) => {
                if (!active) return;
                setUsers(data.users);
                setNextCursor(data.nextCursor);
            })
            .catch((requestError) => {
                if (active) setError(requestError.message);
            })
            .finally(() => {
                if (active) setLoading(false);
            });

        return () => {
            active = false;
        };
    }, [apiRequest, listPath]);

    async function handleLoadMore() {
        if (!nextCursor || loadingMore) return;

        setLoadingMore(true);
        setError("");
        try {
            const query = new URLSearchParams({
                cursor: nextCursor,
                limit: String(PAGE_SIZE),
            });
            const data = await apiRequest(`${listPath}?${query}`);
            setUsers((currentUsers) => {
                const existingIds = new Set(currentUsers.map((user) => user.id));
                return [
                    ...currentUsers,
                    ...data.users.filter((user) => !existingIds.has(user.id)),
                ];
            });
            setNextCursor(data.nextCursor);
        } catch (requestError) {
            setError(requestError.message);
        } finally {
            setLoadingMore(false);
        }
    }

    async function handleManageFollow(person) {
        if (!canManage || busyUserId) return;

        setBusyUserId(person.id);
        setError("");
        try {
            let nextCount;
            if (!isOwner && isAdmin && person.followId) {
                const result = await apiRequest(
                    `/api/admin/follows/${encodeURIComponent(person.followId)}`,
                    { method: "DELETE" },
                );
                nextCount =
                    type === "following"
                        ? result.followerFollowingCount
                        : result.followingFollowersCount;
            } else {
                const path =
                    type === "following"
                        ? `/api/follows/${encodeURIComponent(person.username)}`
                        : `/api/follows/followers/${encodeURIComponent(person.username)}`;
                const result = await apiRequest(path, { method: "DELETE" });
                nextCount =
                    type === "following" ? result.followingCount : result.followersCount;
            }
            const remainingUsers = users.filter((user) => user.id !== person.id);
            setUsers(remainingUsers);
            if (nextCursor === person.followId) {
                setNextCursor(remainingUsers.at(-1)?.followId ?? null);
            }
            onCountChange(type, nextCount);
        } catch (requestError) {
            setError(requestError.message);
        } finally {
            setBusyUserId(null);
        }
    }

    return (
        <Dialog open onOpenChange={(open) => !open && onClose()}>
            <DialogContent className="follow-list-dialog flex flex-col">
                <DialogHeader className="follow-list-header !pr-12">
                    <DialogTitle>{title}</DialogTitle>
                </DialogHeader>

                <div className="follow-list-body">
                    {error && (
                        <div className="notice notice-error follow-list-error" role="alert">
                            {error}
                        </div>
                    )}

                    {loading ? (
                        <p className="follow-list-status" role="status">
                            Loading {title.toLowerCase()}...
                        </p>
                    ) : users.length === 0 && !error ? (
                        <p className="follow-list-status">
                            {type === "followers"
                                ? "No followers yet."
                                : "Not following anyone yet."}
                        </p>
                    ) : (
                        <ul className="follow-list-items">
                            {users.map((person) => (
                                <li key={person.id} className="follow-list-row">
                                    <Link
                                        to={`/user/${encodeURIComponent(person.username)}`}
                                        className="follow-list-person"
                                        onClick={onClose}
                                    >
                                        <span
                                            className={`avatar ${person.role === "ADMIN" ? "avatar-admin" : ""}`}
                                            aria-hidden="true"
                                        >
                                            {person.displayName.slice(0, 1).toUpperCase()}
                                        </span>
                                        <span className="follow-list-person-copy">
                                            <strong
                                                className={
                                                    person.role === "ADMIN"
                                                        ? "admin-display-name"
                                                        : ""
                                                }
                                            >
                                                {person.displayName}
                                            </strong>
                                            <small>@{person.username}</small>
                                        </span>
                                    </Link>
                                    {canManage && (
                                        <Button
                                            type="button"
                                            variant={
                                                type === "followers" || (!isOwner && isAdmin)
                                                    ? "destructive"
                                                    : "secondary"
                                            }
                                            size="sm"
                                            onClick={() => handleManageFollow(person)}
                                            disabled={Boolean(busyUserId)}
                                            aria-label={
                                                type === "following"
                                                    ? !isOwner && isAdmin
                                                        ? `Remove @${person.username} from following`
                                                        : `Unfollow @${person.username}`
                                                    : `Remove @${person.username} as a follower`
                                            }
                                        >
                                            {busyUserId === person.id
                                                ? "Updating..."
                                                : type === "following"
                                                  ? !isOwner && isAdmin
                                                      ? "Remove following"
                                                      : "Unfollow"
                                                  : "Remove follower"}
                                        </Button>
                                    )}
                                </li>
                            ))}
                        </ul>
                    )}

                    {nextCursor && !loading && (
                        <Button
                            type="button"
                            variant="secondary"
                            onClick={handleLoadMore}
                            disabled={loadingMore}
                        >
                            {loadingMore ? "Loading..." : "Load more"}
                        </Button>
                    )}
                </div>
            </DialogContent>
        </Dialog>
    );
}
