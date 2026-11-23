import { useCallback, useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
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
    CheckCircledIcon,
    ExitIcon,
    LockClosedIcon,
    PersonIcon,
} from "@radix-ui/react-icons";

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
    const [name, setName] = useState("");
    const [password, setPassword] = useState("");
    const [showPassword, setShowPassword] = useState(false);

    async function handleSubmit(event) {
        event.preventDefault();
        await onSubmit({ name, password });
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
                <Field
                    id="username"
                    label="Username"
                    placeholder="Enter your username"
                    value={name}
                    onChange={setName}
                    autoComplete="username"
                    icon={<PersonIcon />}
                />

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
                            Use 8–72 characters. Usernames can contain letters,
                            numbers, and underscores.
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

function Dashboard({ user, onLogout, loading }) {
    return (
        <main className="dashboard">
            <motion.header
                className="topbar"
                initial={{ opacity: 0, y: -12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.35 }}
            >
                <Brand compact />
                <div className="topbar-right">
                    <span className="signed-in">
                        <span /> Signed in
                    </span>
                    <button
                        className="logout-button"
                        onClick={onLogout}
                        disabled={loading}
                    >
                        <ExitIcon />{" "}
                        <span>{loading ? "Signing out..." : "Sign out"}</span>
                    </button>
                </div>
            </motion.header>

            <section className="dashboard-main">
                <motion.div
                    className="welcome-block"
                    initial={{ opacity: 0, y: 18 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.45, delay: 0.08 }}
                >
                    <span className="eyebrow">YOUR WORKSPACE</span>
                    <h1>
                        Good to see you, <span>{user.name}</span>.
                    </h1>
                    <p>
                        Your account is ready. Here's a quick overview of your
                        current session.
                    </p>
                </motion.div>

                <motion.div
                    className="status-card"
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.45, delay: 0.16 }}
                >
                    <div className="status-icon">
                        <CheckCircledIcon />
                    </div>
                    <div className="status-text">
                        <span className="eyebrow">ACCOUNT STATUS</span>
                        <h2>You're all set</h2>
                        <p>
                            Your session is active and authentication was
                            successful.
                        </p>
                    </div>
                    <span className="status-pill">
                        <span /> Active
                    </span>
                </motion.div>

                <motion.section
                    className="account-section"
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.45, delay: 0.24 }}
                >
                    <div className="section-heading">
                        <div>
                            <span className="eyebrow">PROFILE</span>
                            <h2>Account details</h2>
                        </div>
                        <span className="section-count">01 / ACCOUNT</span>
                    </div>

                    <div className="details-card">
                        <div className="avatar">
                            {user.name.slice(0, 1).toUpperCase()}
                        </div>
                        <div className="detail-main">
                            <span className="detail-label">DISPLAY NAME</span>
                            <strong>{user.name}</strong>
                        </div>
                        <Separator.Root
                            orientation="vertical"
                            className="detail-separator"
                            decorative
                        />
                        <div className="detail-secondary">
                            <span className="detail-label">USERNAME</span>
                            <strong>@{user.username}</strong>
                        </div>
                        <div className="detail-badge">Standard account</div>
                    </div>
                </motion.section>

                <motion.footer
                    className="dashboard-footer"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ delay: 0.4 }}
                >
                    <span>Northstar account</span>
                    <span>Simple by design.</span>
                </motion.footer>
            </section>
        </main>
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

    const refreshCsrf = useCallback(async () => {
        const data = await request("/api/csrf");
        setCsrfToken(data.csrfToken);
        return data.csrfToken;
    }, []);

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
                navigate("/admin", { replace: true });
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

    if (loading) {
        return (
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
        );
    }

    return (
        <AnimatePresence mode="wait">
            <Routes location={location} key={location.pathname}>
                <Route
                    path="/login"
                    element={
                        user ? (
                            <Navigate to="/admin" replace />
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
                            <Navigate to="/admin" replace />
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
                    path="/admin"
                    element={
                        user ? (
                            <Dashboard
                                user={user}
                                onLogout={handleLogout}
                                loading={submitting}
                            />
                        ) : (
                            <Navigate to="/login" replace />
                        )
                    }
                />
                <Route
                    path="*"
                    element={
                        <Navigate to={user ? "/admin" : "/login"} replace />
                    }
                />
            </Routes>
        </AnimatePresence>
    );
}

export default App;
