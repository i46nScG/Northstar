import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import { MagnifyingGlassIcon } from "@radix-ui/react-icons";
import PostCard from "../components/PostCard";

export default function SearchPage({ currentUser, apiRequest }) {
    const [searchParams, setSearchParams] = useSearchParams();
    const initialQ = searchParams.get("q") || "";
    const initialType = searchParams.get("type") || "all";

    const [query, setQuery] = useState(initialQ);
    const [type, setType] = useState(initialType);
    const [results, setResults] = useState({ users: [], posts: [] });
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");

    useEffect(() => {
        const q = searchParams.get("q") || "";
        const activeType = searchParams.get("type") || "all";
        setQuery(q);
        setType(activeType);

        if (!q.trim()) {
            setResults({ users: [], posts: [] });
            return;
        }

        let active = true;
        setLoading(true);
        setError("");

        fetch(
            `/api/search?q=${encodeURIComponent(q)}&type=${encodeURIComponent(activeType)}`,
            { credentials: "same-origin" },
        )
            .then(async (res) => {
                const json = await res.json().catch(() => ({}));
                if (!res.ok) {
                    throw new Error(json.error || "Search failed.");
                }
                return json;
            })
            .then((data) => {
                if (active) {
                    setResults({
                        users: data.users || [],
                        posts: data.posts || [],
                    });
                }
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
    }, [searchParams]);

    function handleSearch(event) {
        event.preventDefault();
        const trimmed = query.trim();
        if (!trimmed) {
            setSearchParams({});
            return;
        }
        setSearchParams({ q: trimmed, type });
    }

    function handleTypeChange(nextType) {
        setType(nextType);
        if (query.trim()) {
            setSearchParams({ q: query.trim(), type: nextType });
        }
    }

    async function handleToggleLike(post) {
        if (!currentUser || !apiRequest) return;
        const method = post.isLiked ? "DELETE" : "POST";
        const data = await apiRequest(
            `/api/posts/${encodeURIComponent(post.id)}/like`,
            { method },
        );
        setResults((prev) => ({
            ...prev,
            posts: prev.posts.map((item) =>
                item.id === post.id
                    ? { ...item, isLiked: data.liked, likeCount: data.likeCount }
                    : item,
            ),
        }));
    }

    async function handleDeletePost(postId) {
        if (!apiRequest) return;
        await apiRequest(`/api/posts/${encodeURIComponent(postId)}`, {
            method: "DELETE",
        });
        setResults((prev) => ({
            ...prev,
            posts: prev.posts.filter((item) => item.id !== postId),
        }));
    }

    const activeQ = searchParams.get("q") || "";

    return (
        <main className="page-container">
            <div className="page-header">
                <div>
                    <span className="eyebrow">DISCOVER</span>
                    <h1>Search</h1>
                </div>
            </div>

            <form className="search-bar-form" onSubmit={handleSearch}>
                <div className="input-wrap" style={{ flex: 1 }}>
                    <span className="input-icon">
                        <MagnifyingGlassIcon />
                    </span>
                    <input
                        value={query}
                        onChange={(e) => setQuery(e.target.value)}
                        placeholder="Search @usernames, display names, or text posts..."
                    />
                </div>
                <button type="submit" className="btn-primary">
                    Search
                </button>
            </form>

            <div className="search-tabs">
                {["all", "users", "posts"].map((tab) => (
                    <button
                        key={tab}
                        type="button"
                        className={`nav-pill ${type === tab ? "active" : ""}`}
                        onClick={() => handleTypeChange(tab)}
                    >
                        {tab.charAt(0).toUpperCase() + tab.slice(1)}
                    </button>
                ))}
            </div>

            {error && (
                <div className="notice notice-error" style={{ marginTop: 16 }}>
                    {error}
                </div>
            )}

            {!activeQ ? (
                <div className="private-lock-card" style={{ marginTop: 20 }}>
                    <h3>Search Northstar</h3>
                    <p>Find people by username or display name, or search text posts.</p>
                </div>
            ) : loading ? (
                <div className="settings-card" style={{ marginTop: 20 }}>
                    Searching...
                </div>
            ) : (
                <div className="settings-stack" style={{ marginTop: 20 }}>
                    {(type === "all" || type === "users") &&
                        results.users.length > 0 && (
                            <section className="settings-stack">
                                <span className="eyebrow">USERS</span>
                                <AnimatePresence initial={false}>
                                    {results.users.map((u) => (
                                        <motion.div
                                            key={u.id}
                                            layout
                                            initial={{ opacity: 0, y: 8 }}
                                            animate={{ opacity: 1, y: 0 }}
                                            exit={{ opacity: 0, y: -6 }}
                                            transition={{ duration: 0.18 }}
                                        >
                                            <Link
                                                to={`/user/${u.username}`}
                                                className="settings-card user-result-card"
                                            >
                                                <div className="profile-identity">
                                                    <div className="avatar">
                                                        {u.displayName
                                                            .slice(0, 1)
                                                            .toUpperCase()}
                                                    </div>
                                                    <div>
                                                        <div className="post-display-name">
                                                            {u.displayName}
                                                        </div>
                                                        <div className="post-username">
                                                            @{u.username}
                                                        </div>
                                                        {u.bio && (
                                                            <p className="user-result-bio">
                                                                {u.bio}
                                                            </p>
                                                        )}
                                                    </div>
                                                </div>
                                                <span className="detail-badge">
                                                    {u.isPrivate
                                                        ? "Private"
                                                        : "Public"}
                                                </span>
                                            </Link>
                                        </motion.div>
                                    ))}
                                </AnimatePresence>
                            </section>
                        )}

                    {(type === "all" || type === "posts") &&
                        results.posts.length > 0 && (
                            <section className="settings-stack">
                                <span className="eyebrow">POSTS</span>
                                <AnimatePresence initial={false}>
                                    {results.posts.map((post) => (
                                        <PostCard
                                            key={post.id}
                                            post={post}
                                            onDelete={
                                                currentUser && post.isOwner
                                                    ? handleDeletePost
                                                    : undefined
                                            }
                                            onToggleLike={
                                                currentUser
                                                    ? handleToggleLike
                                                    : undefined
                                            }
                                        />
                                    ))}
                                </AnimatePresence>
                            </section>
                        )}

                    {results.users.length === 0 && results.posts.length === 0 && (
                        <div className="private-lock-card">
                            <h3>No matches found</h3>
                            <p>Try another keyword for &ldquo;{activeQ}&rdquo;.</p>
                        </div>
                    )}
                </div>
            )}
        </main>
    );
}
