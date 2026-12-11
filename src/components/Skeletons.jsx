function SkeletonShape({ className = "" }) {
    return <span className={`skeleton ${className}`} aria-hidden="true" />;
}

export function PostSkeleton({ count = 3 }) {
    return Array.from({ length: count }, (_, index) => (
        <article
            className="pointer-events-none flex items-start gap-[14px] rounded-[14px] border border-border bg-card p-5 max-[701px]:gap-[10px] max-[701px]:p-4 max-[421px]:gap-[9px] max-[421px]:p-[13px]"
            key={index}
            aria-hidden="true"
        >
            <SkeletonShape className="skeleton-post-avatar" />
            <div className="post-skeleton-content">
                <div className="post-skeleton-header">
                    <SkeletonShape className="skeleton-post-name" />
                    <SkeletonShape className="skeleton-post-handle" />
                    <SkeletonShape className="skeleton-post-date" />
                </div>
                <SkeletonShape className="skeleton-post-line" />
                <SkeletonShape className="skeleton-post-line short" />
                <div className="post-skeleton-actions">
                    <SkeletonShape className="skeleton-post-action" />
                    <SkeletonShape className="skeleton-post-action" />
                </div>
            </div>
        </article>
    ));
}

export function NotificationSkeleton({ count = 3 }) {
    return Array.from({ length: count }, (_, index) => (
        <div
            className="settings-card flex items-center justify-between gap-[14px] max-[701px]:flex-wrap max-[701px]:items-start"
            key={index}
            aria-hidden="true"
        >
            <div className="profile-identity max-[701px]:!basis-full">
                <SkeletonShape className="skeleton-notification-avatar" />
                <div className="notification-skeleton-content">
                    <SkeletonShape className="skeleton-notification-line" />
                    <SkeletonShape className="skeleton-notification-line short" />
                </div>
            </div>
            <SkeletonShape className="skeleton-notification-button" />
        </div>
    ));
}

export function RequestsSkeleton({ count = 3 }) {
    return (
        <div
            className="settings-stack requests-skeleton-list"
            role="status"
            aria-label="Loading follow requests"
        >
            {Array.from({ length: count }, (_, index) => (
                <div
                    className="settings-card flex flex-wrap items-center justify-between gap-4 max-[701px]:items-start"
                    key={index}
                    aria-hidden="true"
                >
                    <div className="profile-identity max-[701px]:!basis-full">
                        <SkeletonShape className="skeleton-request-avatar" />
                        <div className="request-skeleton-identity">
                            <SkeletonShape className="skeleton-request-name" />
                            <SkeletonShape className="skeleton-request-username" />
                        </div>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                        <SkeletonShape className="skeleton-request-action" />
                        <SkeletonShape className="skeleton-request-action secondary" />
                    </div>
                </div>
            ))}
        </div>
    );
}

export function SearchSkeleton({ type }) {
    return (
        <div className="settings-stack search-skeleton" role="status" aria-label="Searching">
            {(type === "all" || type === "users") && (
                <section className="settings-stack" aria-hidden="true">
                    <span className="eyebrow">USERS</span>
                    {Array.from({ length: 2 }, (_, index) => (
                        <div
                            className="settings-card flex items-center justify-between gap-[14px] max-[701px]:items-start"
                            key={index}
                        >
                            <div className="profile-identity">
                                <SkeletonShape className="skeleton-search-avatar" />
                                <div className="search-skeleton-identity">
                                    <SkeletonShape className="skeleton-search-name" />
                                    <SkeletonShape className="skeleton-search-username" />
                                </div>
                            </div>
                            <SkeletonShape className="skeleton-search-badge" />
                        </div>
                    ))}
                </section>
            )}
            {(type === "all" || type === "posts") && (
                <section className="settings-stack" aria-hidden="true">
                    <span className="eyebrow">POSTS</span>
                    <PostSkeleton count={2} />
                </section>
            )}
        </div>
    );
}

export function PostDetailSkeleton() {
    return (
        <div
            className="post-detail-skeleton"
            role="status"
            aria-label="Loading post and replies"
        >
            <section className="feed-list" aria-hidden="true">
                <PostSkeleton count={1} />
            </section>
            <section className="feed-list post-detail-skeleton-replies" aria-hidden="true">
                <PostSkeleton count={2} />
            </section>
        </div>
    );
}

export function ProfileSkeleton() {
    return (
        <div className="profile-skeleton-state" role="status" aria-label="Loading profile">
            <section className="profile-card profile-skeleton-card" aria-hidden="true">
                <div className="profile-top">
                    <div className="profile-identity">
                        <SkeletonShape className="skeleton-profile-avatar" />
                        <div className="profile-skeleton-identity">
                            <SkeletonShape className="skeleton-profile-name" />
                            <SkeletonShape className="skeleton-profile-username" />
                        </div>
                    </div>
                    <SkeletonShape className="skeleton-profile-button" />
                </div>
                <SkeletonShape className="skeleton-profile-bio" />
                <div className="profile-meta">
                    <SkeletonShape className="skeleton-profile-meta" />
                    <SkeletonShape className="skeleton-profile-meta short" />
                    <SkeletonShape className="skeleton-profile-meta medium" />
                </div>
            </section>
            <div className="profile-skeleton-tabs" aria-hidden="true">
                <div className="profile-skeleton-tab active">
                    <SkeletonShape className="skeleton-profile-tab-label" />
                </div>
                <div className="profile-skeleton-tab">
                    <SkeletonShape className="skeleton-profile-tab-label" />
                </div>
            </div>
            <div className="feed-list profile-skeleton-posts" aria-hidden="true">
                <PostSkeleton />
            </div>
        </div>
    );
}

function AdminChartSkeletonPlot({ compact = false }) {
    return (
        <div className={`admin-chart-skeleton-plot ${compact ? "compact" : ""}`} aria-hidden="true">
            <div className="admin-chart-skeleton-bars">
                {Array.from({ length: compact ? 12 : 18 }, (_, index) => (
                    <SkeletonShape className="admin-chart-skeleton-bar" key={index} />
                ))}
            </div>
        </div>
    );
}

function AdminChartHeaderSkeleton() {
    return (
        <div className="admin-chart-header" aria-hidden="true">
            <div className="admin-chart-skeleton-heading">
                <SkeletonShape className="admin-chart-skeleton-title" />
                <SkeletonShape className="admin-chart-skeleton-subtitle" />
            </div>
            <SkeletonShape className="admin-chart-skeleton-icon" />
        </div>
    );
}

export function AdminOverviewSkeleton() {
    return (
        <div
            className="admin-overview-stack flex flex-col gap-4"
            role="status"
            aria-label="Loading overview"
            aria-busy="true"
        >
            <div
                className="grid grid-cols-4 gap-3 max-[781px]:grid-cols-2 max-[521px]:grid-cols-1"
                aria-hidden="true"
            >
                {Array.from({ length: 4 }, (_, index) => (
                    <article
                        key={index}
                        className="settings-card flex flex-col gap-1.5 px-[18px] py-4"
                    >
                        <SkeletonShape className="admin-skeleton-summary-label" />
                        <SkeletonShape className="admin-skeleton-summary-value" />
                        <SkeletonShape className="admin-skeleton-summary-meta" />
                    </article>
                ))}
            </div>

            <article className="settings-card admin-chart-card" aria-hidden="true">
                <AdminChartHeaderSkeleton />
                <AdminChartSkeletonPlot />
            </article>

            <div className="admin-two-col" aria-hidden="true">
                <article className="settings-card admin-chart-card">
                    <AdminChartHeaderSkeleton />
                    <div className="admin-pie-layout">
                        <SkeletonShape className="admin-chart-skeleton-donut" />
                        <div className="admin-breakdown-list">
                            {Array.from({ length: 4 }, (_, index) => (
                                <div className="admin-breakdown-row" key={index}>
                                    <SkeletonShape className="admin-chart-skeleton-breakdown-label" />
                                    <SkeletonShape className="admin-chart-skeleton-breakdown-value" />
                                </div>
                            ))}
                        </div>
                    </div>
                </article>
                <article className="settings-card admin-chart-card">
                    <AdminChartHeaderSkeleton />
                    <AdminChartSkeletonPlot compact />
                </article>
            </div>

            <article className="settings-card admin-chart-card" aria-hidden="true">
                <AdminChartHeaderSkeleton />
                <div className="admin-top-accounts">
                    {Array.from({ length: 3 }, (_, index) => (
                        <div className="admin-top-row" key={index}>
                            <div className="admin-top-skeleton-account">
                                <SkeletonShape className="admin-top-skeleton-avatar" />
                                <div className="admin-top-skeleton-copy">
                                    <SkeletonShape className="admin-top-skeleton-name" />
                                    <SkeletonShape className="admin-top-skeleton-handle" />
                                </div>
                            </div>
                            <div className="admin-top-metrics">
                                <SkeletonShape className="admin-top-skeleton-metric" />
                                <SkeletonShape className="admin-top-skeleton-metric" />
                            </div>
                        </div>
                    ))}
                </div>
            </article>
        </div>
    );
}

export function AdminUsersSkeleton() {
    return (
        <div
            className="admin-users-skeleton"
            role="status"
            aria-label="Loading users"
            aria-busy="true"
        >
            <table className="admin-table" aria-hidden="true">
                <thead>
                    <tr>
                        <th>Account</th>
                        <th>Status</th>
                        <th>Stats</th>
                        <th>Actions</th>
                    </tr>
                </thead>
                <tbody>
                    {Array.from({ length: 5 }, (_, index) => (
                        <tr key={index}>
                            <th>
                                <div className="admin-table-user">
                                    <SkeletonShape className="admin-users-skeleton-avatar" />
                                    <div className="admin-users-skeleton-copy">
                                        <SkeletonShape className="admin-users-skeleton-name" />
                                        <SkeletonShape className="admin-users-skeleton-handle" />
                                        <SkeletonShape className="admin-users-skeleton-date" />
                                    </div>
                                </div>
                            </th>
                            <td>
                                <div className="admin-badges-col">
                                    <SkeletonShape className="admin-users-skeleton-badge" />
                                </div>
                            </td>
                            <td>
                                <div className="admin-stats-col">
                                    <SkeletonShape className="admin-users-skeleton-stat" />
                                    <SkeletonShape className="admin-users-skeleton-stat" />
                                </div>
                            </td>
                            <td>
                                <div className="admin-actions-col">
                                    <SkeletonShape className="admin-users-skeleton-action" />
                                    <SkeletonShape className="admin-users-skeleton-action" />
                                </div>
                            </td>
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
    );
}

export function AdminConnectionsSkeleton() {
    return (
        <div
            className="admin-connections-skeleton"
            role="status"
            aria-label="Loading connections"
            aria-busy="true"
        >
            {Array.from({ length: 4 }, (_, index) => (
                <div className="admin-connections-skeleton-row" key={index} aria-hidden="true">
                    <SkeletonShape className="admin-connections-skeleton-avatar" />
                    <div className="admin-connections-skeleton-copy">
                        <SkeletonShape className="admin-connections-skeleton-name" />
                        <SkeletonShape className="admin-connections-skeleton-handle" />
                    </div>
                    <SkeletonShape className="admin-connections-skeleton-action" />
                </div>
            ))}
        </div>
    );
}
