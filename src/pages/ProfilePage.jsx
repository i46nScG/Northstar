import { useCallback, useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import { LockClosedIcon } from "@radix-ui/react-icons";
import PostCard from "../components/PostCard";

export default function ProfilePage({ currentUser, apiRequest }) {
    const { username } = useParams();
    const [state, setState] = useState({
        loading: true,
        error: "",
        data: null,
    });
    const [posts, setPosts] = useState([]);
    const [nextCursor, setNextCursor] = useState(null);
    const [postsLoading, setPostsLoading] = useState(false);
    const [loadingMore, setLoadingMore] = useState(false);
    const [followBusy, setFollowBusy] = useState(false);

    const fetchUserPosts = useCallback(async (targetUsername, cursor = null) => {
        const query = cursor
            ? `?cursor=${encodeURIComponent(cursor)}&limit=20`
            : "?limit=20";
        const res = await fetch(
            `/api/posts/user/${encodeURIComponent(targetUsername)}${query}`,
            { credentials: "same-origin" },
        );
        const json = await res.json().catch(() => ({}));
        if (!res.ok) {
            throw new Error(json.error || "Failed to load posts.");
        }
        return json;
    }, []);

    const loadProfileAndPosts = useCallback(async () => {
        const res = await fetch(`/api/users/${encodeURIComponent(username)}`, {
            credentials: "same-origin",
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
            throw new Error(data.error || "Failed to load profile.");
        }
        return data;
    }, [username]);

    useEffect(() => {
        let active = true;
        setState({ loading: true, error: "", data: null });
        setPosts([]);
        setNextCursor(null);

        loadProfileAndPosts()
            .then(async (data) => {
                if (!active) return;
                setState({ loading: false, error: "", data });

                if (data.canViewPosts) {
                    setPostsLoading(true);
                    try {
                        const postData = await fetchUserPosts(
                            data.profile.username,
                        );
                        if (active) {
                            setPosts(postData.posts);
                            setNextCursor(postData.nextCursor);
                        }
                    } finally {
                        if (active) setPostsLoading(false);
                    }
                }
            })
            .catch((err) => {
                if (active)
                    setState({ loading: false, error: err.message, data: null });
            });

        return () => {
            active = false;
        };
    }, [loadProfileAndPosts, fetchUserPosts]);

    async function handleToggleFollow() {
        if (!currentUser || !state.data || followBusy) return;
        const { profile, followStatus } = state.data;
        setFollowBusy(true);
        try {
            const method = followStatus ? "DELETE" : "POST";
            const result = await apiRequest(
                `/api/follows/${encodeURIComponent(profile.username)}`,
                { method },
            );

            const canViewNow =
                !profile.isPrivate || result.status === "ACCEPTED";

            setState((prev) => ({
                ...prev,
                data: {
                    ...prev.data,
                    followStatus: result.status,
                    canViewPosts: canViewNow,
                    profile: {
                        ...prev.data.profile,
                        followersCount: result.followersCount,
                    },
                },
            }));

            if (canViewNow && posts.length === 0) {
                const postData = await fetchUserPosts(profile.username);
                setPosts(postData.posts);
                setNextCursor(postData.nextCursor);
            } else if (!canViewNow) {
                setPosts([]);
                setNextCursor(null);
            }
        } finally {
            setFollowBusy(false);
        }
    }

    async function handleDeletePost(postId) {
        if (!apiRequest) return;
        await apiRequest(`/api/posts/${encodeURIComponent(postId)}`, {
            method: "DELETE",
        });
        setPosts((prev) => prev.filter((item) => item.id !== postId));
    }

    async function handleToggleLike(post) {
        if (!currentUser || !apiRequest) return;
        const method = post.isLiked ? "DELETE" : "POST";
        const data = await apiRequest(
            `/api/posts/${encodeURIComponent(post.id)}/like`,
            { method },
        );
        setPosts((prev) =>
            prev.map((item) =>
                item.id === post.id
                    ? { ...item, isLiked: data.liked, likeCount: data.likeCount }
                    : item,
            ),
        );
    }

    async function handleLoadMore() {
        if (!nextCursor || loadingMore || !state.data) return;
        setLoadingMore(true);
        try {
            const postData = await fetchUserPosts(
                state.data.profile.username,
                nextCursor,
            );
            setPosts((prev) => [...prev, ...postData.posts]);
            setNextCursor(postData.nextCursor);
        } finally {
            setLoadingMore(false);
        }
    }

    if (state.loading) {
        return (
            <main className="page-container">
                <div className="settings-card">Loading profile...</div>
            </main>
        );
    }

    if (state.error || !state.data) {
        return (
            <main className="page-container">
                <div className="settings-card">
                    <h2>Profile not found</h2>
                    <p style={{ color: "var(--muted)", fontSize: 13 }}>
                        {state.error || "This user does not exist."}
                    </p>
                </div>
            </main>
        );
    }

    const { profile, isOwner, followStatus, canViewPosts } = state.data;

    let followLabel = "Follow";
    if (followStatus === "ACCEPTED") followLabel = "Following";
    else if (followStatus === "PENDING") followLabel = "Requested";

    return (
        <main className="page-container">
            <motion.section
                className="profile-card"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.24, ease: "easeOut" }}
            >
                <div className="profile-top">
                    <div className="profile-identity">
                        <div className="profile-avatar-lg">
                            {profile.displayName.slice(0, 1).toUpperCase()}
                        </div>
                        <div className="profile-names">
                            <h1>{profile.displayName}</h1>
                            <span>@{profile.username}</span>
                        </div>
                    </div>

                    {isOwner ? (
                        <Link to="/settings" className="nav-pill">
                            Edit profile
                        </Link>
                    ) : (
                        currentUser && (
                            <motion.button
                                type="button"
                                className={
                                    followStatus ? "nav-pill" : "btn-primary"
                                }
                                onClick={handleToggleFollow}
                                disabled={followBusy}
                                whileHover={{ y: -1 }}
                                whileTap={{ scale: 0.96 }}
                            >
                                <AnimatePresence mode="wait" initial={false}>
                                    <motion.span
                                        key={followBusy ? "busy" : followLabel}
                                        initial={{ opacity: 0, y: 4 }}
                                        animate={{ opacity: 1, y: 0 }}
                                        exit={{ opacity: 0, y: -4 }}
                                        transition={{ duration: 0.14 }}
                                    >
                                        {followBusy ? "..." : followLabel}
                                    </motion.span>
                                </AnimatePresence>
                            </motion.button>
                        )
                    )}
                </div>

                {profile.bio && <p className="profile-bio">{profile.bio}</p>}

                <div className="profile-meta">
                    <span className="detail-badge">
                        {profile.isPrivate ? "Private account" : "Public account"}
                    </span>
                    <span>
                        <motion.strong
                            key={profile.followersCount ?? 0}
                            style={{ display: "inline-block" }}
                            initial={{ y: 4, opacity: 0.5 }}
                            animate={{ y: 0, opacity: 1 }}
                            transition={{ duration: 0.16 }}
                        >
                            {profile.followersCount ?? 0}
                        </motion.strong>{" "}
                        Followers
                    </span>
                    <span>
                        <strong>{profile.followingCount ?? 0}</strong> Following
                    </span>
                    <span>
                        Joined{" "}
                        {new Date(profile.createdAt).toLocaleDateString(
                            undefined,
                            { month: "long", year: "numeric" },
                        )}
                    </span>
                </div>
            </motion.section>

            {!canViewPosts ? (
                <section className="private-lock-card">
                    <LockClosedIcon width={24} height={24} />
                    <h3>This account is private</h3>
                    <p>
                        {followStatus === "PENDING"
                            ? `Your follow request to @${profile.username} is pending approval.`
                            : `Follow @${profile.username} to see their posts once approved.`}
                    </p>
                </section>
            ) : (
                <section className="feed-list">
                    {postsLoading ? (
                        <div className="settings-card">Loading posts...</div>
                    ) : posts.length === 0 ? (
                        <div className="private-lock-card">
                            <h3>No posts yet</h3>
                            <p>
                                @{profile.username} hasn&apos;t posted anything
                                yet.
                            </p>
                        </div>
                    ) : (
                        <>
                            <AnimatePresence initial={false}>
                                {posts.map((post) => (
                                    <PostCard
                                        key={post.id}
                                        post={post}
                                        onDelete={
                                            isOwner ? handleDeletePost : undefined
                                        }
                                        onToggleLike={
                                            currentUser
                                                ? handleToggleLike
                                                : undefined
                                        }
                                    />
                                ))}
                            </AnimatePresence>
                            {nextCursor && (
                                <button
                                    type="button"
                                    className="nav-pill load-more-btn"
                                    onClick={handleLoadMore}
                                    disabled={loadingMore}
                                >
                                    {loadingMore
                                        ? "Loading..."
                                        : "Load more posts"}
                                </button>
                            )}
                        </>
                    )}
                </section>
            )}
        </main>
    );
}
