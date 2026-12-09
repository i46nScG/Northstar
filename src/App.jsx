import { Suspense, lazy, useCallback, useEffect, useRef, useState } from "react";
import { Link, Navigate, Route, Routes, useLocation, useNavigate } from "react-router-dom";
import * as Label from "@radix-ui/react-label";
import * as Separator from "@radix-ui/react-separator";
import { Turnstile } from "@marsidev/react-turnstile";
import {
    ArrowRightIcon,
    BellIcon,
    CheckCircledIcon,
    DotsHorizontalIcon,
    EnvelopeClosedIcon,
    GearIcon,
    HomeIcon,
    IdCardIcon,
    LockClosedIcon,
    MagnifyingGlassIcon,
    PersonIcon,
} from "@radix-ui/react-icons";
import { ShieldCheck } from "lucide-react";
import { ThemeProvider } from "./context/ThemeContext";
import { PostComposerModal } from "./components/PostComposer";
import FeedPage from "./pages/FeedPage";
import SettingsPage from "./pages/SettingsPage";
import ProfilePage from "./pages/ProfilePage";
import PostDetailPage from "./pages/PostDetailPage";
import RequestsPage from "./pages/RequestsPage";
import SearchPage from "./pages/SearchPage";
import NotificationsPage from "./pages/NotificationsPage";
import { PrivacyPage, TermsPage } from "./pages/LegalPage";

const AdminPanelPage = lazy(() => import("./pages/AdminPanelPage"));
const turnstileSiteKey = import.meta.env.VITE_TURNSTILE_SITE_KEY?.trim();

function isAdminUser(user) {
    return user?.role === "ADMIN";
}

async function request(url, options = {}) {
    const response = await fetch(url, {
        credentials: "same-origin",
        ...options,
        headers: {
            ...(options.body ? { "Content-Type": "application/json" } : {}),
            ...(options.headers ?? {}),
        },
    });

    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
        throw new Error(data.error || "Something went wrong.");
    }

    return data;
}

function getPageTitle(pathname) {
    const path = pathname.replace(/\/+$/, "") || "/";
    const staticTitles = {
        "/home": "Feed",
        "/search": "Search",
        "/notifications": "Notifications",
        "/settings": "Settings",
        "/requests": "Follow Requests",
        "/panel": "Panel",
        "/terms": "Terms of Service",
        "/privacy": "Privacy Policy",
        "/login": "Sign In",
        "/register": "Create Account",
    };

    if (staticTitles[path]) return staticTitles[path];

    const profileMatch = path.match(/^\/user\/([^/]+)$/);
    if (profileMatch) return `@${profileMatch[1]}`;
    if (/^\/post\/[^/]+$/.test(path)) return "Post";

    return "Northstar";
}

function Brand({ compact = false }) {
    return (
        <div className={`brand ${compact ? "brand-compact" : ""}`}>
            <span className="brand-mark">
                <span />
            </span>
            <span>
                northstar<span className="brand-period">.</span>
            </span>
        </div>
    );
}

function PageContent({ children }) {
    return children;
}

function Field({ id, label, type = "text", placeholder, value, onChange, autoComplete, icon }) {
    return (
        <div className="field">
            <Label.Root className="field-label" htmlFor={id}>
                {label}
            </Label.Root>
            <div className="input-wrap">
                <span className="input-icon">{icon}</span>
                <input
                    id={id}
                    name={id}
                    type={type}
                    value={value}
                    onChange={(event) => onChange(event.target.value)}
                    placeholder={placeholder}
                    autoComplete={autoComplete}
                    required
                />
            </div>
        </div>
    );
}

function AuthLayout({ children }) {
    return (
        <main className="auth-layout">
            <div className="auth-decoration">
                <div className="decor-orb orb-one" />
                <div className="decor-orb orb-two" />
                <div className="decor-grid" />
                <div className="decoration-content">
                    <Brand />
                    <div className="decoration-copy">
                        <span className="eyebrow">A SOCIAL SPACE FOR IDEAS</span>
                        <h2>Share a thought. Find your people.</h2>
                        <p>Post, reply, and follow conversations on Northstar.</p>
                    </div>
                    <div className="decoration-bottom">
                        <span className="decoration-line" />
                        <span>Text-only posts. Real conversations.</span>
                    </div>
                </div>
            </div>

            <section className="auth-panel">
                <div className="mobile-brand">
                    <Brand />
                </div>
                <div className="auth-content">{children}</div>
                <footer className="auth-legal">
                    <span>© {new Date().getFullYear()} Northstar</span>
                    <Link to="/terms" target="_blank" rel="noopener noreferrer">
                        Terms
                    </Link>
                    <Link to="/privacy" target="_blank" rel="noopener noreferrer">
                        Privacy
                    </Link>
                </footer>
            </section>
        </main>
    );
}

function AuthForm({ mode, onSubmit, loading, error, notice, onSwitch }) {
    const isRegister = mode === "register";
    const [displayName, setDisplayName] = useState("");
    const [username, setUsername] = useState("");
    const [email, setEmail] = useState("");
    const [identifier, setIdentifier] = useState("");
    const [password, setPassword] = useState("");
    const [acceptedTerms, setAcceptedTerms] = useState(false);
    const [acceptedPrivacy, setAcceptedPrivacy] = useState(false);
    const [showPassword, setShowPassword] = useState(false);
    const [turnstileToken, setTurnstileToken] = useState("");
    const turnstileRef = useRef(null);
    const registrationComplete =
        displayName.trim().length > 0 &&
        username.trim().length > 0 &&
        email.trim().length > 0 &&
        password.length >= 8 &&
        acceptedTerms &&
        acceptedPrivacy;

    async function handleSubmit(event) {
        event.preventDefault();
        if (!turnstileSiteKey || !turnstileToken) return;

        try {
            if (isRegister) {
                await onSubmit({
                    displayName,
                    username,
                    email,
                    password,
                    acceptedTerms,
                    acceptedPrivacy,
                    turnstileToken,
                });
            } else {
                await onSubmit({ identifier, password, turnstileToken });
            }
        } finally {
            setTurnstileToken("");
            turnstileRef.current?.reset();
        }
    }

    return (
        <AuthLayout>
            <div className="form-heading">
                <div className="form-icon">
                    <LockClosedIcon />
                </div>
                <span className="eyebrow">
                    {isRegister ? "JOIN NORTHSTAR" : "YOUR NORTHSTAR FEED"}
                </span>
                <h1>{isRegister ? "Join the conversation." : "Welcome back."}</h1>
                <p>
                    {isRegister
                        ? "Create an account to share posts and follow people."
                        : "Sign in to catch up with your feed and conversations."}
                </p>
            </div>

            {notice && (
                <div className="notice notice-success">
                    <CheckCircledIcon />
                    {notice}
                </div>
            )}
            {error && <div className="notice notice-error">{error}</div>}

            <form className="auth-form" onSubmit={handleSubmit}>
                {isRegister ? (
                    <>
                        <Field
                            id="displayName"
                            label="Display Name"
                            placeholder="e.g. Alex Mercer"
                            value={displayName}
                            onChange={setDisplayName}
                            autoComplete="name"
                            icon={<IdCardIcon />}
                        />
                        <Field
                            id="username"
                            label="Username"
                            placeholder="e.g. alex_mercer"
                            value={username}
                            onChange={(val) => setUsername(val.toLowerCase())}
                            autoComplete="username"
                            icon={<PersonIcon />}
                        />
                        <Field
                            id="email"
                            label="Email"
                            type="email"
                            placeholder="alex@gmail.com"
                            value={email}
                            onChange={setEmail}
                            autoComplete="email"
                            icon={<EnvelopeClosedIcon />}
                        />
                    </>
                ) : (
                    <Field
                        id="identifier"
                        label="Username or Email"
                        placeholder="Enter your username or email"
                        value={identifier}
                        onChange={setIdentifier}
                        autoComplete="username"
                        icon={<PersonIcon />}
                    />
                )}

                <div className="field">
                    <div className="password-label-row">
                        <Label.Root className="field-label" htmlFor="password">
                            Password
                        </Label.Root>
                        {!isRegister && <span className="field-hint">Your account password</span>}
                    </div>
                    <div className="input-wrap">
                        <span className="input-icon">
                            <LockClosedIcon />
                        </span>
                        <input
                            id="password"
                            name="password"
                            type={showPassword ? "text" : "password"}
                            value={password}
                            onChange={(event) => setPassword(event.target.value)}
                            placeholder={
                                isRegister ? "At least 8 characters" : "Enter your password"
                            }
                            autoComplete={isRegister ? "new-password" : "current-password"}
                            minLength={isRegister ? 8 : undefined}
                            maxLength={72}
                            required
                        />
                        <button
                            className="show-password"
                            type="button"
                            onClick={() => setShowPassword((current) => !current)}
                            aria-label={showPassword ? "Hide password" : "Show password"}
                        >
                            {showPassword ? "Hide" : "Show"}
                        </button>
                    </div>
                    {isRegister && (
                        <span className="field-helper">
                            Use 8–72 characters. Usernames are lowercase only (a-z, 0-9, _).
                        </span>
                    )}
                </div>

                {isRegister && (
                    <fieldset className="policy-consent">
                        <legend>Required agreements</legend>
                        <div className="policy-consent-item">
                            <label className="policy-consent-choice" htmlFor="acceptedTerms">
                                <input
                                    id="acceptedTerms"
                                    name="acceptedTerms"
                                    type="checkbox"
                                    checked={acceptedTerms}
                                    onChange={(event) => setAcceptedTerms(event.target.checked)}
                                    required
                                />
                                <span>I agree to the Terms of Service.</span>
                            </label>
                            <Link
                                to="/terms"
                                target="_blank"
                                rel="noopener noreferrer"
                                aria-label="Read the Terms of Service"
                            >
                                Read
                            </Link>
                        </div>
                        <div className="policy-consent-item">
                            <label className="policy-consent-choice" htmlFor="acceptedPrivacy">
                                <input
                                    id="acceptedPrivacy"
                                    name="acceptedPrivacy"
                                    type="checkbox"
                                    checked={acceptedPrivacy}
                                    onChange={(event) => setAcceptedPrivacy(event.target.checked)}
                                    required
                                />
                                <span>I agree to the Privacy Policy.</span>
                            </label>
                            <Link
                                to="/privacy"
                                target="_blank"
                                rel="noopener noreferrer"
                                aria-label="Read the Privacy Policy"
                            >
                                Read
                            </Link>
                        </div>
                    </fieldset>
                )}

                {turnstileSiteKey ? (
                    <div className="turnstile-wrap">
                        <Turnstile
                            ref={turnstileRef}
                            siteKey={turnstileSiteKey}
                            onSuccess={setTurnstileToken}
                            onExpire={() => setTurnstileToken("")}
                            onError={() => setTurnstileToken("")}
                        />
                    </div>
                ) : (
                    <div className="notice notice-error" role="status">
                        Security verification is not configured. Please contact the site
                        administrator.
                    </div>
                )}

                <button
                    className="submit-button"
                    type="submit"
                    disabled={
                        loading ||
                        !turnstileSiteKey ||
                        !turnstileToken ||
                        (isRegister && !registrationComplete)
                    }
                >
                    <span>
                        {loading ? "Please wait..." : isRegister ? "Create account" : "Sign in"}
                    </span>
                    {!loading && <ArrowRightIcon />}
                </button>
            </form>

            <Separator.Root className="separator" decorative />
            <p className="switch-copy">
                {isRegister ? "Already have an account?" : "New to Northstar?"}
                <button type="button" onClick={onSwitch}>
                    {isRegister ? "Sign in" : "Create an account"}
                </button>
            </p>
        </AuthLayout>
    );
}

function ProfilePopup({ user, onLogout, loading, onClose }) {
    const isAdmin = isAdminUser(user);

    return (
        <div className="account-popover">
            <div className="account-popover-user">
                <div className={`avatar ${isAdmin ? "avatar-admin" : ""}`}>
                    {user.displayName.slice(0, 1).toUpperCase()}
                </div>
                <div>
                    <strong className={isAdmin ? "admin-display-name" : ""}>{user.displayName}</strong>
                    <span>@{user.username}</span>
                </div>
            </div>
            <button
                type="button"
                className="account-logout"
                disabled={loading}
                onClick={() => {
                    onClose();
                    onLogout();
                }}
            >
                {loading ? "Signing out..." : `Log out @${user.username}`}
            </button>
        </div>
    );
}

function Topbar({ user, onLogout, onCreatePost, loading, unreadCount = 0 }) {
    const location = useLocation();
    const navigate = useNavigate();
    const [profileMenuOpen, setProfileMenuOpen] = useState(false);
    const [postComposerOpen, setPostComposerOpen] = useState(false);
    const [mobileNavCollapsed, setMobileNavCollapsed] = useState(false);
    const desktopAccountRef = useRef(null);

    useEffect(() => {
        let lastScrollY = window.scrollY;
        function handleScroll() {
            const currentScrollY = window.scrollY;
            if (currentScrollY < 20) {
                setMobileNavCollapsed(false);
            } else if (currentScrollY > lastScrollY) {
                setMobileNavCollapsed(true);
            }
            lastScrollY = currentScrollY;
        }

        window.addEventListener("scroll", handleScroll, { passive: true });
        return () => window.removeEventListener("scroll", handleScroll);
    }, []);

    useEffect(() => {
        setProfileMenuOpen(false);
        setPostComposerOpen(false);
        setMobileNavCollapsed(false);
    }, [location.pathname]);

    useEffect(() => {
        if (!profileMenuOpen) return undefined;

        function handlePointerDown(event) {
            const inDesktopMenu = desktopAccountRef.current?.contains(event.target);
            if (!inDesktopMenu) setProfileMenuOpen(false);
        }

        function handleKeyDown(event) {
            if (event.key === "Escape") setProfileMenuOpen(false);
        }

        document.addEventListener("pointerdown", handlePointerDown);
        document.addEventListener("keydown", handleKeyDown);
        return () => {
            document.removeEventListener("pointerdown", handlePointerDown);
            document.removeEventListener("keydown", handleKeyDown);
        };
    }, [profileMenuOpen]);

    const navItems = user
        ? [
              { to: "/home", label: "Home", icon: <HomeIcon /> },
              { to: "/search", label: "Explore", icon: <MagnifyingGlassIcon /> },
              {
                  to: "/notifications",
                  label: "Notifications",
                  icon: <BellIcon />,
                  badge: unreadCount,
              },
              {
                  to: `/user/${user.username}`,
                  label: "Profile",
                  icon: <PersonIcon />,
              },
              ...(isAdminUser(user)
                  ? [
                        {
                            to: "/panel",
                            label: "Panel",
                            icon: <ShieldCheck size={18} strokeWidth={1.9} aria-hidden="true" />,
                        },
                    ]
                  : []),
              { to: "/settings", label: "Settings", icon: <GearIcon /> },
          ]
        : [
              { to: "/search", label: "Explore", icon: <MagnifyingGlassIcon /> },
              { to: "/login", label: "Sign in", icon: <PersonIcon /> },
          ];

    function isActive(item) {
        return (
            location.pathname === item.to ||
            (item.label === "Profile" && location.pathname.startsWith("/user/")) ||
            (item.to === "/notifications" && location.pathname === "/requests")
        );
    }

    function handleMobileHomeClick(event) {
        if (mobileNavCollapsed) {
            event.preventDefault();
            setMobileNavCollapsed(false);
        } else if (location.pathname === "/home") {
            event.preventDefault();
            window.scrollTo(0, 0);
        }
    }

    async function handleModalPost(content) {
        await onCreatePost(content);
        setPostComposerOpen(false);
        if (location.pathname !== "/home") navigate("/home");
    }

    function openPostComposer() {
        setProfileMenuOpen(false);
        setPostComposerOpen(true);
    }

    function renderProfilePopup() {
        return (
            <ProfilePopup
                user={user}
                onLogout={onLogout}
                loading={loading}
                onClose={() => setProfileMenuOpen(false)}
            />
        );
    }

    return (
        <>
            <aside className="sidebar-nav">
                <Link to={user ? "/home" : "/login"} className="sidebar-brand">
                    <Brand compact />
                </Link>
                <nav className="sidebar-links" aria-label="Main navigation">
                    {navItems.map((item) => (
                        <Link
                            key={item.to}
                            to={item.to}
                            className={`sidebar-link ${isActive(item) ? "active" : ""}`}
                            aria-current={isActive(item) ? "page" : undefined}
                        >
                            {item.icon}
                            <span>{item.label}</span>
                            {item.badge > 0 && (
                                <span className="notif-badge">
                                    {item.badge > 99 ? "99+" : item.badge}
                                </span>
                            )}
                        </Link>
                    ))}
                </nav>
                {user && (
                    <>
                        <button
                            type="button"
                            className="sidebar-compose-button"
                            onClick={openPostComposer}
                        >
                            Post
                        </button>
                        <div className="sidebar-account" ref={desktopAccountRef}>
                            <button
                                type="button"
                                className="sidebar-profile-button"
                                aria-haspopup="true"
                                aria-expanded={profileMenuOpen}
                                onClick={() => setProfileMenuOpen((open) => !open)}
                            >
                                <div className={`avatar ${isAdminUser(user) ? "avatar-admin" : ""}`}>
                                    {user.displayName.slice(0, 1).toUpperCase()}
                                </div>
                                <span className="sidebar-profile-copy">
                                    <strong className={isAdminUser(user) ? "admin-display-name" : ""}>
                                        {user.displayName}
                                    </strong>
                                    <small>@{user.username}</small>
                                </span>
                                <DotsHorizontalIcon />
                            </button>
                            {profileMenuOpen && renderProfilePopup()}
                        </div>
                    </>
                )}
            </aside>

            <header className="mobile-header">
                <Link to={user ? "/home" : "/login"} className="mobile-brand">
                    <Brand compact />
                </Link>
                {user ? (
                    <button type="button" className="mobile-post-button" onClick={openPostComposer}>
                        Post
                    </button>
                ) : (
                    <Link to="/login" className="mobile-sign-in">
                        Sign in
                    </Link>
                )}
            </header>

            <nav
                className="mobile-nav"
                data-collapsed={mobileNavCollapsed}
                aria-label="Mobile navigation"
            >
                <Link
                    to={user ? "/home" : "/login"}
                    className={`mobile-nav-item home ${location.pathname === "/home" ? "active" : ""}`}
                    aria-label="Home"
                    aria-expanded={!mobileNavCollapsed}
                    onClick={handleMobileHomeClick}
                >
                    <HomeIcon />
                </Link>
                {navItems
                    .filter((item) => item.to !== "/home")
                    .map((item) => (
                        <Link
                            key={item.to}
                            to={item.to}
                            className={`mobile-nav-item ${isActive(item) ? "active" : ""}`}
                            aria-label={item.label}
                            aria-hidden={mobileNavCollapsed}
                            tabIndex={mobileNavCollapsed ? -1 : 0}
                        >
                            {item.icon}
                            {item.badge > 0 && <span className="mobile-nav-badge" />}
                        </Link>
                    ))}
            </nav>
            {postComposerOpen && (
                <PostComposerModal
                    user={user}
                    onClose={() => setPostComposerOpen(false)}
                    onSubmit={handleModalPost}
                />
            )}
        </>
    );
}

function App() {
    const navigate = useNavigate();
    const location = useLocation();
    const [user, setUser] = useState(null);
    const [csrfToken, setCsrfToken] = useState("");
    const [loading, setLoading] = useState(true);
    const [submitting, setSubmitting] = useState(false);
    const [error, setError] = useState("");
    const [notice, setNotice] = useState("");
    const [unreadCount, setUnreadCount] = useState(0);
    const [createdPost, setCreatedPost] = useState(null);

    useEffect(() => {
        const pageTitle = getPageTitle(location.pathname);
        document.title = pageTitle === "Northstar" ? pageTitle : `${pageTitle} | Northstar`;
    }, [location.pathname]);

    const refreshCsrf = useCallback(async () => {
        const data = await request("/api/csrf");
        setCsrfToken(data.csrfToken);
        return data.csrfToken;
    }, []);

    useEffect(() => {
        if (!user) {
            setUnreadCount(0);
            return;
        }

        let active = true;
        async function fetchUnread() {
            try {
                const data = await request("/api/notifications");
                if (active) setUnreadCount(data.unreadCount ?? 0);
            } catch {
                // Ignore polling errors silently
            }
        }

        fetchUnread();
        const intervalId = window.setInterval(fetchUnread, 30000);
        return () => {
            active = false;
            window.clearInterval(intervalId);
        };
    }, [user]);

    useEffect(() => {
        let active = true;

        async function initialize() {
            try {
                const [csrf, auth] = await Promise.all([
                    request("/api/csrf"),
                    request("/api/auth/me"),
                ]);
                if (!active) return;
                setCsrfToken(csrf.csrfToken);
                setUser(auth.user);
                if (auth.suspended) {
                    setError("Your account has been suspended by an administrator.");
                }
            } catch {
                if (active) setError("Unable to connect to the server. Please refresh the page.");
            } finally {
                if (active) setLoading(false);
            }
        }

        initialize();
        return () => {
            active = false;
        };
    }, []);

    useEffect(() => {
        if (!user) {
            setUnreadCount(0);
            return;
        }

        let active = true;
        async function fetchUnread() {
            try {
                const data = await request("/api/notifications");
                if (active) setUnreadCount(data.unreadCount ?? 0);
            } catch {
                // Ignore polling errors silently
            }
        }

        fetchUnread();
        const intervalId = window.setInterval(fetchUnread, 30000);
        return () => {
            active = false;
            window.clearInterval(intervalId);
        };
    }, [user]);

    useEffect(() => {
        setError("");
        setNotice(location.state?.notice || "");
    }, [location.pathname, location.state]);

    async function handleAuth(credentials, mode) {
        setSubmitting(true);
        setError("");
        setNotice("");

        try {
            const token = csrfToken || (await refreshCsrf());
            const data = await request(`/api/auth/${mode}`, {
                method: "POST",
                headers: { "X-CSRF-Token": token },
                body: JSON.stringify(credentials),
            });

            if (mode === "register") {
                setNotice(data.message);
                navigate("/login", {
                    replace: true,
                    state: { notice: data.message },
                });
            } else {
                setUser(data.user);
                if (data.csrfToken) setCsrfToken(data.csrfToken);
                navigate("/home", { replace: true });
            }
        } catch (err) {
            setError(err.message);
        } finally {
            setSubmitting(false);
        }
    }

    async function handleLogout() {
        setSubmitting(true);
        setError("");
        try {
            const token = csrfToken || (await refreshCsrf());
            await request("/api/auth/logout", {
                method: "POST",
                headers: { "X-CSRF-Token": token },
            });
            setUser(null);
            setCsrfToken("");
            setCreatedPost(null);
            navigate("/login", { replace: true });
            await refreshCsrf();
        } catch (err) {
            setError(err.message);
        } finally {
            setSubmitting(false);
        }
    }

    const apiRequest = useCallback(
        async (url, options = {}) => {
            const token = csrfToken || (await refreshCsrf());
            return request(url, {
                ...options,
                headers: {
                    "X-CSRF-Token": token,
                    ...(options.headers ?? {}),
                },
            });
        },
        [csrfToken, refreshCsrf],
    );

    const handleCreatePost = useCallback(
        async (content) => {
            const data = await apiRequest("/api/posts", {
                method: "POST",
                body: JSON.stringify({ content }),
            });
            setCreatedPost(data.post);
            return data.post;
        },
        [apiRequest],
    );

    if (loading) {
        return (
            <div className="loading-screen" role="status" aria-label="Preparing workspace">
                <div className="loading-screen-skeleton" aria-hidden="true">
                    <span className="skeleton loading-screen-mark" />
                    <span className="skeleton loading-screen-line" />
                    <span className="skeleton loading-screen-line short" />
                </div>
            </div>
        );
    }

    return (
        <ThemeProvider>
            <Routes>
                <Route path="/terms" element={<TermsPage user={user} />} />
                <Route path="/privacy" element={<PrivacyPage user={user} />} />
                <Route
                    path="/login"
                    element={
                        user ? (
                            <Navigate to="/home" replace />
                        ) : (
                            <AuthForm
                                mode="login"
                                onSubmit={(values) => handleAuth(values, "login")}
                                loading={submitting}
                                error={error}
                                notice={notice}
                                onSwitch={() => navigate("/register")}
                            />
                        )
                    }
                />
                <Route
                    path="/register"
                    element={
                        user ? (
                            <Navigate to="/home" replace />
                        ) : (
                            <AuthForm
                                mode="register"
                                onSubmit={(values) => handleAuth(values, "register")}
                                loading={submitting}
                                error={error}
                                notice=""
                                onSwitch={() => navigate("/login")}
                            />
                        )
                    }
                />
                <Route
                    path="/home"
                    element={
                        user ? (
                            <div className="dashboard">
                                <Topbar
                                    user={user}
                                    onLogout={handleLogout}
                                    onCreatePost={handleCreatePost}
                                    loading={submitting}
                                    unreadCount={unreadCount}
                                />
                                <PageContent key={location.pathname}>
                                    <FeedPage
                                        user={user}
                                        apiRequest={apiRequest}
                                        createdPost={createdPost}
                                        onCreatePost={handleCreatePost}
                                    />
                                </PageContent>
                            </div>
                        ) : (
                            <Navigate to="/login" replace />
                        )
                    }
                />
                <Route
                    path="/search"
                    element={
                        <div className="dashboard">
                            <Topbar
                                user={user}
                                onLogout={handleLogout}
                                onCreatePost={handleCreatePost}
                                loading={submitting}
                                unreadCount={unreadCount}
                            />
                            <PageContent key={location.pathname}>
                                <SearchPage currentUser={user} apiRequest={apiRequest} />
                            </PageContent>
                        </div>
                    }
                />
                <Route
                    path="/notifications"
                    element={
                        user ? (
                            <div className="dashboard">
                                <Topbar
                                    user={user}
                                    onLogout={handleLogout}
                                    onCreatePost={handleCreatePost}
                                    loading={submitting}
                                    unreadCount={unreadCount}
                                />
                                <PageContent key={location.pathname}>
                                    <NotificationsPage
                                        apiRequest={apiRequest}
                                        onUnreadChange={setUnreadCount}
                                    />
                                </PageContent>
                            </div>
                        ) : (
                            <Navigate to="/login" replace />
                        )
                    }
                />
                <Route
                    path="/admin"
                    element={
                        <Navigate
                            to={user ? (isAdminUser(user) ? "/panel" : "/home") : "/login"}
                            replace
                        />
                    }
                />
                <Route
                    path="/panel"
                    element={
                        !user ? (
                            <Navigate to="/login" replace />
                        ) : !isAdminUser(user) ? (
                            <Navigate to="/home" replace />
                        ) : (
                            <div className="dashboard">
                                <Topbar
                                    user={user}
                                    onLogout={handleLogout}
                                    onCreatePost={handleCreatePost}
                                    loading={submitting}
                                    unreadCount={unreadCount}
                                />
                                <PageContent key={location.pathname}>
                                    <Suspense
                                        fallback={
                                            <main
                                                className="page-container admin-panel-loading-skeleton"
                                                role="status"
                                                aria-label="Loading admin panel"
                                                aria-busy="true"
                                            >
                                                <div className="admin-panel-loading-kpis" aria-hidden="true">
                                                    {Array.from({ length: 4 }, (_, index) => (
                                                        <div
                                                            className="settings-card admin-panel-loading-kpi"
                                                            key={index}
                                                        >
                                                            <span className="skeleton" />
                                                            <span className="skeleton" />
                                                            <span className="skeleton" />
                                                        </div>
                                                    ))}
                                                </div>
                                                <div
                                                    className="settings-card admin-panel-loading-chart"
                                                    aria-hidden="true"
                                                >
                                                    <span className="skeleton" />
                                                    <span className="skeleton" />
                                                    <span className="skeleton" />
                                                </div>
                                            </main>
                                        }
                                    >
                                        <AdminPanelPage user={user} apiRequest={apiRequest} />
                                    </Suspense>
                                </PageContent>
                            </div>
                        )
                    }
                />
                <Route
                    path="/settings"
                    element={
                        user ? (
                            <div className="dashboard">
                                <Topbar
                                    user={user}
                                    onLogout={handleLogout}
                                    onCreatePost={handleCreatePost}
                                    loading={submitting}
                                    unreadCount={unreadCount}
                                />
                                <PageContent key={location.pathname}>
                                    <SettingsPage
                                        user={user}
                                        onUserUpdate={setUser}
                                        apiRequest={apiRequest}
                                        onLogout={handleLogout}
                                        logoutLoading={submitting}
                                        logoutError={error}
                                    />
                                </PageContent>
                            </div>
                        ) : (
                            <Navigate to="/login" replace />
                        )
                    }
                />
                <Route
                    path="/user/:username"
                    element={
                        <div className="dashboard">
                            <Topbar
                                user={user}
                                onLogout={handleLogout}
                                onCreatePost={handleCreatePost}
                                loading={submitting}
                                unreadCount={unreadCount}
                            />
                            <PageContent key={location.pathname}>
                                <ProfilePage currentUser={user} apiRequest={apiRequest} />
                            </PageContent>
                        </div>
                    }
                />
                <Route
                    path="/post/:id"
                    element={
                        <div className="dashboard">
                            <Topbar
                                user={user}
                                onLogout={handleLogout}
                                onCreatePost={handleCreatePost}
                                loading={submitting}
                                unreadCount={unreadCount}
                            />
                            <PageContent key={location.pathname}>
                                <PostDetailPage currentUser={user} apiRequest={apiRequest} />
                            </PageContent>
                        </div>
                    }
                />
                <Route
                    path="/requests"
                    element={
                        user ? (
                            <div className="dashboard">
                                <Topbar
                                    user={user}
                                    onLogout={handleLogout}
                                    onCreatePost={handleCreatePost}
                                    loading={submitting}
                                    unreadCount={unreadCount}
                                />
                                <PageContent key={location.pathname}>
                                    <RequestsPage apiRequest={apiRequest} />
                                </PageContent>
                            </div>
                        ) : (
                            <Navigate to="/login" replace />
                        )
                    }
                />
                <Route path="*" element={<Navigate to={user ? "/home" : "/login"} replace />} />
            </Routes>
        </ThemeProvider>
    );
}

export default App;
