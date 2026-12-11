import { useState } from "react";
import { CheckCircledIcon } from "@radix-ui/react-icons";
import { Link } from "react-router-dom";
import { useTheme } from "../context/ThemeContext";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import { Textarea } from "../components/ui/textarea";
import { Switch } from "../components/ui/switch";
import {
    pageContainerClassName,
    pageHeaderClassName,
    pageTitleClassName,
} from "../lib/layout";

export default function SettingsPage({
    user,
    onUserUpdate,
    apiRequest,
    onLogout,
    logoutLoading,
    logoutError,
}) {
    const { theme, toggleTheme } = useTheme();

    const [displayName, setDisplayName] = useState(user.displayName || "");
    const [bio, setBio] = useState(user.bio || "");
    const [username, setUsername] = useState(user.username || "");
    const [email, setEmail] = useState(user.email || "");
    const [emailPassword, setEmailPassword] = useState("");
    const [currentPassword, setCurrentPassword] = useState("");
    const [newPassword, setNewPassword] = useState("");

    const [busySection, setBusySection] = useState("");
    const [feedback, setFeedback] = useState({ type: "", text: "" });

    async function runUpdate(section, url, body, onSuccess) {
        setBusySection(section);
        setFeedback({ type: "", text: "" });
        try {
            const data = await apiRequest(url, {
                method: "PATCH",
                body: JSON.stringify(body),
            });
            if (data.user) onUserUpdate(data.user);
            if (onSuccess) onSuccess(data);
            setFeedback({ type: "success", text: data.message });
        } catch (err) {
            setFeedback({ type: "error", text: err.message });
        } finally {
            setBusySection("");
        }
    }

    return (
        <main className={pageContainerClassName}>
            <div className={pageHeaderClassName}>
                <div>
                    <span className="eyebrow">ACCOUNT CONFIGURATION</span>
                    <h1 className={pageTitleClassName}>Settings</h1>
                </div>
            </div>

            {feedback.text && (
                <div
                    className={`notice ${
                        feedback.type === "success" ? "notice-success" : "notice-error"
                    } mb-5`}
                >
                    {feedback.type === "success" && <CheckCircledIcon />}
                    {feedback.text}
                </div>
            )}

            {logoutError && (
                <div className="notice notice-error" role="alert">
                    {logoutError}
                </div>
            )}

            <div className="settings-stack">
                <section className="settings-card">
                    <div className="flex flex-wrap items-center justify-between gap-4">
                        <div className="mb-0">
                            <h2 className="mb-1 font-[Manrope,sans-serif] text-base text-foreground">
                                Appearance
                            </h2>
                            <p className="m-0 text-xs text-muted-foreground">
                                Currently using{" "}
                                <strong>{theme === "dark" ? "Dark" : "Light"}</strong> mode.
                            </p>
                        </div>
                        <Switch
                            checked={theme === "dark"}
                            onCheckedChange={toggleTheme}
                            aria-label="Toggle dark mode"
                        />
                    </div>
                </section>

                <section className="settings-card">
                    <div className="mb-[18px]">
                        <h2 className="mb-1 font-[Manrope,sans-serif] text-base text-foreground">
                            Profile
                        </h2>
                        <p className="m-0 text-xs text-muted-foreground">
                            Display name is flexible and shown on your profile.
                        </p>
                    </div>
                    <form
                        className="flex flex-col gap-4"
                        onSubmit={(e) => {
                            e.preventDefault();
                            runUpdate("profile", "/api/account/profile", {
                                displayName,
                                bio,
                            });
                        }}
                    >
                        <div className="field">
                            <label className="text-xs font-bold text-foreground" htmlFor="set-displayName">
                                Display Name
                            </label>
                            <Input
                                id="set-displayName"
                                className="h-12"
                                value={displayName}
                                onChange={(e) => setDisplayName(e.target.value)}
                                maxLength={50}
                                required
                            />
                        </div>
                        <div className="field">
                            <label className="text-xs font-bold text-foreground" htmlFor="set-bio">
                                Bio
                            </label>
                            <Textarea
                                id="set-bio"
                                value={bio}
                                onChange={(e) => setBio(e.target.value)}
                                placeholder="Tell people a little about yourself..."
                                maxLength={160}
                            />
                        </div>
                        <Button
                            className="self-start"
                            type="submit"
                            disabled={busySection === "profile"}
                        >
                            {busySection === "profile" ? "Saving..." : "Save profile"}
                        </Button>
                    </form>
                </section>

                <section className="settings-card">
                    <div className="mb-[18px]">
                        <h2 className="mb-1 font-[Manrope,sans-serif] text-base text-foreground">
                            Username
                        </h2>
                        <p className="m-0 text-xs text-muted-foreground">
                            Used for your profile URL (/user/{username || "username"}). Lowercase
                            letters, numbers, and underscores only.
                        </p>
                    </div>
                    <form
                        className="flex flex-col gap-4"
                        onSubmit={(e) => {
                            e.preventDefault();
                            runUpdate("username", "/api/account/username", {
                                username,
                            });
                        }}
                    >
                        <div className="field">
                            <label className="text-xs font-bold text-foreground" htmlFor="set-username">
                                Username
                            </label>
                            <Input
                                id="set-username"
                                className="h-12"
                                value={username}
                                onChange={(e) => setUsername(e.target.value.toLowerCase())}
                                maxLength={24}
                                required
                            />
                        </div>
                        <Button
                            className="self-start"
                            type="submit"
                            disabled={busySection === "username"}
                        >
                            {busySection === "username" ? "Updating..." : "Update username"}
                        </Button>
                    </form>
                </section>

                <section className="settings-card">
                    <div className="flex flex-wrap items-center justify-between gap-4">
                        <div className="mb-0">
                            <h2 className="mb-1 font-[Manrope,sans-serif] text-base text-foreground">
                                Private Account
                            </h2>
                            <p className="m-0 text-xs text-muted-foreground">
                                When private, only approved followers can view your posts.
                            </p>
                        </div>
                        <Switch
                            checked={Boolean(user.isPrivate)}
                            disabled={busySection === "privacy"}
                            onCheckedChange={() =>
                                runUpdate("privacy", "/api/account/privacy", {
                                    isPrivate: !user.isPrivate,
                                })
                            }
                            aria-label="Toggle private account"
                        />
                    </div>
                </section>

                <section className="settings-card">
                    <div className="mb-[18px]">
                        <h2 className="mb-1 font-[Manrope,sans-serif] text-base text-foreground">
                            Email Address
                        </h2>
                        <p className="m-0 text-xs text-muted-foreground">
                            Confirm your current password to change your email.
                        </p>
                    </div>
                    <form
                        className="flex flex-col gap-4"
                        onSubmit={(e) => {
                            e.preventDefault();
                            runUpdate(
                                "email",
                                "/api/account/email",
                                { email, currentPassword: emailPassword },
                                () => setEmailPassword(""),
                            );
                        }}
                    >
                        <div className="field">
                            <label className="text-xs font-bold text-foreground" htmlFor="set-email">
                                Email
                            </label>
                            <Input
                                id="set-email"
                                className="h-12"
                                type="email"
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                required
                            />
                        </div>
                        <div className="field">
                            <label className="text-xs font-bold text-foreground" htmlFor="set-email-password">
                                Current Password
                            </label>
                            <Input
                                id="set-email-password"
                                className="h-12"
                                type="password"
                                value={emailPassword}
                                onChange={(e) => setEmailPassword(e.target.value)}
                                required
                            />
                        </div>
                        <Button
                            className="self-start"
                            type="submit"
                            disabled={busySection === "email"}
                        >
                            {busySection === "email" ? "Updating..." : "Update email"}
                        </Button>
                    </form>
                </section>

                <section className="settings-card">
                    <div className="mb-[18px]">
                        <h2 className="mb-1 font-[Manrope,sans-serif] text-base text-foreground">
                            Change Password
                        </h2>
                        <p className="m-0 text-xs text-muted-foreground">
                            Choose a strong password (8–72 characters).
                        </p>
                    </div>
                    <form
                        className="flex flex-col gap-4"
                        onSubmit={(e) => {
                            e.preventDefault();
                            runUpdate(
                                "password",
                                "/api/account/password",
                                { currentPassword, newPassword },
                                () => {
                                    setCurrentPassword("");
                                    setNewPassword("");
                                },
                            );
                        }}
                    >
                        <div className="field">
                            <label className="text-xs font-bold text-foreground" htmlFor="set-current-pw">
                                Current Password
                            </label>
                            <Input
                                id="set-current-pw"
                                className="h-12"
                                type="password"
                                value={currentPassword}
                                onChange={(e) => setCurrentPassword(e.target.value)}
                                required
                            />
                        </div>
                        <div className="field">
                            <label className="text-xs font-bold text-foreground" htmlFor="set-new-pw">
                                New Password
                            </label>
                            <Input
                                id="set-new-pw"
                                className="h-12"
                                type="password"
                                value={newPassword}
                                onChange={(e) => setNewPassword(e.target.value)}
                                minLength={8}
                                maxLength={72}
                                required
                            />
                        </div>
                        <Button
                            className="self-start"
                            type="submit"
                            disabled={busySection === "password"}
                        >
                            {busySection === "password" ? "Updating..." : "Update password"}
                        </Button>
                    </form>
                </section>

                <section className="settings-card">
                    <div className="mb-[18px]">
                        <h2 className="mb-1 font-[Manrope,sans-serif] text-base text-foreground">
                            Sign out
                        </h2>
                        <p className="m-0 text-xs text-muted-foreground">
                            Sign out of your Northstar account on this device.
                        </p>
                    </div>
                    <Button
                        type="button"
                        className="min-h-11"
                        variant="destructive"
                        onClick={onLogout}
                        disabled={logoutLoading}
                    >
                        {logoutLoading ? "Signing out..." : "Log out"}
                    </Button>
                </section>
            </div>
            <nav className="mt-6 flex flex-wrap gap-x-[18px] gap-y-3" aria-label="Legal policies">
                <Link
                    className="text-xs text-muted-foreground underline underline-offset-[3px] hover:text-primary"
                    to="/terms"
                >
                    Terms of Service
                </Link>
                <Link
                    className="text-xs text-muted-foreground underline underline-offset-[3px] hover:text-primary"
                    to="/privacy"
                >
                    Privacy Policy
                </Link>
            </nav>
        </main>
    );
}
