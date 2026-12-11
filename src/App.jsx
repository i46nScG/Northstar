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
import { Button } from "./components/ui/button";
import { Input } from "./components/ui/input";
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuTrigger,
} from "./components/ui/dropdown-menu";
import { ThemeProvider } from "./context/ThemeContext";
import { pageContainerClassName } from "./lib/layout";
import { apiRequest as apiRequestBase } from "./utils/api";
import useUnreadNotifications from "./hooks/useUnreadNotifications";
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

const request = apiRequestBase;
const dashboardClassName =
    "dashboard mx-auto grid min-h-screen w-full max-w-[1070px] grid-cols-[minmax(0,250fr)_minmax(0,820fr)] justify-center bg-background max-[981px]:max-w-[722px] max-[981px]:grid-cols-[72px_minmax(0,1fr)] max-[701px]:block max-[701px]:min-h-[100dvh] max-[701px]:max-w-full max-[701px]:pb-[calc(82px+env(safe-area-inset-bottom))]";
const sidebarLinkClassName =
    "flex min-h-12 items-center gap-4 rounded-full px-[13px] py-[9px] text-[17px] text-foreground no-underline hover:bg-muted [&>svg]:size-[23px] [&>svg]:shrink-0 max-[981px]:relative max-[981px]:size-[52px] max-[981px]:justify-center max-[981px]:p-0";
const mobileNavLinkClassName =
    "relative grid h-12 min-w-0 flex-[0_0_48px] place-items-center overflow-hidden rounded-full text-muted-foreground no-underline transition-[flex-basis,opacity,transform] duration-[220ms] motion-reduce:transition-none [&>svg]:size-[21px] [&>svg]:shrink-0";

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

function Brand({ compact = false, className = "" }) {
    return (
        <div className={`brand ${compact ? "brand-compact" : ""} ${className}`}>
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
                <Input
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
    const [inputMode, setInputMode] = useState("pointer");

    useEffect(() => {
        function handleKeyDown(event) {
            if (event.key === "Tab") setInputMode("keyboard");
        }

        document.addEventListener("keydown", handleKeyDown, true);
        return () => document.removeEventListener("keydown", handleKeyDown, true);
    }, []);

    return (
        <main
            className="auth-layout grid min-h-screen bg-auth-panel max-[800px]:grid-cols-1 min-[801px]:grid-cols-[minmax(360px,0.92fr)_1.08fr]"
            data-input-mode={inputMode}
            onPointerDownCapture={() => setInputMode("pointer")}
        >
            <div className="relative hidden min-h-screen overflow-hidden bg-[linear-gradient(145deg,#142d59_0%,#1d4381_52%,#2859a4_100%)] px-[clamp(32px,6vw,88px)] py-12 min-[801px]:flex">
                <div className="decor-orb orb-one" />
                <div className="decor-orb orb-two" />
                <div className="decor-grid" />
                <div className="relative z-10 flex w-full flex-col justify-between">
                    <Brand />
                    <div className="max-w-[460px] -translate-y-[35px]">
                        <span className="eyebrow !text-[#9dbcf0]">A SOCIAL SPACE FOR IDEAS</span>
                        <h2 className="mb-[15px] mt-5 font-[Manrope,sans-serif] text-[clamp(36px,4vw,56px)] leading-[1.12] tracking-[-2.5px] text-white">
                            Share a thought. Find your people.
                        </h2>
                        <p className="max-w-[360px] text-sm leading-[1.85] text-[#b8c9e3]">
                            Post, reply, and follow conversations on Northstar.
                        </p>
                    </div>
                    <div className="flex items-center gap-3 text-[11px] text-[#a9bddc]">
                        <span className="h-px w-[27px] bg-[#8fb4f4]" />
                        <span>Text-only posts. Real conversations.</span>
                    </div>
                </div>
            </div>

            <section className="relative flex min-h-screen items-center justify-center bg-auth-panel px-[30px] pb-[85px] pt-[70px] max-[800px]:px-[25px] max-[800px]:pb-[75px] max-[800px]:pt-[85px]">
                <div className="absolute left-[26px] top-7 hidden max-[800px]:block">
                    <Brand compact className="!text-foreground [&_.brand-mark]:!border-border [&_.brand-mark>span]:!bg-primary [&_.brand-period]:!text-primary" />
                </div>
                <div className="w-full max-w-[390px]">{children}</div>
                <footer className="absolute bottom-[27px] m-0 flex items-center gap-[14px] text-[10px] text-[#a3adbb]">
                    <span>© {new Date().getFullYear()} Northstar</span>
                    <Link className="text-inherit underline decoration-1 underline-offset-2 hover:text-primary" to="/terms" target="_blank" rel="noopener noreferrer">
                        Terms
                    </Link>
                    <Link className="text-inherit underline decoration-1 underline-offset-2 hover:text-primary" to="/privacy" target="_blank" rel="noopener noreferrer">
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
            <div className="mb-[34px]">
                <div className="mb-[25px] grid size-[43px] place-items-center rounded-xl border border-border bg-muted text-[19px] text-primary">
                    <LockClosedIcon />
                </div>
                <span className="eyebrow">
                    {isRegister ? "JOIN NORTHSTAR" : "YOUR NORTHSTAR FEED"}
                </span>
                <h1 className="mb-[9px] mt-[10px] font-[Manrope,sans-serif] text-[29px] font-extrabold tracking-[-1.2px] text-foreground">
                    {isRegister ? "Join the conversation." : "Welcome back."}
                </h1>
                <p className="m-0 text-[13px] leading-[1.7] text-muted-foreground">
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

            <form className="flex flex-col gap-[21px]" onSubmit={handleSubmit}>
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
                    <div className="flex items-center justify-between">
                        <Label.Root className="field-label" htmlFor="password">
                            Password
                        </Label.Root>
                        {!isRegister && <span className="field-hint">Your account password</span>}
                    </div>
                    <div className="input-wrap">
                        <span className="input-icon">
                            <LockClosedIcon />
                        </span>
                        <Input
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
                        <Button
                            variant="ghost"
                            size="sm"
                            className="h-auto min-h-0 px-0 py-1 text-[10px] font-bold text-[#6d83a6] hover:bg-transparent hover:text-primary"
                            type="button"
                            onClick={() => setShowPassword((current) => !current)}
                            aria-label={showPassword ? "Hide password" : "Show password"}
                        >
                            {showPassword ? "Hide" : "Show"}
                        </Button>
                    </div>
                    {isRegister && (
                        <span className="field-helper">
                            Use 8–72 characters. Usernames are lowercase only (a-z, 0-9, _).
                        </span>
                    )}
                </div>

                {isRegister && (
                    <fieldset className="flex min-w-0 flex-col gap-[3px] border-0 p-0">
                    <legend className="mb-[5px] p-0 text-xs font-bold">Required agreements</legend>
                    <div className="flex min-w-0 items-center justify-between gap-2.5">
                            <label className="flex min-h-11 min-w-0 flex-1 cursor-pointer items-center gap-[9px] text-[11px]" htmlFor="acceptedTerms">
                                <input
                                    className="m-0 size-[18px] shrink-0 accent-primary focus-visible:outline-2 focus-visible:outline-offset-[3px] focus-visible:outline-primary"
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
                                className="inline-flex min-h-11 shrink-0 items-center px-1.5 text-[11px] font-bold text-primary underline underline-offset-2"
                                to="/terms"
                                target="_blank"
                                rel="noopener noreferrer"
                                aria-label="Read the Terms of Service"
                            >
                                Read
                            </Link>
                        </div>
                        <div className="flex min-w-0 items-center justify-between gap-2.5">
                            <label className="flex min-h-11 min-w-0 flex-1 cursor-pointer items-center gap-[9px] text-[11px]" htmlFor="acceptedPrivacy">
                                <input
                                    className="m-0 size-[18px] shrink-0 accent-primary focus-visible:outline-2 focus-visible:outline-offset-[3px] focus-visible:outline-primary"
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
                                className="inline-flex min-h-11 shrink-0 items-center px-1.5 text-[11px] font-bold text-primary underline underline-offset-2"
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

                <Button
                    className="mt-[3px] flex h-[49px] w-full items-center justify-center gap-2.5 rounded-[9px] bg-primary text-xs font-bold text-white shadow-[0_7px_16px_rgba(50,104,220,0.17)] hover:bg-blue-dark hover:shadow-[0_9px_20px_rgba(50,104,220,0.23)] disabled:cursor-wait disabled:opacity-65"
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
                </Button>
            </form>

            <Separator.Root className="my-[27px] h-px bg-[#edf0f5]" decorative />
            <p className="m-0 text-center text-[11px] text-[#8994a5]">
                {isRegister ? "Already have an account?" : "New to Northstar?"}
                <button className="ml-[5px] border-0 bg-transparent p-0 text-inherit font-bold text-primary" type="button" onClick={onSwitch}>
                    {isRegister ? "Sign in" : "Create an account"}
                </button>
            </p>
        </AuthLayout>
    );
}

function Topbar({ user, onLogout, onCreatePost, loading, unreadCount = 0 }) {
    const location = useLocation();
    const navigate = useNavigate();
    const [profileMenuOpen, setProfileMenuOpen] = useState(false);
    const [postComposerOpen, setPostComposerOpen] = useState(false);
    const [mobileNavCollapsed, setMobileNavCollapsed] = useState(false);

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

    return (
        <>
            <aside className="sticky top-0 flex h-screen flex-col self-start px-[10px] pb-[18px] pt-[14px] max-[981px]:items-center max-[981px]:px-2 max-[701px]:hidden">
                <Link
                    to={user ? "/home" : "/login"}
                    className="flex min-h-[52px] items-center px-3 no-underline max-[981px]:justify-center max-[981px]:px-0"
                >
                    <Brand compact className="max-[981px]:[&>span:last-child]:hidden" />
                </Link>
                <nav
                    className="mt-4 flex flex-col gap-1 max-[981px]:w-full max-[981px]:items-center"
                    aria-label="Main navigation"
                >
                    {navItems.map((item) => (
                        <Link
                            key={item.to}
                            to={item.to}
                            className={`${sidebarLinkClassName} ${isActive(item) ? "font-bold" : ""}`}
                            aria-current={isActive(item) ? "page" : undefined}
                        >
                            {item.icon}
                            <span className="max-[981px]:hidden">{item.label}</span>
                            {item.badge > 0 && (
                                <span className="inline-flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-primary px-[5px] text-[10px] font-bold text-primary-foreground max-[981px]:absolute max-[981px]:right-0 max-[981px]:top-0 max-[981px]:ml-0">
                                    {item.badge > 99 ? "99+" : item.badge}
                                </span>
                            )}
                        </Link>
                    ))}
                </nav>
                {user && (
                    <>
                        <Button
                            type="button"
                            className="mt-[14px] h-[46px] min-h-[46px] rounded-full px-4 text-[15px] font-bold max-[981px]:size-[52px] max-[981px]:h-[52px] max-[981px]:min-h-0 max-[981px]:px-0 max-[981px]:text-xs"
                            onClick={openPostComposer}
                        >
                            Post
                        </Button>
                        <div className="relative mt-auto">
                            <DropdownMenu
                                modal={false}
                                open={profileMenuOpen}
                                onOpenChange={setProfileMenuOpen}
                            >
                                <DropdownMenuTrigger asChild>
                                    <button
                                        type="button"
                                        className="flex w-full items-center gap-[10px] rounded-full bg-transparent p-2 text-left text-foreground hover:bg-muted max-[981px]:justify-center max-[981px]:py-2"
                                    >
                                        <div className={`avatar ${isAdminUser(user) ? "avatar-admin" : ""}`}>
                                            {user.displayName.slice(0, 1).toUpperCase()}
                                        </div>
                                        <span className="flex min-w-0 flex-col gap-0.5 max-[981px]:hidden">
                                            <strong className={`overflow-hidden text-ellipsis whitespace-nowrap text-xs ${isAdminUser(user) ? "admin-display-name" : ""}`}>
                                                {user.displayName}
                                            </strong>
                                            <small className="overflow-hidden text-ellipsis whitespace-nowrap text-[11px] text-muted-foreground">
                                                @{user.username}
                                            </small>
                                        </span>
                                        <DotsHorizontalIcon className="ml-auto size-[18px] shrink-0 max-[981px]:hidden" />
                                    </button>
                                </DropdownMenuTrigger>
                                <DropdownMenuContent
                                    side="top"
                                    align="start"
                                    sideOffset={10}
                                    className="w-72 p-2"
                                >
                                    <div className="flex items-center gap-[10px] border-b border-border p-2">
                                        <div className={`avatar ${isAdminUser(user) ? "avatar-admin" : ""}`}>
                                            {user.displayName.slice(0, 1).toUpperCase()}
                                        </div>
                                        <div className="flex flex-col gap-0.5">
                                            <strong
                                                className={`text-[13px] text-foreground ${isAdminUser(user) ? "admin-display-name" : ""}`}
                                            >
                                                {user.displayName}
                                            </strong>
                                            <span className="text-xs text-muted-foreground">
                                                @{user.username}
                                            </span>
                                        </div>
                                    </div>
                                    <DropdownMenuItem
                                        disabled={loading}
                                        onSelect={onLogout}
                                        className="mt-1 cursor-pointer"
                                    >
                                        {loading ? "Signing out..." : `Log out @${user.username}`}
                                    </DropdownMenuItem>
                                </DropdownMenuContent>
                            </DropdownMenu>
                        </div>
                    </>
                )}
            </aside>

            <header className="sticky top-0 z-50 hidden h-[58px] grid-cols-[1fr_auto] items-center border-b border-border bg-background/95 px-[14px] backdrop-blur-xl max-[701px]:grid">
                <Link to={user ? "/home" : "/login"} className="flex justify-self-start">
                    <Brand compact className="!text-foreground [&_.brand-mark]:!border-border [&_.brand-mark>span]:!bg-primary [&_.brand-period]:!text-primary" />
                </Link>
                {user ? (
                    <Button
                        type="button"
                        className="h-9 justify-self-end rounded-full px-[15px] text-[13px] font-bold"
                        onClick={openPostComposer}
                    >
                        Post
                    </Button>
                ) : (
                    <Link to="/login" className="justify-self-end text-[13px] font-bold text-primary no-underline">
                        Sign in
                    </Link>
                )}
            </header>

            <nav
                className={`fixed bottom-[calc(12px+env(safe-area-inset-bottom))] left-1/2 z-[70] hidden h-[60px] -translate-x-1/2 items-center justify-between overflow-hidden rounded-full border border-border bg-card shadow-[0_6px_24px_rgba(0,0,0,0.16)] transition-[width,padding,gap] duration-[240ms] motion-reduce:transition-none max-[701px]:flex ${mobileNavCollapsed ? "w-[60px] gap-0 p-[5px]" : "w-[min(460px,calc(100vw-24px))] gap-[3px] p-[6px]"}`}
                data-collapsed={mobileNavCollapsed}
                aria-label="Mobile navigation"
            >
                <Link
                    to={user ? "/home" : "/login"}
                    className={`${mobileNavLinkClassName} ${location.pathname === "/home" ? "bg-muted text-primary" : ""}`}
                    aria-label="Home"
                    aria-current={location.pathname === "/home" ? "page" : undefined}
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
                            className={`${mobileNavLinkClassName} ${isActive(item) ? "bg-muted text-primary" : ""} ${mobileNavCollapsed ? "pointer-events-none basis-0 scale-[0.65] opacity-0" : ""}`}
                            aria-label={item.label}
                            aria-current={isActive(item) ? "page" : undefined}
                            aria-hidden={mobileNavCollapsed}
                            tabIndex={mobileNavCollapsed ? -1 : 0}
                        >
                            {item.icon}
                            {item.badge > 0 && (
                                <span className="absolute right-[calc(50%-12px)] top-[9px] size-2 rounded-full border border-card bg-[#e33d52]" />
                            )}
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
    const [unreadCount, setUnreadCount] = useUnreadNotifications(user, request);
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
                            <div className={dashboardClassName}>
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
                        <div className={dashboardClassName}>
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
                            <div className={dashboardClassName}>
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
                            <div className={dashboardClassName}>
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
                                                className={`${pageContainerClassName} admin-panel-loading-skeleton`}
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
                            <div className={dashboardClassName}>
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
                        <div className={dashboardClassName}>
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
                        <div className={dashboardClassName}>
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
                            <div className={dashboardClassName}>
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
