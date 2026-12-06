import { useCallback, useEffect, useState } from "react";
import { AnimatePresence, MotionConfig, motion } from "framer-motion";
import {
    Link,
    Navigate,
    Route,
    Routes,
    useLocation,
    useNavigate,
} from "react-router-dom";
import * as Label from "@radix-ui/react-label";
import * as Separator from "@radix-ui/react-separator";
import {
    ArrowRightIcon,
    BellIcon,
    CheckCircledIcon,
    EnvelopeClosedIcon,
    ExitIcon,
    GearIcon,
    HomeIcon,
    IdCardIcon,
    LockClosedIcon,
    MagnifyingGlassIcon,
    PersonIcon,
} from "@radix-ui/react-icons";
import { ThemeProvider, ThemeToggle } from "./context/ThemeContext";
import FeedPage from "./pages/FeedPage";
import SettingsPage from "./pages/SettingsPage";
import ProfilePage from "./pages/ProfilePage";
import PostDetailPage from "./pages/PostDetailPage";
import RequestsPage from "./pages/RequestsPage";
import SearchPage from "./pages/SearchPage";
import NotificationsPage from "./pages/NotificationsPage";

const pageVariants = {
    initial: { opacity: 0, y: 12, filter: "blur(4px)" },
    animate: { opacity: 1, y: 0, filter: "blur(0px)" },
    exit: { opacity: 0, y: -8, filter: "blur(3px)" },
};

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

function PageTransition({ children }) {
    return (
        <motion.div
            variants={pageVariants}
            initial="initial"
            animate="animate"
            transition={{
                duration: 0.24,
                ease: [0.22, 1, 0.36, 1],
            }}
        >
            {children}
        </motion.div>
    );
}

function Field({
    id,
    label,
    type = "text",
    placeholder,
    value,
    onChange,
    autoComplete,
    icon,
}) {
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

function AuthLayout({ children, mode }) {
    return (
        <main className="auth-layout">
            <div className="auth-decoration">
                <div className="decor-orb orb-one" />
                <div className="decor-orb orb-two" />
                <div className="decor-grid" />
                <div className="decoration-content">
                    <Brand />
                    <div className="decoration-copy">
                        <span className="eyebrow">A CLEARER WAY FORWARD</span>
                        <h2>Everything starts with a simple step.</h2>
                        <p>
                            A quiet, focused space to manage your account and
                            keep things moving.
                        </p>
                    </div>
                    <div className="decoration-bottom">
                        <span className="decoration-line" />
                        <span>Simple by design. Secure by default.</span>
                    </div>
                </div>
            </div>

            <section className="auth-panel">
                <div className="mobile-brand">
                    <Brand />
                </div>
                <AnimatePresence mode="wait">
                    <motion.div
                        key={mode}
                        className="auth-content"
                        variants={pageVariants}
                        initial="initial"
                        animate="animate"
                        exit="exit"
                        transition={{
                            duration: 0.28,
                            ease: [0.22, 1, 0.36, 1],
                        }}
                    >
                        {children}
                    </motion.div>
                </AnimatePresence>
                <p className="auth-legal">
                    Protected account access <span>·</span> ©{" "}
                    {new Date().getFullYear()} Northstar
                </p>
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
    const [showPassword, setShowPassword] = useState(false);

    async function handleSubmit(event) {
        event.preventDefault();
        if (isRegister) {
            await onSubmit({ displayName, username, email, password });
        } else {
            await onSubmit({ identifier, password });
        }
    }

    return (
        <AuthLayout mode={mode}>
            <div className="form-heading">
                <div className="form-icon">
                    <LockClosedIcon />
                </div>
                <span className="eyebrow">
                    {isRegister ? "GET STARTED" : "YOUR ACCOUNT"}
                </span>
                <h1>{isRegister ? "Create your account" : "Welcome back."}</h1>
                <p>
                    {isRegister
                        ? "A few details and you're ready to go."
                        : "Sign in to continue to your dashboard."}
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
                            placeholder="alex@example.com"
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
                        {!isRegister && (
                            <span className="field-hint">
                                Your account password
                            </span>
                        )}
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
                            onChange={(event) =>
                                setPassword(event.target.value)
                            }
                            placeholder={
                                isRegister
                                    ? "At least 8 characters"
                                    : "Enter your password"
                            }
                            autoComplete={
                                isRegister ? "new-password" : "current-password"
                            }
                            minLength={isRegister ? 8 : undefined}
                            maxLength={72}
                            required
                        />
                        <button
                            className="show-password"
                            type="button"
                            onClick={() =>
                                setShowPassword((current) => !current)
                            }
                            aria-label={
                                showPassword ? "Hide password" : "Show password"
                            }
                        >
                            {showPassword ? "Hide" : "Show"}
                        </button>
                    </div>
                    {isRegister && (
                        <span className="field-helper">
                            Use 8–72 characters. Usernames are lowercase only
                            (a-z, 0-9, _).
                        </span>
                    )}
                </div>

                <motion.button
                    className="submit-button"
                    type="submit"
                    disabled={loading}
                    whileHover={{ y: -1 }}
                    whileTap={{ scale: 0.985 }}
                >
                    <span>
                        {loading
                            ? "Please wait..."
                            : isRegister
                              ? "Create account"
                              : "Sign in"}
                    </span>
                    {!loading && <ArrowRightIcon />}
                </motion.button>
            </form>

            <Separator.Root className="separator" decorative />
            <p className="switch-copy">
                {isRegister ? "Already have an account?" : "New here?"}
                <button type="button" onClick={onSwitch}>
                    {isRegister ? "Sign in" : "Create an account"}
                </button>
            </p>
        </AuthLayout>
    );
}

function Topbar({ user, onLogout, loading, unreadCount = 0 }) {
    const location = useLocation();

    return (
        <header className="topbar">
            <Link to={user ? "/home" : "/login"} style={{ textDecoration: "none" }}>
                <Brand compact />
            </Link>
            <div className="topbar-right">
                {user ? (
                    <nav className="topbar-nav">
                        <Link
                            to="/home"
                            className={`nav-pill ${
                                location.pathname === "/home" ? "active" : ""
                            }`}
                        >
                            <HomeIcon />
                            <span>Feed</span>
                        </Link>
                        <Link
                            to="/search"
                            className={`nav-pill ${
                                location.pathname === "/search" ? "active" : ""
                            }`}
                        >
                            <MagnifyingGlassIcon />
                            <span>Search</span>
                        </Link>
                        <Link
                            to="/notifications"
                            className={`nav-pill ${
                                location.pathname === "/notifications" ||
                                location.pathname === "/requests"
                                    ? "active"
                                    : ""
                            }`}
                        >
                            <BellIcon />
                            <span>Alerts</span>
                            {unreadCount > 0 && (
                                <span className="notif-badge">
                                    {unreadCount > 99 ? "99+" : unreadCount}
                                </span>
                            )}
                        </Link>
                        <Link
                            to={`/user/${user.username}`}
                            className={`nav-pill ${
                                location.pathname === `/user/${user.username}`
                                    ? "active"
                                    : ""
                            }`}
                        >
                            <PersonIcon />
                            <span>@{user.username}</span>
                        </Link>
                        <Link
                            to="/settings"
                            className={`nav-pill ${
                                location.pathname === "/settings" ? "active" : ""
                            }`}
                        >
                            <GearIcon />
                            <span>Settings</span>
                        </Link>
                        <ThemeToggle />
                        <button
                            className="logout-button"
                            onClick={onLogout}
                            disabled={loading}
                        >
                            <ExitIcon />
                            <span>{loading ? "Signing out..." : "Sign out"}</span>
                        </button>
                    </nav>
                ) : (
                    <nav className="topbar-nav">
                        <ThemeToggle />
                        <Link to="/login" className="nav-pill">
                            Sign in
                        </Link>
                    </nav>
                )}
            </div>
        </header>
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

    useEffect(() => {
        const pageTitle = getPageTitle(location.pathname);
        document.title =
            pageTitle === "Northstar" ? pageTitle : `${pageTitle} | Northstar`;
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
            } catch {
                if (active)
                    setError(
                        "Unable to connect to the server. Please refresh the page.",
                    );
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
        try {
            const token = csrfToken || (await refreshCsrf());
            await request("/api/auth/logout", {
                method: "POST",
                headers: { "X-CSRF-Token": token },
            });
            setUser(null);
            setCsrfToken("");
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

    if (loading) {
        return (
            <MotionConfig reducedMotion="user">
                <div className="loading-screen">
                    <motion.div
                        className="loading-mark"
                        animate={{ rotate: 360 }}
                        transition={{
                            duration: 1.5,
                            repeat: Infinity,
                            ease: "linear",
                        }}
                    />
                    <span>Preparing your workspace</span>
                </div>
            </MotionConfig>
        );
    }

    return (
        <MotionConfig reducedMotion="user">
            <ThemeProvider>
                <Routes>
                    <Route
                        path="/login"
                        element={
                            user ? (
                                <Navigate to="/home" replace />
                            ) : (
                                <AuthForm
                                    mode="login"
                                    onSubmit={(values) =>
                                        handleAuth(values, "login")
                                    }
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
                                    onSubmit={(values) =>
                                        handleAuth(values, "register")
                                    }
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
                                        loading={submitting}
                                        unreadCount={unreadCount}
                                    />
                                    <PageTransition key={location.pathname}>
                                        <FeedPage
                                            user={user}
                                            apiRequest={apiRequest}
                                        />
                                    </PageTransition>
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
                                    loading={submitting}
                                    unreadCount={unreadCount}
                                />
                                <PageTransition key={location.pathname}>
                                    <SearchPage
                                        currentUser={user}
                                        apiRequest={apiRequest}
                                    />
                                </PageTransition>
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
                                        loading={submitting}
                                        unreadCount={unreadCount}
                                    />
                                    <PageTransition key={location.pathname}>
                                        <NotificationsPage
                                            apiRequest={apiRequest}
                                            onUnreadChange={setUnreadCount}
                                        />
                                    </PageTransition>
                                </div>
                            ) : (
                                <Navigate to="/login" replace />
                            )
                        }
                    />
                    <Route
                        path="/admin"
                        element={
                            <Navigate to={user ? "/home" : "/login"} replace />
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
                                        loading={submitting}
                                        unreadCount={unreadCount}
                                    />
                                    <PageTransition key={location.pathname}>
                                        <SettingsPage
                                            user={user}
                                            onUserUpdate={setUser}
                                            apiRequest={apiRequest}
                                        />
                                    </PageTransition>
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
                                    loading={submitting}
                                    unreadCount={unreadCount}
                                />
                                <PageTransition key={location.pathname}>
                                    <ProfilePage
                                        currentUser={user}
                                        apiRequest={apiRequest}
                                    />
                                </PageTransition>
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
                                    loading={submitting}
                                    unreadCount={unreadCount}
                                />
                                <PageTransition key={location.pathname}>
                                    <PostDetailPage
                                        currentUser={user}
                                        apiRequest={apiRequest}
                                    />
                                </PageTransition>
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
                                        loading={submitting}
                                        unreadCount={unreadCount}
                                    />
                                    <PageTransition key={location.pathname}>
                                        <RequestsPage apiRequest={apiRequest} />
                                    </PageTransition>
                                </div>
                            ) : (
                                <Navigate to="/login" replace />
                            )
                        }
                    />
                    <Route
                        path="*"
                        element={
                            <Navigate to={user ? "/home" : "/login"} replace />
                        }
                    />
                </Routes>
            </ThemeProvider>
        </MotionConfig>
    );
}

export default App;
