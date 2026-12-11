import { useCallback, useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import {
    Area,
    AreaChart,
    Bar,
    BarChart,
    CartesianGrid,
    Cell,
    Pie,
    PieChart,
    ResponsiveContainer,
    Tooltip,
    XAxis,
    YAxis,
} from "recharts";
import {
    Activity,
    Ban,
    CheckCircle2,
    ExternalLink,
    Heart,
    Lock,
    MessageSquare,
    RefreshCw,
    Search,
    ShieldCheck,
    ShieldOff,
    Trash2,
    UserCheck,
    Users,
} from "lucide-react";
import {
    AdminConnectionsSkeleton,
    AdminOverviewSkeleton,
    AdminUsersSkeleton,
    PostSkeleton,
} from "../components/Skeletons";
import { apiRequest as fetchApi } from "../utils/api";
import { Button } from "../components/ui/button";
import {
    pageContainerClassName,
    pageHeaderClassName,
    pageTitleClassName,
} from "../lib/layout";
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from "../components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "../components/ui/tabs";

const CHART_COLORS = {
    posts: "#3268dc",
    replies: "#10b981",
    likes: "#f43f5e",
    users: "#8b5cf6",
    public: "#3268dc",
    private: "#f59e0b",
};

function formatShortDate(dateString) {
    return new Date(dateString).toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
    });
}

function ChartTooltip({ active, payload, label }) {
    if (!active || !payload?.length) return null;

    return (
        <div className="admin-chart-tooltip">
            <div className="admin-chart-tooltip-label">{label}</div>
            {payload.map((entry) => (
                <div key={entry.dataKey} className="admin-chart-tooltip-row">
                    <span
                        className="admin-chart-dot"
                        style={{ backgroundColor: entry.color }}
                    />
                    <span>{entry.name}</span>
                    <strong>{entry.value}</strong>
                </div>
            ))}
        </div>
    );
}

function ConfirmDialog({
    open,
    title,
    description,
    confirmLabel,
    danger = false,
    busy = false,
    error = "",
    onConfirm,
    onClose,
}) {
    if (!open) return null;

    return (
        <Dialog open onOpenChange={(nextOpen) => !nextOpen && !busy && onClose()}>
            <DialogContent
                className="admin-modal-dialog"
                showCloseButton={!busy}
                onEscapeKeyDown={(event) => busy && event.preventDefault()}
                onInteractOutside={(event) => busy && event.preventDefault()}
            >
                <div className="admin-confirm-body">
                    <DialogHeader>
                        <DialogTitle>{title}</DialogTitle>
                    </DialogHeader>
                    <DialogDescription className="mt-2">{description}</DialogDescription>
                    {error && (
                        <div className="notice notice-error" role="alert">
                            {error}
                        </div>
                    )}
                    <DialogFooter className="mt-[22px] flex-row justify-end gap-[10px]">
                        <Button
                            type="button"
                            variant="secondary"
                            autoFocus
                            onClick={onClose}
                            disabled={busy}
                        >
                            Cancel
                        </Button>
                        <Button
                            type="button"
                            variant={danger ? "destructive" : "default"}
                            onClick={onConfirm}
                            disabled={busy}
                        >
                            {busy ? "Processing..." : confirmLabel}
                        </Button>
                    </DialogFooter>
                </div>
            </DialogContent>
        </Dialog>
    );
}

function UserConnectionsDialog({
    userId,
    apiRequest,
    onClose,
    onConnectionsUpdated,
}) {
    const [detail, setDetail] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [activeSection, setActiveSection] = useState("followers");
    const [busyFollowId, setBusyFollowId] = useState("");

    useEffect(() => {
        let active = true;
        setLoading(true);
        setError("");

        fetchApi(`/api/admin/users/${encodeURIComponent(userId)}`, {
            fallbackError: "Failed to load user details.",
        })
            .then((data) => {
                if (active) setDetail(data);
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
    }, [userId]);

    async function handleRemoveFollow(followId, section) {
        if (busyFollowId) return;
        setBusyFollowId(followId);
        setError("");
        try {
            await apiRequest(`/api/admin/follows/${encodeURIComponent(followId)}`, {
                method: "DELETE",
            });
            setDetail((prev) => {
                if (!prev) return prev;
                const nextFollowers =
                    section === "followers"
                        ? prev.followers.filter((item) => item.followId !== followId)
                        : prev.followers;
                const nextFollowing =
                    section === "following"
                        ? prev.following.filter((item) => item.followId !== followId)
                        : prev.following;
                const nextPending =
                    section === "pending"
                        ? prev.pendingRequests.filter((item) => item.followId !== followId)
                        : prev.pendingRequests;

                return {
                    ...prev,
                    user: {
                        ...prev.user,
                        followersCount: nextFollowers.length,
                        followingCount: nextFollowing.length,
                        pendingRequestsCount: nextPending.length,
                    },
                    followers: nextFollowers,
                    following: nextFollowing,
                    pendingRequests: nextPending,
                };
            });
            onConnectionsUpdated?.();
        } catch (err) {
            setError(err.message);
        } finally {
            setBusyFollowId("");
        }
    }

    const listMap = {
        followers: detail?.followers ?? [],
        following: detail?.following ?? [],
        pending: detail?.pendingRequests ?? [],
    };

    return (
        <Dialog open onOpenChange={(open) => !open && onClose()}>
            <DialogContent className="follow-list-dialog admin-connections-dialog flex flex-col">
                <DialogHeader className="follow-list-header !pr-12">
                    <DialogTitle>
                        {detail ? `Connections · @${detail.user.username}` : "User Connections"}
                    </DialogTitle>
                </DialogHeader>

                <div className="follow-list-body">
                    {error && (
                        <div className="notice notice-error follow-list-error" role="alert">
                            {error}
                        </div>
                    )}

                    {loading ? (
                        <AdminConnectionsSkeleton />
                    ) : detail ? (
                        <Tabs value={activeSection} onValueChange={setActiveSection}>
                            <TabsList
                                className="my-2 flex h-auto flex-wrap items-center gap-2 bg-transparent p-0"
                                aria-label="Connection type"
                            >
                                <TabsTrigger
                                    value="followers"
                                    className={`nav-pill ${activeSection === "followers" ? "active" : ""}`}
                                >
                                    Followers ({detail.followers.length})
                                </TabsTrigger>
                                <TabsTrigger
                                    value="following"
                                    className={`nav-pill ${activeSection === "following" ? "active" : ""}`}
                                >
                                    Following ({detail.following.length})
                                </TabsTrigger>
                                <TabsTrigger
                                    value="pending"
                                    className={`nav-pill ${activeSection === "pending" ? "active" : ""}`}
                                >
                                    Pending ({detail.pendingRequests.length})
                                </TabsTrigger>
                            </TabsList>
                            {Object.entries(listMap).map(([section, items]) => (
                                <TabsContent key={section} value={section}>
                                    {items.length === 0 ? (
                                        <p className="follow-list-status">
                                            {section === "followers"
                                                ? "No followers found."
                                                : section === "following"
                                                  ? "Not following anyone."
                                                  : "No pending follow requests."}
                                        </p>
                                    ) : (
                                        <ul className="follow-list-items">
                                            {items.map((person) => (
                                                <li
                                                    key={person.followId}
                                                    className="follow-list-row"
                                                >
                                                    <Link
                                                        to={`/user/${encodeURIComponent(person.username)}`}
                                                        className="follow-list-person"
                                                        onClick={onClose}
                                                    >
                                                        <span className="avatar" aria-hidden="true">
                                                            {person.displayName
                                                                .slice(0, 1)
                                                                .toUpperCase()}
                                                        </span>
                                                        <span className="follow-list-person-copy">
                                                            <strong>{person.displayName}</strong>
                                                            <small>@{person.username}</small>
                                                        </span>
                                                    </Link>
                                                    <Button
                                                        type="button"
                                                        variant="destructive"
                                                        size="sm"
                                                        disabled={Boolean(busyFollowId)}
                                                        onClick={() =>
                                                            handleRemoveFollow(
                                                                person.followId,
                                                                section,
                                                            )
                                                        }
                                                    >
                                                        {busyFollowId === person.followId
                                                            ? "Removing..."
                                                            : "Remove"}
                                                    </Button>
                                                </li>
                                            ))}
                                        </ul>
                                    )}
                                </TabsContent>
                            ))}
                        </Tabs>
                    ) : null}
                </div>
            </DialogContent>
        </Dialog>
    );
}

export default function AdminPanelPage({ user, apiRequest }) {
    const [searchParams, setSearchParams] = useSearchParams();
    const initialUserParam = searchParams.get("user") || "";

    const [activeTab, setActiveTab] = useState(initialUserParam ? "users" : "overview");
    const [days, setDays] = useState(14);
    const [stats, setStats] = useState(null);
    const [statsLoading, setStatsLoading] = useState(true);
    const [statsError, setStatsError] = useState("");

    // Users state
    const [userQuery, setUserQuery] = useState(initialUserParam);
    const [appliedUserQuery, setAppliedUserQuery] = useState(initialUserParam);
    const [userFilter, setUserFilter] = useState("all");
    const [userPage, setUserPage] = useState(1);
    const [usersData, setUsersData] = useState({ users: [], total: 0, page: 1, totalPages: 1 });
    const [usersLoading, setUsersLoading] = useState(false);
    const [usersError, setUsersError] = useState("");
    const [inspectUserId, setInspectUserId] = useState("");

    // Posts state
    const [postQuery, setPostQuery] = useState("");
    const [appliedPostQuery, setAppliedPostQuery] = useState("");
    const [postTypeFilter, setPostTypeFilter] = useState("all");
    const [postPage, setPostPage] = useState(1);
    const [postsData, setPostsData] = useState({ posts: [], total: 0, page: 1, totalPages: 1 });
    const [postsLoading, setPostsLoading] = useState(false);
    const [postsError, setPostsError] = useState("");

    // Action banner & confirmation dialog
    const [actionNotice, setActionNotice] = useState("");
    const [confirmState, setConfirmState] = useState(null);
    const [confirmBusy, setConfirmBusy] = useState(false);
    const [confirmError, setConfirmError] = useState("");

    const loadStats = useCallback(async () => {
        setStatsLoading(true);
        setStatsError("");
        try {
            const data = await fetchApi(`/api/admin/stats?days=${days}`, {
                fallbackError: "Failed to load statistics.",
            });
            setStats(data);
        } catch (err) {
            setStatsError(err.message);
        } finally {
            setStatsLoading(false);
        }
    }, [days]);

    const loadUsers = useCallback(async () => {
        setUsersLoading(true);
        setUsersError("");
        try {
            const params = new URLSearchParams({
                q: appliedUserQuery,
                filter: userFilter,
                page: String(userPage),
                limit: "12",
            });
            const data = await fetchApi(`/api/admin/users?${params}`, {
                fallbackError: "Failed to load users.",
            });
            setUsersData(data);
        } catch (err) {
            setUsersError(err.message);
        } finally {
            setUsersLoading(false);
        }
    }, [appliedUserQuery, userFilter, userPage]);

    const loadPosts = useCallback(async () => {
        setPostsLoading(true);
        setPostsError("");
        try {
            const params = new URLSearchParams({
                q: appliedPostQuery,
                type: postTypeFilter,
                page: String(postPage),
                limit: "12",
            });
            const data = await fetchApi(`/api/admin/posts?${params}`, {
                fallbackError: "Failed to load posts.",
            });
            setPostsData(data);
        } catch (err) {
            setPostsError(err.message);
        } finally {
            setPostsLoading(false);
        }
    }, [appliedPostQuery, postTypeFilter, postPage]);

    useEffect(() => {
        if (activeTab === "overview") {
            loadStats();
        } else if (activeTab === "users") {
            loadUsers();
        } else if (activeTab === "posts") {
            loadPosts();
        }
    }, [activeTab, loadStats, loadUsers, loadPosts]);

    useEffect(() => {
        const paramUser = searchParams.get("user");
        if (paramUser) {
            setActiveTab("users");
            setUserQuery(paramUser);
            setAppliedUserQuery(paramUser);
            setUserPage(1);
        }
    }, [searchParams]);

    function handleRefreshActiveTab() {
        setActionNotice("");
        if (activeTab === "overview") loadStats();
        else if (activeTab === "users") loadUsers();
        else loadPosts();
    }

    function handleUserSearchSubmit(event) {
        event.preventDefault();
        setUserPage(1);
        setAppliedUserQuery(userQuery.trim());
        if (searchParams.has("user")) {
            setSearchParams({});
        }
    }

    function handlePostSearchSubmit(event) {
        event.preventDefault();
        setPostPage(1);
        setAppliedPostQuery(postQuery.trim());
    }

    async function executeConfirmedAction() {
        if (!confirmState || confirmBusy) return;
        setConfirmBusy(true);
        setConfirmError("");

        try {
            let result;
            if (confirmState.type === "role") {
                result = await apiRequest(
                    `/api/admin/users/${encodeURIComponent(confirmState.target.id)}/role`,
                    {
                        method: "PATCH",
                        body: JSON.stringify({ role: confirmState.nextRole }),
                    },
                );
                setUsersData((prev) => ({
                    ...prev,
                    users: prev.users.map((u) =>
                        u.id === confirmState.target.id
                            ? { ...u, role: result.user.role }
                            : u,
                    ),
                }));
                loadStats();
            } else if (confirmState.type === "suspend") {
                result = await apiRequest(
                    `/api/admin/users/${encodeURIComponent(confirmState.target.id)}/suspend`,
                    {
                        method: "PATCH",
                        body: JSON.stringify({ isSuspended: confirmState.nextSuspended }),
                    },
                );
                setUsersData((prev) => ({
                    ...prev,
                    users: prev.users.map((u) =>
                        u.id === confirmState.target.id
                            ? { ...u, isSuspended: result.user.isSuspended }
                            : u,
                    ),
                }));
                loadStats();
            } else if (confirmState.type === "deleteUser") {
                result = await apiRequest(
                    `/api/admin/users/${encodeURIComponent(confirmState.target.id)}`,
                    { method: "DELETE" },
                );
                loadUsers();
                loadStats();
            } else if (confirmState.type === "deletePost") {
                result = await apiRequest(
                    `/api/admin/posts/${encodeURIComponent(confirmState.target.id)}`,
                    { method: "DELETE" },
                );
                loadPosts();
                loadStats();
            }

            setActionNotice(result?.message || "Action completed.");
            setConfirmState(null);
        } catch (err) {
            setConfirmError(err.message);
        } finally {
            setConfirmBusy(false);
        }
    }

    return (
        <main className={`${pageContainerClassName} admin-panel-page`}>
            <div className={`${pageHeaderClassName} !mb-[18px]`}>
                <div>
                    <h1 className={pageTitleClassName}>Panel</h1>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                    {activeTab === "overview" && (
                        <div
                            className="inline-flex items-center gap-1.5"
                            role="group"
                            aria-label="Time range"
                        >
                            {[7, 14, 30].map((d) => (
                                <button
                                    key={d}
                                    type="button"
                                    className={`nav-pill ${days === d ? "active" : ""}`}
                                    onClick={() => setDays(d)}
                                >
                                    {d}D
                                </button>
                            ))}
                        </div>
                    )}
                    <button
                        type="button"
                        className="nav-pill"
                        onClick={handleRefreshActiveTab}
                        aria-label="Refresh panel data"
                    >
                        <RefreshCw size={14} aria-hidden="true" />
                        <span>Refresh</span>
                    </button>
                </div>
            </div>

            {actionNotice && (
                <div
                    className="notice notice-success mb-4 flex items-center gap-2"
                    role="status"
                >
                    <CheckCircle2 size={16} aria-hidden="true" />
                    <span>{actionNotice}</span>
                </div>
            )}

            <div
                className="profile-tabs mb-5"
                role="tablist"
                aria-label="Admin sections"
            >
                <button
                    type="button"
                    role="tab"
                    id="admin-tab-overview"
                    aria-selected={activeTab === "overview"}
                    className={`profile-tab ${activeTab === "overview" ? "active" : ""}`}
                    onClick={() => setActiveTab("overview")}
                >
                    Overview
                </button>
                <button
                    type="button"
                    role="tab"
                    id="admin-tab-users"
                    aria-selected={activeTab === "users"}
                    className={`profile-tab ${activeTab === "users" ? "active" : ""}`}
                    onClick={() => setActiveTab("users")}
                >
                    Users
                </button>
                <button
                    type="button"
                    role="tab"
                    id="admin-tab-posts"
                    aria-selected={activeTab === "posts"}
                    className={`profile-tab ${activeTab === "posts" ? "active" : ""}`}
                    onClick={() => setActiveTab("posts")}
                >
                    Posts &amp; Replies
                </button>
            </div>

            {activeTab === "overview" && (
                <section
                    role="tabpanel"
                    aria-labelledby="admin-tab-overview"
                    className="min-w-0"
                >
                    {statsError && (
                        <div className="notice notice-error" role="alert">
                            {statsError}
                        </div>
                    )}

                    {statsLoading && !stats ? (
                        <AdminOverviewSkeleton />
                    ) : stats ? (
                        <div className="admin-overview-stack flex flex-col gap-4">
                            <div className="grid grid-cols-4 gap-3 max-[781px]:grid-cols-2 max-[521px]:grid-cols-1">
                                <article className="settings-card flex flex-col gap-1.5 px-[18px] py-4">
                                    <div className="flex items-center justify-between gap-2 text-muted-foreground text-[11px] font-bold tracking-[0.4px] uppercase">
                                        <span>Total Users</span>
                                        <Users size={16} aria-hidden="true" />
                                    </div>
                                    <strong className="text-foreground font-[Manrope,sans-serif] text-[26px] font-extrabold tracking-[-0.8px] leading-[1.15]">
                                        {stats.summary.totalUsers}
                                    </strong>
                                    <span className="text-muted-foreground text-[11px] leading-[1.4]">
                                        +{stats.summary.newUsersLast7d} in last 7 days
                                    </span>
                                </article>

                                <article className="settings-card flex flex-col gap-1.5 px-[18px] py-4">
                                    <div className="flex items-center justify-between gap-2 text-muted-foreground text-[11px] font-bold tracking-[0.4px] uppercase">
                                        <span>Posts &amp; Replies</span>
                                        <MessageSquare size={16} aria-hidden="true" />
                                    </div>
                                    <strong className="text-foreground font-[Manrope,sans-serif] text-[26px] font-extrabold tracking-[-0.8px] leading-[1.15]">
                                        {stats.summary.totalPosts + stats.summary.totalReplies}
                                    </strong>
                                    <span className="text-muted-foreground text-[11px] leading-[1.4]">
                                        {stats.summary.totalPosts} posts · {stats.summary.totalReplies} replies
                                    </span>
                                </article>

                                <article className="settings-card flex flex-col gap-1.5 px-[18px] py-4">
                                    <div className="flex items-center justify-between gap-2 text-muted-foreground text-[11px] font-bold tracking-[0.4px] uppercase">
                                        <span>Engagement</span>
                                        <Heart size={16} aria-hidden="true" />
                                    </div>
                                    <strong className="text-foreground font-[Manrope,sans-serif] text-[26px] font-extrabold tracking-[-0.8px] leading-[1.15]">
                                        {stats.summary.totalLikes + stats.summary.totalFollows}
                                    </strong>
                                    <span className="text-muted-foreground text-[11px] leading-[1.4]">
                                        {stats.summary.totalLikes} likes · {stats.summary.totalFollows} follows
                                    </span>
                                </article>

                                <article className="settings-card flex flex-col gap-1.5 px-[18px] py-4">
                                    <div className="flex items-center justify-between gap-2 text-muted-foreground text-[11px] font-bold tracking-[0.4px] uppercase">
                                        <span>Safety &amp; Roles</span>
                                        <ShieldCheck size={16} aria-hidden="true" />
                                    </div>
                                    <strong className="text-foreground font-[Manrope,sans-serif] text-[26px] font-extrabold tracking-[-0.8px] leading-[1.15]">
                                        {stats.summary.adminUsers}
                                        <small className="text-muted-foreground text-[13px] font-semibold">
                                            {" "}
                                            admins
                                        </small>
                                    </strong>
                                    <span className="text-muted-foreground text-[11px] leading-[1.4]">
                                        {stats.summary.privateUsers} private · {stats.summary.suspendedUsers} suspended
                                    </span>
                                </article>
                            </div>

                            <article className="settings-card admin-chart-card">
                                <div className="admin-chart-header">
                                    <div>
                                        <h2>Platform Activity ({days} Days)</h2>
                                        <p>Daily posts, replies, likes, and new user signups</p>
                                    </div>
                                    <div className="admin-chart-legend" aria-hidden="true">
                                        <span>
                                            <i style={{ background: CHART_COLORS.posts }} /> Posts
                                        </span>
                                        <span>
                                            <i style={{ background: CHART_COLORS.replies }} /> Replies
                                        </span>
                                        <span>
                                            <i style={{ background: CHART_COLORS.likes }} /> Likes
                                        </span>
                                        <span>
                                            <i style={{ background: CHART_COLORS.users }} /> Users
                                        </span>
                                    </div>
                                </div>

                                <div className="admin-chart-box">
                                    <ResponsiveContainer width="100%" height={260}>
                                        <AreaChart
                                            data={stats.dailyActivity}
                                            margin={{ top: 10, right: 12, left: -18, bottom: 0 }}
                                        >
                                            <defs>
                                                <linearGradient id="gradPosts" x1="0" y1="0" x2="0" y2="1">
                                                    <stop offset="5%" stopColor={CHART_COLORS.posts} stopOpacity={0.28} />
                                                    <stop offset="95%" stopColor={CHART_COLORS.posts} stopOpacity={0} />
                                                </linearGradient>
                                                <linearGradient id="gradReplies" x1="0" y1="0" x2="0" y2="1">
                                                    <stop offset="5%" stopColor={CHART_COLORS.replies} stopOpacity={0.24} />
                                                    <stop offset="95%" stopColor={CHART_COLORS.replies} stopOpacity={0} />
                                                </linearGradient>
                                                <linearGradient id="gradLikes" x1="0" y1="0" x2="0" y2="1">
                                                    <stop offset="5%" stopColor={CHART_COLORS.likes} stopOpacity={0.22} />
                                                    <stop offset="95%" stopColor={CHART_COLORS.likes} stopOpacity={0} />
                                                </linearGradient>
                                            </defs>
                                            <CartesianGrid
                                                strokeDasharray="3 3"
                                                vertical={false}
                                                stroke="var(--line)"
                                            />
                                            <XAxis
                                                dataKey="label"
                                                tick={{ fill: "var(--muted)", fontSize: 11 }}
                                                axisLine={false}
                                                tickLine={false}
                                                minTickGap={18}
                                            />
                                            <YAxis
                                                allowDecimals={false}
                                                tick={{ fill: "var(--muted)", fontSize: 11 }}
                                                axisLine={false}
                                                tickLine={false}
                                            />
                                            <Tooltip content={<ChartTooltip />} />
                                            <Area
                                                type="monotone"
                                                dataKey="posts"
                                                name="Posts"
                                                stroke={CHART_COLORS.posts}
                                                strokeWidth={2}
                                                fill="url(#gradPosts)"
                                            />
                                            <Area
                                                type="monotone"
                                                dataKey="replies"
                                                name="Replies"
                                                stroke={CHART_COLORS.replies}
                                                strokeWidth={2}
                                                fill="url(#gradReplies)"
                                            />
                                            <Area
                                                type="monotone"
                                                dataKey="likes"
                                                name="Likes"
                                                stroke={CHART_COLORS.likes}
                                                strokeWidth={2}
                                                fill="url(#gradLikes)"
                                            />
                                            <Area
                                                type="monotone"
                                                dataKey="users"
                                                name="New Users"
                                                stroke={CHART_COLORS.users}
                                                strokeWidth={2}
                                                fill="transparent"
                                            />
                                        </AreaChart>
                                    </ResponsiveContainer>
                                </div>
                            </article>

                            <div className="admin-two-col">
                                <article className="settings-card admin-chart-card">
                                    <div className="admin-chart-header">
                                        <div>
                                            <h2>Account Visibility</h2>
                                            <p>Public vs private profile split</p>
                                        </div>
                                        <Lock size={16} color="var(--muted)" aria-hidden="true" />
                                    </div>

                                    <div className="admin-pie-layout">
                                        <div className="admin-pie-box">
                                            <ResponsiveContainer width="100%" height={180}>
                                                <PieChart>
                                                    <Pie
                                                        data={stats.accountBreakdown}
                                                        dataKey="value"
                                                        nameKey="name"
                                                        innerRadius={48}
                                                        outerRadius={72}
                                                        paddingAngle={3}
                                                        stroke="none"
                                                    >
                                                        <Cell fill={CHART_COLORS.public} />
                                                        <Cell fill={CHART_COLORS.private} />
                                                    </Pie>
                                                    <Tooltip content={<ChartTooltip />} />
                                                </PieChart>
                                            </ResponsiveContainer>
                                        </div>

                                        <div className="admin-breakdown-list">
                                            <div className="admin-breakdown-row">
                                                <span>
                                                    <i style={{ background: CHART_COLORS.public }} /> Public
                                                </span>
                                                <strong>{stats.accountBreakdown[0]?.value ?? 0}</strong>
                                            </div>
                                            <div className="admin-breakdown-row">
                                                <span>
                                                    <i style={{ background: CHART_COLORS.private }} /> Private
                                                </span>
                                                <strong>{stats.accountBreakdown[1]?.value ?? 0}</strong>
                                            </div>
                                            <div className="admin-breakdown-row">
                                                <span>
                                                    <i style={{ background: "#dc3545" }} /> Suspended
                                                </span>
                                                <strong>{stats.summary.suspendedUsers}</strong>
                                            </div>
                                            <div className="admin-breakdown-row">
                                                <span>
                                                    <i style={{ background: CHART_COLORS.users }} /> Pending Requests
                                                </span>
                                                <strong>{stats.summary.pendingFollowRequests}</strong>
                                            </div>
                                        </div>
                                    </div>
                                </article>

                                <article className="settings-card admin-chart-card">
                                    <div className="admin-chart-header">
                                        <div>
                                            <h2>Daily Content Volume</h2>
                                            <p>Posts vs replies across last {days} days</p>
                                        </div>
                                        <Activity size={16} color="var(--muted)" aria-hidden="true" />
                                    </div>

                                    <div className="admin-bar-box">
                                        <ResponsiveContainer width="100%" height={180}>
                                            <BarChart
                                                data={stats.dailyActivity}
                                                margin={{ top: 8, right: 6, left: -24, bottom: 0 }}
                                            >
                                                <CartesianGrid
                                                    strokeDasharray="3 3"
                                                    vertical={false}
                                                    stroke="var(--line)"
                                                />
                                                <XAxis
                                                    dataKey="label"
                                                    tick={{ fill: "var(--muted)", fontSize: 10 }}
                                                    axisLine={false}
                                                    tickLine={false}
                                                    minTickGap={20}
                                                />
                                                <YAxis
                                                    allowDecimals={false}
                                                    tick={{ fill: "var(--muted)", fontSize: 10 }}
                                                    axisLine={false}
                                                    tickLine={false}
                                                />
                                                <Tooltip
                                                    content={<ChartTooltip />}
                                                    cursor={{ fill: "var(--blue)", fillOpacity: 0.08 }}
                                                />
                                                <Bar
                                                    dataKey="posts"
                                                    name="Posts"
                                                    fill={CHART_COLORS.posts}
                                                    radius={[4, 4, 0, 0]}
                                                />
                                                <Bar
                                                    dataKey="replies"
                                                    name="Replies"
                                                    fill={CHART_COLORS.replies}
                                                    radius={[4, 4, 0, 0]}
                                                />
                                            </BarChart>
                                        </ResponsiveContainer>
                                    </div>
                                </article>
                            </div>

                            <article className="settings-card admin-chart-card">
                                <div className="admin-chart-header">
                                    <div>
                                        <h2>Top Accounts</h2>
                                        <p>Most followed accounts across Northstar</p>
                                    </div>
                                    <button
                                        type="button"
                                        className="nav-pill"
                                        onClick={() => setActiveTab("users")}
                                    >
                                        Manage all users
                                    </button>
                                </div>

                                {stats.topAccounts.length === 0 ? (
                                    <p className="follow-list-status">No accounts yet.</p>
                                ) : (
                                    <div className="admin-top-accounts">
                                        {stats.topAccounts.map((account) => (
                                            <div key={account.id} className="admin-top-row">
                                                <Link
                                                    to={`/user/${encodeURIComponent(account.username)}`}
                                                    className="follow-list-person"
                                                >
                                                    <span className="avatar" aria-hidden="true">
                                                        {account.displayName.slice(0, 1).toUpperCase()}
                                                    </span>
                                                    <span className="follow-list-person-copy">
                                                        <strong>{account.displayName}</strong>
                                                        <small>@{account.username}</small>
                                                    </span>
                                                </Link>

                                                <div className="admin-top-metrics">
                                                    <span>
                                                        <strong>{account.followersCount}</strong> followers
                                                    </span>
                                                    <span>
                                                        <strong>{account.postsCount}</strong> posts
                                                    </span>
                                                    <button
                                                        type="button"
                                                        className="nav-pill"
                                                        onClick={() => setInspectUserId(account.id)}
                                                    >
                                                        Connections
                                                    </button>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </article>
                        </div>
                    ) : null}
                </section>
            )}

            {activeTab === "users" && (
                <section
                    role="tabpanel"
                    aria-labelledby="admin-tab-users"
                    className="min-w-0"
                >
                    <form className="search-bar-form" onSubmit={handleUserSearchSubmit}>
                        <div className="input-wrap" style={{ flex: 1 }}>
                            <span className="input-icon">
                                <Search size={15} aria-hidden="true" />
                            </span>
                            <input
                                value={userQuery}
                                onChange={(e) => setUserQuery(e.target.value)}
                                placeholder="Search by @username, display name, or email..."
                            />
                        </div>
                        <button type="submit" className="btn-primary">
                            Search
                        </button>
                    </form>

                    <div className="search-tabs">
                        {[
                            { id: "all", label: "All" },
                            { id: "admins", label: "Admins" },
                            { id: "private", label: "Private" },
                            { id: "suspended", label: "Suspended" },
                        ].map((tab) => (
                            <button
                                key={tab.id}
                                type="button"
                                className={`nav-pill ${userFilter === tab.id ? "active" : ""}`}
                                onClick={() => {
                                    setUserFilter(tab.id);
                                    setUserPage(1);
                                }}
                            >
                                {tab.label}
                            </button>
                        ))}
                    </div>

                    {usersError && (
                        <div className="notice notice-error" style={{ marginTop: 16 }} role="alert">
                            {usersError}
                        </div>
                    )}

                    <div
                        className="settings-card admin-table-card"
                        tabIndex={0}
                        role="region"
                        aria-label="User management directory"
                    >
                        {usersLoading ? (
                            <AdminUsersSkeleton />
                        ) : usersData.users.length === 0 ? (
                            <p className="follow-list-status">No matching users found.</p>
                        ) : (
                            <table className="admin-table">
                                <caption className="sr-only">
                                    Users matching the current search and filter
                                </caption>
                                <thead>
                                    <tr>
                                        <th scope="col">Account</th>
                                        <th scope="col">Status</th>
                                        <th scope="col">Stats</th>
                                        <th scope="col">Actions</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {usersData.users.map((item) => {
                                        const isSelf = item.id === user.id;
                                        return (
                                            <tr key={item.id}>
                                                <th scope="row" data-label="Account">
                                                    <div className="admin-table-user">
                                                        <span className="avatar" aria-hidden="true">
                                                            {item.displayName.slice(0, 1).toUpperCase()}
                                                        </span>
                                                        <div className="admin-table-user-copy">
                                                            <Link
                                                                to={`/user/${encodeURIComponent(item.username)}`}
                                                                className="post-display-name"
                                                            >
                                                                {item.displayName}
                                                            </Link>
                                                            <span className="post-username">
                                                                @{item.username} · {item.email}
                                                            </span>
                                                            <span className="admin-joined-date">
                                                                Joined {formatShortDate(item.createdAt)}
                                                            </span>
                                                        </div>
                                                    </div>
                                                </th>
                                                <td data-label="Status">
                                                    <div className="admin-badges-col">
                                                        <span className="detail-badge">
                                                            {item.isPrivate ? "Private" : "Public"}
                                                        </span>
                                                        {item.isSuspended && (
                                                            <span className="detail-badge detail-badge-danger">
                                                                Suspended
                                                            </span>
                                                        )}
                                                    </div>
                                                </td>
                                                <td data-label="Stats">
                                                    <div className="admin-stats-col">
                                                        <span>{item.postsCount} posts</span>
                                                        <span>{item.followersCount} followers</span>
                                                        <span>{item.followingCount} following</span>
                                                    </div>
                                                </td>
                                                <td data-label="Actions">
                                                    <div className="admin-actions-col">
                                                        <button
                                                            type="button"
                                                            className="nav-pill admin-action-btn"
                                                            onClick={() => setInspectUserId(item.id)}
                                                        >
                                                            <Users size={13} aria-hidden="true" />
                                                            <span>Connections</span>
                                                        </button>

                                                        <Link
                                                            to={`/user/${encodeURIComponent(item.username)}`}
                                                            className="nav-pill admin-action-btn"
                                                        >
                                                            <ExternalLink size={13} aria-hidden="true" />
                                                            <span>Profile</span>
                                                        </Link>

                                                        {!isSelf && (
                                                            <>
                                                                <button
                                                                    type="button"
                                                                    className="nav-pill admin-action-btn"
                                                                    onClick={() => {
                                                                        setConfirmError("");
                                                                        setConfirmState({
                                                                            type: "role",
                                                                            target: item,
                                                                            nextRole:
                                                                                item.role === "ADMIN"
                                                                                    ? "USER"
                                                                                    : "ADMIN",
                                                                            title:
                                                                                item.role === "ADMIN"
                                                                                    ? `Remove admin role from @${item.username}?`
                                                                                    : `Promote @${item.username} to Admin?`,
                                                                            description:
                                                                                item.role === "ADMIN"
                                                                                    ? `@${item.username} will lose access to the Admin Panel and moderation powers.`
                                                                                    : `@${item.username} will gain full administrator access, including the Panel, private profile visibility, and content/account moderation.`,
                                                                            confirmLabel:
                                                                                item.role === "ADMIN"
                                                                                    ? "Remove Admin"
                                                                                    : "Make Admin",
                                                                            danger: item.role === "ADMIN",
                                                                        });
                                                                    }}
                                                                >
                                                                    {item.role === "ADMIN" ? (
                                                                        <ShieldOff size={13} aria-hidden="true" />
                                                                    ) : (
                                                                        <ShieldCheck size={13} aria-hidden="true" />
                                                                    )}
                                                                    <span>
                                                                        {item.role === "ADMIN"
                                                                            ? "Demote"
                                                                            : "Make Admin"}
                                                                    </span>
                                                                </button>

                                                                <button
                                                                    type="button"
                                                                    className="nav-pill admin-action-btn"
                                                                    onClick={() => {
                                                                        setConfirmError("");
                                                                        setConfirmState({
                                                                            type: "suspend",
                                                                            target: item,
                                                                            nextSuspended: !item.isSuspended,
                                                                            title: item.isSuspended
                                                                                ? `Reactivate @${item.username}?`
                                                                                : `Suspend @${item.username}?`,
                                                                            description: item.isSuspended
                                                                                ? `@${item.username} will be allowed to sign in and use Northstar again.`
                                                                                : `@${item.username} will be signed out immediately and blocked from signing in until reactivated.`,
                                                                            confirmLabel: item.isSuspended
                                                                                ? "Reactivate"
                                                                                : "Suspend",
                                                                            danger: !item.isSuspended,
                                                                        });
                                                                    }}
                                                                >
                                                                    {item.isSuspended ? (
                                                                        <UserCheck size={13} aria-hidden="true" />
                                                                    ) : (
                                                                        <Ban size={13} aria-hidden="true" />
                                                                    )}
                                                                    <span>
                                                                        {item.isSuspended
                                                                            ? "Reactivate"
                                                                            : "Suspend"}
                                                                    </span>
                                                                </button>

                                                                <button
                                                                    type="button"
                                                                    className="nav-pill admin-action-btn danger"
                                                                    onClick={() => {
                                                                        setConfirmError("");
                                                                        setConfirmState({
                                                                            type: "deleteUser",
                                                                            target: item,
                                                                            title: `Delete @${item.username}?`,
                                                                            description: `This permanently deletes @${item.username}, all of their posts, replies, likes, follows, and notifications. This cannot be undone.`,
                                                                            confirmLabel: "Delete account",
                                                                            danger: true,
                                                                        });
                                                                    }}
                                                                >
                                                                    <Trash2 size={13} aria-hidden="true" />
                                                                    <span>Delete</span>
                                                                </button>
                                                            </>
                                                        )}
                                                    </div>
                                                </td>
                                            </tr>
                                        );
                                    })}
                                </tbody>
                            </table>
                        )}
                    </div>

                    {usersData.totalPages > 1 && (
                        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 text-muted-foreground text-xs">
                            <button
                                type="button"
                                className="nav-pill"
                                disabled={userPage <= 1 || usersLoading}
                                onClick={() => setUserPage((p) => Math.max(1, p - 1))}
                            >
                                Previous
                            </button>
                            <span>
                                Page {usersData.page} of {usersData.totalPages} ({usersData.total} users)
                            </span>
                            <button
                                type="button"
                                className="nav-pill"
                                disabled={userPage >= usersData.totalPages || usersLoading}
                                onClick={() => setUserPage((p) => p + 1)}
                            >
                                Next
                            </button>
                        </div>
                    )}
                </section>
            )}

            {activeTab === "posts" && (
                <section
                    role="tabpanel"
                    aria-labelledby="admin-tab-posts"
                    className="min-w-0"
                >
                    <form className="search-bar-form" onSubmit={handlePostSearchSubmit}>
                        <div className="input-wrap" style={{ flex: 1 }}>
                            <span className="input-icon">
                                <Search size={15} aria-hidden="true" />
                            </span>
                            <input
                                value={postQuery}
                                onChange={(e) => setPostQuery(e.target.value)}
                                placeholder="Search post content or @author..."
                            />
                        </div>
                        <button type="submit" className="btn-primary">
                            Search
                        </button>
                    </form>

                    <div className="search-tabs">
                        {[
                            { id: "all", label: "All Content" },
                            { id: "posts", label: "Posts" },
                            { id: "replies", label: "Replies" },
                        ].map((tab) => (
                            <button
                                key={tab.id}
                                type="button"
                                className={`nav-pill ${postTypeFilter === tab.id ? "active" : ""}`}
                                onClick={() => {
                                    setPostTypeFilter(tab.id);
                                    setPostPage(1);
                                }}
                            >
                                {tab.label}
                            </button>
                        ))}
                    </div>

                    {postsError && (
                        <div className="notice notice-error" style={{ marginTop: 16 }} role="alert">
                            {postsError}
                        </div>
                    )}

                    <div className="mt-4 flex flex-col gap-3.5">
                        {postsLoading ? (
                            <div
                                className="admin-posts-skeleton"
                                role="status"
                                aria-label="Loading posts and replies"
                                aria-busy="true"
                            >
                                <PostSkeleton count={3} />
                            </div>
                        ) : postsData.posts.length === 0 ? (
                            <div className="private-lock-card mt-0">
                                <h3>No matching posts</h3>
                                <p>Try a different search keyword or filter.</p>
                            </div>
                        ) : (
                            postsData.posts.map((post) => (
                                <article
                                    key={post.id}
                                    className="settings-card flex flex-col gap-[10px]"
                                >
                                    <div className="flex flex-wrap items-start justify-between gap-3">
                                        <div className="profile-identity">
                                            <Link
                                                to={`/user/${encodeURIComponent(post.author.username)}`}
                                                className="avatar"
                                                style={{ textDecoration: "none" }}
                                            >
                                                {post.author.displayName.slice(0, 1).toUpperCase()}
                                            </Link>
                                            <div>
                                                <Link
                                                    to={`/user/${encodeURIComponent(post.author.username)}`}
                                                    className="post-display-name"
                                                >
                                                    {post.author.displayName}
                                                </Link>
                                                <div className="post-username">
                                                    @{post.author.username} ·{" "}
                                                    {formatShortDate(post.createdAt)}
                                                </div>
                                            </div>
                                        </div>

                                        <div className="flex items-center gap-1.5">
                                            <Link
                                                to={`/post/${encodeURIComponent(post.id)}`}
                                                className="nav-pill admin-action-btn"
                                            >
                                                <ExternalLink size={13} aria-hidden="true" />
                                                <span>View</span>
                                            </Link>
                                            <button
                                                type="button"
                                                className="nav-pill admin-action-btn danger"
                                                onClick={() => {
                                                    setConfirmError("");
                                                    setConfirmState({
                                                        type: "deletePost",
                                                        target: post,
                                                        title: post.parentId ? "Delete reply?" : "Delete post?",
                                                        description: `Permanently delete this ${post.parentId ? "reply" : "post"} by @${post.author.username}? Any replies beneath it will also be deleted.`,
                                                        confirmLabel: post.parentId
                                                            ? "Delete reply"
                                                            : "Delete post",
                                                        danger: true,
                                                    });
                                                }}
                                            >
                                                <Trash2 size={13} aria-hidden="true" />
                                                <span>Delete</span>
                                            </button>
                                        </div>
                                    </div>

                                    {post.replyTo && (
                                        <div className="reply-context">
                                            <span>Replying to</span>
                                            <Link to={`/post/${encodeURIComponent(post.replyTo.id)}`}>
                                                @{post.replyTo.username}
                                            </Link>
                                            <span className="reply-context-content">
                                                {post.replyTo.content}
                                            </span>
                                        </div>
                                    )}

                                    <p className="post-content">{post.content}</p>

                                    <div className="flex items-center gap-2 text-muted-foreground text-xs">
                                        <span>{post.likeCount} likes</span>
                                        <span>·</span>
                                        <span>{post.replyCount} replies</span>
                                        <span>·</span>
                                        <span>{post.parentId ? "Reply" : "Post"}</span>
                                    </div>
                                </article>
                            ))
                        )}
                    </div>

                    {postsData.totalPages > 1 && (
                        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 text-muted-foreground text-xs">
                            <button
                                type="button"
                                className="nav-pill"
                                disabled={postPage <= 1 || postsLoading}
                                onClick={() => setPostPage((p) => Math.max(1, p - 1))}
                            >
                                Previous
                            </button>
                            <span>
                                Page {postsData.page} of {postsData.totalPages} ({postsData.total} items)
                            </span>
                            <button
                                type="button"
                                className="nav-pill"
                                disabled={postPage >= postsData.totalPages || postsLoading}
                                onClick={() => setPostPage((p) => p + 1)}
                            >
                                Next
                            </button>
                        </div>
                    )}
                </section>
            )}

            {inspectUserId && (
                <UserConnectionsDialog
                    userId={inspectUserId}
                    apiRequest={apiRequest}
                    onClose={() => setInspectUserId("")}
                    onConnectionsUpdated={() => {
                        if (activeTab === "users") loadUsers();
                        loadStats();
                    }}
                />
            )}

            <ConfirmDialog
                open={Boolean(confirmState)}
                title={confirmState?.title || ""}
                description={confirmState?.description || ""}
                confirmLabel={confirmState?.confirmLabel || "Confirm"}
                danger={Boolean(confirmState?.danger)}
                busy={confirmBusy}
                error={confirmError}
                onConfirm={executeConfirmedAction}
                onClose={() => {
                    if (!confirmBusy) {
                        setConfirmState(null);
                        setConfirmError("");
                    }
                }}
            />
        </main>
    );
}
