import { useCallback, useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { LockClosedIcon } from "@radix-ui/react-icons";
import FollowListDialog from "../components/FollowListDialog";
import PostCard from "../components/PostCard";
import { PostSkeleton, ProfileSkeleton } from "../components/Skeletons";
import { apiRequest as fetchApi } from "../utils/api";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "../components/ui/tabs";
import { Button } from "../components/ui/button";
import { pageContainerClassName } from "../lib/layout";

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
            return fetchApi(
                `/api/posts/user/${encodeURIComponent(targetUsername)}${replyPath}${query}`,
                {
                    fallbackError: "Failed to load posts.",
                },
            );
        },
        [],
    );

    const loadProfileAndPosts = useCallback(async () => {
        return fetchApi(`/api/users/${encodeURIComponent(username)}`, {
            fallbackError: "Failed to load profile.",
        });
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
                                <Button
                                    type="button"
                                    variant="secondary"
                                    className="mt-[6px] self-center"
                                    onClick={() => handleLoadMore(section)}
                                    disabled={loadingMore}
                                >
                                    {loadingMore ? "Loading..." : `Load more ${title.toLowerCase()}`}
                                </Button>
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
            <main className={pageContainerClassName}>
                <ProfileSkeleton />
            </main>
        );
    }

    if (state.error || !state.data) {
        return (
            <main className={pageContainerClassName}>
                <div className="settings-card">
                    <h2>Profile not found</h2>
                    <p className="text-[13px] text-muted-foreground">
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
        <main className={pageContainerClassName}>
            <section className="mb-5 rounded-[14px] border border-border bg-card p-7 max-[701px]:p-[18px_16px]">
                <div className="flex min-w-0 items-start justify-between gap-4 max-[701px]:flex-wrap max-[701px]:items-center">
                    <div className="profile-identity">
                        <div
                            className={`grid size-16 shrink-0 place-items-center rounded-2xl border border-border bg-muted font-[Manrope,sans-serif] text-[26px] font-extrabold text-primary max-[421px]:size-[54px] max-[421px]:text-[22px] ${profileIsAdmin ? "avatar-admin" : ""}`}
                        >
                            {profile.displayName.slice(0, 1).toUpperCase()}
                        </div>
                        <div className="min-w-0 [overflow-wrap:anywhere]">
                            <h1
                                className={`m-0 font-[Manrope,sans-serif] text-[22px] text-foreground max-[421px]:text-[19px] ${profileIsAdmin ? "admin-display-name" : ""}`}
                            >
                                {profile.displayName}
                            </h1>
                            <span className="text-[13px] text-muted-foreground">
                                @{profile.username}
                            </span>
                        </div>
                    </div>

                    {isOwner ? (
                        <Button
                            asChild
                            variant="secondary"
                            className="shrink-0 whitespace-nowrap max-[701px]:ml-auto"
                        >
                            <Link to="/settings">
                                Edit profile
                            </Link>
                        </Button>
                    ) : (
                        currentUser && (
                            <div className="profile-action-row">
                                {isAdminViewer && (
                                    <Button asChild variant="secondary">
                                        <Link to={`/panel?user=${encodeURIComponent(profile.username)}`}>
                                            Manage in Panel
                                        </Link>
                                    </Button>
                                )}
                                <Button
                                    type="button"
                                    variant={followStatus ? "secondary" : "default"}
                                    onClick={handleToggleFollow}
                                    disabled={followBusy}
                                >
                                    {followBusy ? "..." : followLabel}
                                </Button>
                            </div>
                        )
                    )}
                </div>

                {profile.bio && (
                    <p className="mt-[18px] whitespace-pre-wrap text-sm leading-[1.6] text-ink-soft">
                        {profile.bio}
                    </p>
                )}

                <div className="mt-4 flex flex-wrap items-center gap-x-[14px] gap-y-[10px] text-xs text-muted-foreground max-[701px]:items-start">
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
                    <div className="flex flex-wrap items-center gap-x-[14px] gap-y-2">
                        <button
                            type="button"
                            className="whitespace-nowrap bg-transparent p-0 text-inherit hover:text-primary hover:underline focus-visible:rounded-sm focus-visible:outline-2 focus-visible:outline-primary focus-visible:outline-offset-[3px]"
                            onClick={() => setFollowListType("followers")}
                            aria-haspopup="dialog"
                        >
                            <strong>{profile.followersCount ?? 0}</strong> Followers
                        </button>
                        <button
                            type="button"
                            className="whitespace-nowrap bg-transparent p-0 text-inherit hover:text-primary hover:underline focus-visible:rounded-sm focus-visible:outline-2 focus-visible:outline-primary focus-visible:outline-offset-[3px]"
                            onClick={() => setFollowListType("following")}
                            aria-haspopup="dialog"
                        >
                            <strong>{profile.followingCount ?? 0}</strong> Following
                        </button>
                    </div>
                    <span className="ml-auto max-[701px]:basis-full max-[701px]:ml-0">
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
                <div className="mt-5">
                    <Tabs value={activeTab} onValueChange={setActiveTab}>
                        <TabsList
                            className="flex h-auto w-full justify-stretch overflow-x-auto rounded-none border-b border-border bg-transparent p-0"
                            aria-label="Profile activity"
                        >
                            <TabsTrigger
                                value="posts"
                                className="relative min-w-max flex-1 rounded-none bg-transparent px-4 py-[14px] text-sm font-semibold text-muted-foreground shadow-none after:absolute after:inset-x-0 after:bottom-0 after:border-b-2 after:border-transparent hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-primary/40 data-[state=active]:!bg-transparent data-[state=active]:!text-foreground data-[state=active]:!shadow-none data-[state=active]:after:border-primary"
                            >
                                Posts
                            </TabsTrigger>
                            <TabsTrigger
                                value="replies"
                                className="relative min-w-max flex-1 rounded-none bg-transparent px-4 py-[14px] text-sm font-semibold text-muted-foreground shadow-none after:absolute after:inset-x-0 after:bottom-0 after:border-b-2 after:border-transparent hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-primary/40 data-[state=active]:!bg-transparent data-[state=active]:!text-foreground data-[state=active]:!shadow-none data-[state=active]:after:border-primary"
                            >
                                Replies
                            </TabsTrigger>
                        </TabsList>
                        <TabsContent value="posts">
                            {renderPostColumn({
                                title: "Posts",
                                items: posts,
                                loading: postsLoading,
                                cursor: nextCursor,
                                loadingMore,
                                section: "posts",
                                emptyText: "No posts yet",
                            })}
                        </TabsContent>
                        <TabsContent value="replies">
                            {renderPostColumn({
                                title: "Replies",
                                items: replies,
                                loading: repliesLoading,
                                cursor: replyNextCursor,
                                loadingMore: loadingMoreReplies,
                                section: "replies",
                                emptyText: "No replies yet",
                            })}
                        </TabsContent>
                    </Tabs>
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
