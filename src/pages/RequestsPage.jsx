import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { RequestsSkeleton } from "../components/Skeletons";
import { apiRequest as fetchApi } from "../utils/api";
import { Button } from "../components/ui/button";
import {
    pageContainerClassName,
    pageHeaderClassName,
    pageTitleClassName,
} from "../lib/layout";

export default function RequestsPage({ apiRequest }) {
    const [requests, setRequests] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [busyId, setBusyId] = useState("");

    useEffect(() => {
        let active = true;
        setLoading(true);

        fetchApi("/api/follows/requests", {
            fallbackError: "Failed to load requests.",
        })
            .then((data) => {
                if (active) setRequests(data.requests || []);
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
    }, []);

    async function handleAction(followId, action) {
        setBusyId(followId);
        try {
            if (action === "accept") {
                await apiRequest(`/api/follows/requests/${encodeURIComponent(followId)}/accept`, {
                    method: "POST",
                });
            } else {
                await apiRequest(`/api/follows/requests/${encodeURIComponent(followId)}`, {
                    method: "DELETE",
                });
            }
            setRequests((prev) => prev.filter((item) => item.id !== followId));
        } catch (err) {
            setError(err.message);
        } finally {
            setBusyId("");
        }
    }

    return (
        <main className={pageContainerClassName}>
            <div className={pageHeaderClassName}>
                <div>
                    <span className="eyebrow">PRIVATE ACCOUNT</span>
                    <h1 className={pageTitleClassName}>Follow Requests</h1>
                </div>
            </div>

            {error && (
                <div className="notice notice-error !mb-4">
                    {error}
                </div>
            )}

            {loading ? (
                <RequestsSkeleton />
            ) : requests.length === 0 ? (
                <div className="private-lock-card">
                    <h3>No pending requests</h3>
                    <p>
                        When someone requests to follow your private account, they&apos;ll appear
                        here.
                    </p>
                </div>
            ) : (
                <div className="settings-stack">
                    {requests.map((req) => (
                        <div className="settings-card flex flex-wrap items-center justify-between gap-4 max-[701px]:items-start">
                            <div className="profile-identity max-[701px]:!basis-full">
                                <div className="avatar">
                                    {req.follower.displayName.slice(0, 1).toUpperCase()}
                                </div>
                                <div>
                                    <Link
                                        to={`/user/${req.follower.username}`}
                                        className="post-display-name"
                                    >
                                        {req.follower.displayName}
                                    </Link>
                                    <div className="post-username">
                                        @{req.follower.username}
                                    </div>
                                </div>
                            </div>

                            <div className="flex flex-wrap items-center gap-2">
                                <Button
                                    type="button"
                                    disabled={busyId === req.id}
                                    onClick={() => handleAction(req.id, "accept")}
                                >
                                    Accept
                                </Button>
                                <Button
                                    type="button"
                                    variant="secondary"
                                    disabled={busyId === req.id}
                                    onClick={() => handleAction(req.id, "reject")}
                                >
                                    Decline
                                </Button>
                            </div>
                        </div>
                    ))}
                </div>
            )}
        </main>
    );
}
