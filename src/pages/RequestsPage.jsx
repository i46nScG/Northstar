import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";

export default function RequestsPage({ apiRequest }) {
    const [requests, setRequests] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [busyId, setBusyId] = useState("");

    useEffect(() => {
        let active = true;
        setLoading(true);

        fetch("/api/follows/requests", { credentials: "same-origin" })
            .then(async (res) => {
                const json = await res.json().catch(() => ({}));
                if (!res.ok) {
                    throw new Error(json.error || "Failed to load requests.");
                }
                return json;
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
                await apiRequest(
                    `/api/follows/requests/${encodeURIComponent(followId)}/accept`,
                    { method: "POST" },
                );
            } else {
                await apiRequest(
                    `/api/follows/requests/${encodeURIComponent(followId)}`,
                    { method: "DELETE" },
                );
            }
            setRequests((prev) => prev.filter((item) => item.id !== followId));
        } catch (err) {
            setError(err.message);
        } finally {
            setBusyId("");
        }
    }

    return (
        <main className="page-container">
            <div className="page-header">
                <div>
                    <span className="eyebrow">PRIVATE ACCOUNT</span>
                    <h1>Follow Requests</h1>
                </div>
            </div>

            {error && (
                <div className="notice notice-error" style={{ marginBottom: 16 }}>
                    {error}
                </div>
            )}

            {loading ? (
                <div className="settings-card">Loading requests...</div>
            ) : requests.length === 0 ? (
                <div className="private-lock-card">
                    <h3>No pending requests</h3>
                    <p>
                        When someone requests to follow your private account,
                        they&apos;ll appear here.
                    </p>
                </div>
            ) : (
                <div className="settings-stack">
                    <AnimatePresence initial={false}>
                        {requests.map((req) => (
                            <motion.div
                                key={req.id}
                                className="settings-card request-row"
                                layout
                                initial={{ opacity: 0, y: 8 }}
                                animate={{ opacity: 1, y: 0 }}
                                exit={{ opacity: 0, x: -12 }}
                                transition={{ duration: 0.18 }}
                            >
                                <div className="profile-identity">
                                    <div className="avatar">
                                        {req.follower.displayName
                                            .slice(0, 1)
                                            .toUpperCase()}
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

                                <div className="request-actions">
                                    <button
                                        type="button"
                                        className="btn-primary"
                                        disabled={busyId === req.id}
                                        onClick={() =>
                                            handleAction(req.id, "accept")
                                        }
                                    >
                                        Accept
                                    </button>
                                    <button
                                        type="button"
                                        className="nav-pill"
                                        disabled={busyId === req.id}
                                        onClick={() =>
                                            handleAction(req.id, "reject")
                                        }
                                    >
                                        Decline
                                    </button>
                                </div>
                            </motion.div>
                        ))}
                    </AnimatePresence>
                </div>
            )}
        </main>
    );
}
