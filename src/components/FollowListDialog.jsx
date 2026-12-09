import { useEffect, useId, useRef, useState } from "react";
import { Link } from "react-router-dom";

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
    const dialogRef = useRef(null);
    const ignoreCleanupCloseRef = useRef(false);
    const titleId = useId();
    const [users, setUsers] = useState([]);
    const [nextCursor, setNextCursor] = useState(null);
    const [loading, setLoading] = useState(true);
    const [loadingMore, setLoadingMore] = useState(false);
    const [busyUserId, setBusyUserId] = useState(null);
    const [error, setError] = useState("");

    const listPath = `/api/follows/${encodeURIComponent(username)}/${type}`;
    const title = type === "followers" ? "Followers" : "Following";

    useEffect(() => {
        const dialog = dialogRef.current;
        if (dialog && !dialog.open) dialog.showModal();

        return () => {
            if (dialog?.open) {
                ignoreCleanupCloseRef.current = true;
                dialog.close();
            }
        };
    }, []);

    function handleDialogClose() {
        if (ignoreCleanupCloseRef.current) {
            ignoreCleanupCloseRef.current = false;
            return;
        }

        onClose();
    }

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
        <dialog
            ref={dialogRef}
            className="follow-list-dialog"
            aria-labelledby={titleId}
            onClose={handleDialogClose}
        >
            <header className="follow-list-header">
                <h2 id={titleId}>{title}</h2>
                <button
                    type="button"
                    className="follow-list-close"
                    onClick={() => dialogRef.current?.close()}
                    autoFocus
                >
                    Close
                </button>
            </header>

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
                        {type === "followers" ? "No followers yet." : "Not following anyone yet."}
                    </p>
                ) : (
                    <ul className="follow-list-items">
                        {users.map((person) => (
                            <li key={person.id} className="follow-list-row">
                                <Link
                                    to={`/user/${encodeURIComponent(person.username)}`}
                                    className="follow-list-person"
                                    onClick={() => dialogRef.current?.close()}
                                >
                                    <span
                                        className={`avatar ${person.role === "ADMIN" ? "avatar-admin" : ""}`}
                                        aria-hidden="true"
                                    >
                                        {person.displayName.slice(0, 1).toUpperCase()}
                                    </span>
                                    <span className="follow-list-person-copy">
                                        <strong className={person.role === "ADMIN" ? "admin-display-name" : ""}>
                                            {person.displayName}
                                        </strong>
                                        <small>@{person.username}</small>
                                    </span>
                                </Link>
                                {canManage && (
                                    <button
                                        type="button"
                                        className={`follow-list-action ${type === "followers" || (!isOwner && isAdmin) ? "remove" : ""}`}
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
                                    </button>
                                )}
                            </li>
                        ))}
                    </ul>
                )}

                {nextCursor && !loading && (
                    <button
                        type="button"
                        className="nav-pill follow-list-load-more"
                        onClick={handleLoadMore}
                        disabled={loadingMore}
                    >
                        {loadingMore ? "Loading..." : "Load more"}
                    </button>
                )}
            </div>
        </dialog>
    );
}
