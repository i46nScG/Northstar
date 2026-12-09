import { useCallback, useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { LockClosedIcon } from "@radix-ui/react-icons";
import FollowListDialog from "../components/FollowListDialog";
import PostCard from "../components/PostCard";
import { PostSkeleton, ProfileSkeleton } from "../components/Skeletons";

export default function ProfilePage({ currentUser, apiRequest }) {
    const { username } = useParams();
    const [state, setState] = useState({
        loading: true,
        error: "",
        data: null,
    });
    const [posts, setPosts] = useState([]);
    const [replies, setReplies] = useState([]);
    const [activeTab, setActiveTab] = useState("posts");
    const [nextCursor, setNextCursor] = useState(null);
    const [replyNextCursor, setReplyNextCursor] = useState(null);
    const [postsLoading, setPostsLoading] = useState(false);
    const [repliesLoading, setRepliesLoading] = useState(false);
    const [loadingMore, setLoadingMore] = useState(false);
    const [loadingMoreReplies, setLoadingMoreReplies] = useState(false);
    const [followBusy, setFollowBusy] = useState(false);
    const [followListType, setFollowListType] = useState(null);

    const fetchUserPosts = useCallback(
        async (targetUsername, cursor = null, includeReplies = false) => {
            const query = cursor ? `?cursor=${encodeURIComponent(cursor)}&limit=20` : "?limit=20";
            const replyPath = includeReplies ? "/replies" : "";
            const res = await fetch(
                `/api/posts/user/${encodeURIComponent(targetUsername)}${replyPath}${query}`,
                {
                    credentials: "same-origin",
                },
            );
            const json = await res.json().catch(() => ({}));
            if (!res.ok) {
                throw new Error(json.error || "Failed to load posts.");
            }
            return json;
        },
        [],
    );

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
        setReplies([]);
        setActiveTab("posts");
        setNextCursor(null);
        setReplyNextCursor(null);
        setFollowListType(null);

        loadProfileAndPosts()
            .then(async (data) => {
                if (!active) return;
                setState({ loading: false, error: "", data });

                if (data.canViewPosts) {
                    setPostsLoading(true);
                    setRepliesLoading(true);
                    try {
                        const [postData, replyData] = await Promise.all([
                            fetchUserPosts(data.profile.username),
                            fetchUserPosts(data.profile.username, null, true),
                        ]);
                        if (active) {
                            setPosts(postData.posts);
                            setNextCursor(postData.nextCursor);
                            setReplies(replyData.posts);
                            setReplyNextCursor(replyData.nextCursor);
                        }
                    } finally {
                        if (active) {
                            setPostsLoading(false);
                            setRepliesLoading(false);
                        }
                    }
                }
            })
            .catch((err) => {
                if (active) setState({ loading: false, error: err.message, data: null });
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
                !profile.isPrivate ||
                currentUser.role === "ADMIN" ||
                result.status === "ACCEPTED";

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

            if (canViewNow && !state.data.canViewPosts) {
                setPostsLoading(true);
                setRepliesLoading(true);
                try {
                    const [postData, replyData] = await Promise.all([
                        fetchUserPosts(profile.username),
                        fetchUserPosts(profile.username, null, true),
                    ]);
                    setPosts(postData.posts);
                    setNextCursor(postData.nextCursor);
                    setReplies(replyData.posts);
                    setReplyNextCursor(replyData.nextCursor);
                } finally {
                    setPostsLoading(false);
                    setRepliesLoading(false);
                }
            } else if (!canViewNow) {
                setPosts([]);
                setReplies([]);
                setNextCursor(null);
                setReplyNextCursor(null);
            }
        } finally {
            setFollowBusy(false);
        }
    }

    function handleFollowListCountChange(type, count) {
        const countKey = type === "followers" ? "followersCount" : "followingCount";
        setState((prev) =>
            prev.data
                ? {
                      ...prev,
                      data: {
                          ...prev.data,
                          profile: {
                              ...prev.data.profile,
                              [countKey]: count,
                          },
                      },
                  }
                : prev,
        );
    }

    async function handleDeletePost(postId) {
        if (!apiRequest) return;
        await apiRequest(`/api/posts/${encodeURIComponent(postId)}`, {
            method: "DELETE",
        });
        setPosts((prev) => prev.filter((item) => item.id !== postId));
        setReplies((prev) =>
            prev.filter((item) => item.id !== postId && item.replyTo?.id !== postId),
        );
    }

    async function handleEditPost(postId, content) {
        const data = await apiRequest(`/api/posts/${encodeURIComponent(postId)}`, {
            method: "PATCH",
            body: JSON.stringify({ content }),
        });
        setPosts((prev) =>
            prev.map((item) => (item.id === postId ? { ...item, ...data.post } : item)),
        );
        setReplies((prev) =>
            prev.map((item) => (item.id === postId ? { ...item, ...data.post } : item)),
        );
    }

    async function handleToggleLike(post) {
        if (!currentUser || !apiRequest) return;
        const method = post.isLiked ? "DELETE" : "POST";
        const data = await apiRequest(`/api/posts/${encodeURIComponent(post.id)}/like`, { method });
        setPosts((prev) =>
            prev.map((item) =>
                item.id === post.id
                    ? { ...item, isLiked: data.liked, likeCount: data.likeCount }
                    : item,
            ),
        );
        setReplies((prev) =>
            prev.map((item) =>
                item.id === post.id
                    ? { ...item, isLiked: data.liked, likeCount: data.likeCount }
                    : item,
            ),
        );
    }

    async function handleLoadMore(section) {
        const isReplyList = section === "replies";
        const cursor = isReplyList ? replyNextCursor : nextCursor;
        const isLoading = isReplyList ? loadingMoreReplies : loadingMore;
        if (!cursor || isLoading || !state.data) return;

        const setLoading = isReplyList ? setLoadingMoreReplies : setLoadingMore;
        setLoading(true);
        try {
            const postData = await fetchUserPosts(
                state.data.profile.username,
                cursor,
                isReplyList,
            );
            if (isReplyList) {
                setReplies((prev) => [...prev, ...postData.posts]);
                setReplyNextCursor(postData.nextCursor);
            } else {
                setPosts((prev) => [...prev, ...postData.posts]);
                setNextCursor(postData.nextCursor);
            }
        } finally {
            setLoading(false);
        }
    }

    function renderPostColumn({
        title,
        items,
        loading,
        cursor,
        loadingMore,
        section,
        emptyText,
    }) {
        return (
            <section className="profile-posts-column">
                {loading ? (
                    <div
                        className="feed-list skeleton-post-list"
                        role="status"
                        aria-label={`Loading ${title.toLowerCase()}`}
                    >
                        <PostSkeleton />
                    </div>
                ) : (
                    <div className="feed-list">
                        {items.length === 0 ? (
                        <div className="private-lock-card">
                            <h3>{emptyText}</h3>
                            <p>
                                @{profile.username} hasn&apos;t{" "}
                                {section === "replies" ? "replied" : "posted"} yet.
                            </p>
                        </div>
                        ) : (
                            <>
                            {items.map((post) => (
                                <PostCard
                                    key={post.id}
                                    post={post}
                                    onDelete={currentUser ? handleDeletePost : undefined}
                                    onEdit={isOwner ? handleEditPost : undefined}
                                    onToggleLike={currentUser ? handleToggleLike : undefined}
                                />
                            ))}
                            {cursor && (
                                <button
                                    type="button"
                                    className="nav-pill load-more-btn"
                                    onClick={() => handleLoadMore(section)}
                                    disabled={loadingMore}
                                >
                                    {loadingMore ? "Loading..." : `Load more ${title.toLowerCase()}`}
                                </button>
                            )}
                            </>
                        )}
                    </div>
                )}
            </section>
        );
    }

    if (state.loading) {
        return (
            <main className="page-container">
                <ProfileSkeleton />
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
    const isAdminViewer = currentUser?.role === "ADMIN";
    const profileIsAdmin = profile.role === "ADMIN";

    let followLabel = "Follow";
    if (followStatus === "ACCEPTED") followLabel = "Following";
    else if (followStatus === "PENDING") followLabel = "Requested";

    return (
        <main className="page-container">
            <section className="profile-card">
                <div className="profile-top">
                    <div className="profile-identity">
                        <div className={`profile-avatar-lg ${profileIsAdmin ? "avatar-admin" : ""}`}>
                            {profile.displayName.slice(0, 1).toUpperCase()}
                        </div>
                        <div className="profile-names">
                            <h1 className={profileIsAdmin ? "admin-display-name" : ""}>
                                {profile.displayName}
                            </h1>
                            <span>@{profile.username}</span>
                        </div>
                    </div>

                    {isOwner ? (
                        <Link to="/settings" className="nav-pill">
                            Edit profile
                        </Link>
                    ) : (
                        currentUser && (
                            <div className="profile-action-row">
                                {isAdminViewer && (
                                    <Link
                                        to={`/panel?user=${encodeURIComponent(profile.username)}`}
                                        className="nav-pill"
                                    >
                                        Manage in Panel
                                    </Link>
                                )}
                                <button
                                    type="button"
                                    className={followStatus ? "nav-pill" : "btn-primary"}
                                    onClick={handleToggleFollow}
                                    disabled={followBusy}
                                >
                                    {followBusy ? "..." : followLabel}
                                </button>
                            </div>
                        )
                    )}
                </div>

                {profile.bio && <p className="profile-bio">{profile.bio}</p>}

                <div className="profile-meta">
                    <span className="detail-badge">
                        {profile.isPrivate ? "Private account" : "Public account"}
                    </span>
                    {profile.isSuspended && (
                        <span className="detail-badge detail-badge-danger">Suspended</span>
                    )}
                    {isAdminViewer && profile.isPrivate && !isOwner && followStatus !== "ACCEPTED" && (
                        <span className="detail-badge detail-badge-admin">
                            Admin private access
                        </span>
                    )}
                    <div className="profile-stat-group">
                        <button
                            type="button"
                            className="profile-stat-button"
                            onClick={() => setFollowListType("followers")}
                            aria-haspopup="dialog"
                        >
                            <strong>{profile.followersCount ?? 0}</strong> Followers
                        </button>
                        <button
                            type="button"
                            className="profile-stat-button"
                            onClick={() => setFollowListType("following")}
                            aria-haspopup="dialog"
                        >
                            <strong>{profile.followingCount ?? 0}</strong> Following
                        </button>
                    </div>
                    <span className="profile-joined">
                        Joined{" "}
                        {new Date(profile.createdAt).toLocaleDateString(undefined, {
                            month: "long",
                            year: "numeric",
                        })}
                    </span>
                </div>
            </section>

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
                <div className="profile-activity">
                    <div className="profile-tabs" role="group" aria-label="Profile activity">
                        <button
                            type="button"
                            className={`profile-tab ${activeTab === "posts" ? "active" : ""}`}
                            aria-pressed={activeTab === "posts"}
                            onClick={() => setActiveTab("posts")}
                        >
                            Posts
                        </button>
                        <button
                            type="button"
                            className={`profile-tab ${activeTab === "replies" ? "active" : ""}`}
                            aria-pressed={activeTab === "replies"}
                            onClick={() => setActiveTab("replies")}
                        >
                            Replies
                        </button>
                    </div>
                    {activeTab === "posts"
                        ? renderPostColumn({
                              title: "Posts",
                              items: posts,
                              loading: postsLoading,
                              cursor: nextCursor,
                              loadingMore,
                              section: "posts",
                              emptyText: "No posts yet",
                          })
                        : renderPostColumn({
                              title: "Replies",
                              items: replies,
                              loading: repliesLoading,
                              cursor: replyNextCursor,
                              loadingMore: loadingMoreReplies,
                              section: "replies",
                              emptyText: "No replies yet",
                          })}
                </div>
            )}
            {followListType && (
                <FollowListDialog
                    username={profile.username}
                    type={followListType}
                    canManage={isOwner || isAdminViewer}
                    isOwner={isOwner}
                    isAdmin={isAdminViewer}
                    apiRequest={apiRequest}
                    onCountChange={handleFollowListCountChange}
                    onClose={() => setFollowListType(null)}
                />
            )}
        </main>
    );
}
