function SkeletonShape({ className = "" }) {
    return <span className={`skeleton ${className}`} aria-hidden="true" />;
}

export function PostSkeleton({ count = 3 }) {
    return Array.from({ length: count }, (_, index) => (
        <article className="post-card post-skeleton" key={index} aria-hidden="true">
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
            className="settings-card notif-card notification-skeleton"
            key={index}
            aria-hidden="true"
        >
            <div className="profile-identity">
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
                <div className="settings-card request-row" key={index} aria-hidden="true">
                    <div className="profile-identity">
                        <SkeletonShape className="skeleton-request-avatar" />
                        <div className="request-skeleton-identity">
                            <SkeletonShape className="skeleton-request-name" />
                            <SkeletonShape className="skeleton-request-username" />
                        </div>
                    </div>
                    <div className="request-actions">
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
                        <div className="settings-card user-result-card" key={index}>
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
