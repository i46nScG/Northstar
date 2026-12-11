import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { MagnifyingGlassIcon } from "@radix-ui/react-icons";
import PostCard from "../components/PostCard";
import { SearchSkeleton } from "../components/Skeletons";
import { apiRequest as fetchApi } from "../utils/api";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import {
    pageContainerClassName,
    pageHeaderClassName,
    pageTitleClassName,
} from "../lib/layout";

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

        fetchApi(`/api/search?q=${encodeURIComponent(q)}&type=${encodeURIComponent(activeType)}`, {
            fallbackError: "Search failed.",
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
        const data = await apiRequest(`/api/posts/${encodeURIComponent(post.id)}/like`, { method });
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

    async function handleEditPost(postId, content) {
        const data = await apiRequest(`/api/posts/${encodeURIComponent(postId)}`, {
            method: "PATCH",
            body: JSON.stringify({ content }),
        });
        setResults((prev) => ({
            ...prev,
            posts: prev.posts.map((item) =>
                item.id === postId ? { ...item, ...data.post } : item,
            ),
        }));
    }

    const activeQ = searchParams.get("q") || "";

    return (
        <main className={pageContainerClassName}>
            <div className={pageHeaderClassName}>
                <div>
                    <span className="eyebrow">DISCOVER</span>
                    <h1 className={pageTitleClassName}>Search</h1>
                </div>
            </div>

            <form
                className="flex items-center gap-2.5 max-[701px]:flex-wrap"
                onSubmit={handleSearch}
            >
                <div className="input-wrap min-w-0 flex-1 max-[701px]:basis-full">
                    <span className="input-icon">
                        <MagnifyingGlassIcon />
                    </span>
                    <Input
                        className="search-input"
                        value={query}
                        onChange={(e) => setQuery(e.target.value)}
                        placeholder="Search @usernames, display names, or text posts..."
                    />
                </div>
                <Button
                    type="submit"
                    className="shrink-0 max-[701px]:w-full max-[701px]:justify-center"
                >
                    Search
                </Button>
            </form>

            <div className="mt-[14px] flex flex-wrap items-center gap-2" role="group" aria-label="Search result type">
                {["all", "users", "posts"].map((tab) => (
                    <Button
                        key={tab}
                        type="button"
                        size="sm"
                        variant={type === tab ? "default" : "secondary"}
                        aria-pressed={type === tab}
                        onClick={() => handleTypeChange(tab)}
                    >
                        {tab.charAt(0).toUpperCase() + tab.slice(1)}
                    </Button>
                ))}
            </div>

            {error && (
                <div className="notice notice-error !mt-4">
                    {error}
                </div>
            )}

            {!activeQ ? (
                <div className="private-lock-card mt-5">
                    <h3>Search Northstar</h3>
                    <p>Find people by username or display name, or search text posts.</p>
                </div>
            ) : loading ? (
                <SearchSkeleton type={type} />
            ) : (
                <div className="settings-stack mt-5">
                    {(type === "all" || type === "users") && results.users.length > 0 && (
                        <section className="settings-stack">
                            <span className="eyebrow">USERS</span>
                            {results.users.map((u) => (
                                <Link
                                    key={u.id}
                                    to={`/user/${u.username}`}
                                    className="settings-card flex items-center justify-between gap-[14px] text-inherit no-underline hover:border-primary max-[701px]:items-start"
                                >
                                    <div className="profile-identity">
                                        <div className="avatar">
                                            {u.displayName.slice(0, 1).toUpperCase()}
                                        </div>
                                        <div>
                                            <div className="post-display-name">
                                                {u.displayName}
                                            </div>
                                            <div className="post-username">
                                                @{u.username}
                                            </div>
                                            {u.bio && (
                                                <p className="mt-1.5 text-[13px] text-ink-soft">
                                                    {u.bio}
                                                </p>
                                            )}
                                        </div>
                                    </div>
                                    <span className="detail-badge">
                                        {u.isPrivate ? "Private" : "Public"}
                                    </span>
                                </Link>
                            ))}
                        </section>
                    )}

                    {(type === "all" || type === "posts") && results.posts.length > 0 && (
                        <section className="settings-stack">
                            <span className="eyebrow">POSTS</span>
                            {results.posts.map((post) => (
                                <PostCard
                                    key={post.id}
                                    post={post}
                                    onDelete={currentUser ? handleDeletePost : undefined}
                                    onEdit={
                                        currentUser && post.isOwner
                                            ? handleEditPost
                                            : undefined
                                    }
                                    onToggleLike={currentUser ? handleToggleLike : undefined}
                                />
                            ))}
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
