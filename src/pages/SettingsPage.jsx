import { useState } from "react";
import { CheckCircledIcon } from "@radix-ui/react-icons";
import { Link } from "react-router-dom";
import { useTheme } from "../context/ThemeContext";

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
        <main className="page-container">
            <div className="page-header">
                <div>
                    <span className="eyebrow">ACCOUNT CONFIGURATION</span>
                    <h1>Settings</h1>
                </div>
            </div>

            {feedback.text && (
                <div
                    className={`notice ${
                        feedback.type === "success" ? "notice-success" : "notice-error"
                    }`}
                    style={{ marginBottom: 20 }}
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
                    <div className="toggle-row">
                        <div className="settings-card-header" style={{ marginBottom: 0 }}>
                            <h2>Appearance</h2>
                            <p>
                                Currently using{" "}
                                <strong>{theme === "dark" ? "Dark" : "Light"}</strong> mode.
                            </p>
                        </div>
                        <button
                            type="button"
                            className="switch-btn"
                            data-checked={theme === "dark"}
                            onClick={toggleTheme}
                            aria-label="Toggle dark mode"
                        >
                            <span className="switch-thumb" />
                        </button>
                    </div>
                </section>

                <section className="settings-card">
                    <div className="settings-card-header">
                        <h2>Profile</h2>
                        <p>Display name is flexible and shown on your profile.</p>
                    </div>
                    <form
                        className="settings-form"
                        onSubmit={(e) => {
                            e.preventDefault();
                            runUpdate("profile", "/api/account/profile", {
                                displayName,
                                bio,
                            });
                        }}
                    >
                        <div className="field">
                            <label className="field-label" htmlFor="set-displayName">
                                Display Name
                            </label>
                            <div className="input-wrap">
                                <input
                                    id="set-displayName"
                                    value={displayName}
                                    onChange={(e) => setDisplayName(e.target.value)}
                                    maxLength={50}
                                    required
                                />
                            </div>
                        </div>
                        <div className="field">
                            <label className="field-label" htmlFor="set-bio">
                                Bio
                            </label>
                            <textarea
                                id="set-bio"
                                className="textarea-field"
                                value={bio}
                                onChange={(e) => setBio(e.target.value)}
                                placeholder="Tell people a little about yourself..."
                                maxLength={160}
                            />
                        </div>
                        <button
                            className="btn-primary"
                            type="submit"
                            disabled={busySection === "profile"}
                        >
                            {busySection === "profile" ? "Saving..." : "Save profile"}
                        </button>
                    </form>
                </section>

                <section className="settings-card">
                    <div className="settings-card-header">
                        <h2>Username</h2>
                        <p>
                            Used for your profile URL (/user/{username || "username"}). Lowercase
                            letters, numbers, and underscores only.
                        </p>
                    </div>
                    <form
                        className="settings-form"
                        onSubmit={(e) => {
                            e.preventDefault();
                            runUpdate("username", "/api/account/username", {
                                username,
                            });
                        }}
                    >
                        <div className="field">
                            <label className="field-label" htmlFor="set-username">
                                Username
                            </label>
                            <div className="input-wrap">
                                <input
                                    id="set-username"
                                    value={username}
                                    onChange={(e) => setUsername(e.target.value.toLowerCase())}
                                    maxLength={24}
                                    required
                                />
                            </div>
                        </div>
                        <button
                            className="btn-primary"
                            type="submit"
                            disabled={busySection === "username"}
                        >
                            {busySection === "username" ? "Updating..." : "Update username"}
                        </button>
                    </form>
                </section>

                <section className="settings-card">
                    <div className="toggle-row">
                        <div className="settings-card-header" style={{ marginBottom: 0 }}>
                            <h2>Private Account</h2>
                            <p>When private, only approved followers can view your posts.</p>
                        </div>
                        <button
                            type="button"
                            className="switch-btn"
                            data-checked={Boolean(user.isPrivate)}
                            disabled={busySection === "privacy"}
                            onClick={() =>
                                runUpdate("privacy", "/api/account/privacy", {
                                    isPrivate: !user.isPrivate,
                                })
                            }
                            aria-label="Toggle private account"
                        >
                            <span className="switch-thumb" />
                        </button>
                    </div>
                </section>

                <section className="settings-card">
                    <div className="settings-card-header">
                        <h2>Email Address</h2>
                        <p>Confirm your current password to change your email.</p>
                    </div>
                    <form
                        className="settings-form"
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
                            <label className="field-label" htmlFor="set-email">
                                Email
                            </label>
                            <div className="input-wrap">
                                <input
                                    id="set-email"
                                    type="email"
                                    value={email}
                                    onChange={(e) => setEmail(e.target.value)}
                                    required
                                />
                            </div>
                        </div>
                        <div className="field">
                            <label className="field-label" htmlFor="set-email-password">
                                Current Password
                            </label>
                            <div className="input-wrap">
                                <input
                                    id="set-email-password"
                                    type="password"
                                    value={emailPassword}
                                    onChange={(e) => setEmailPassword(e.target.value)}
                                    required
                                />
                            </div>
                        </div>
                        <button
                            className="btn-primary"
                            type="submit"
                            disabled={busySection === "email"}
                        >
                            {busySection === "email" ? "Updating..." : "Update email"}
                        </button>
                    </form>
                </section>

                <section className="settings-card">
                    <div className="settings-card-header">
                        <h2>Change Password</h2>
                        <p>Choose a strong password (8–72 characters).</p>
                    </div>
                    <form
                        className="settings-form"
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
                            <label className="field-label" htmlFor="set-current-pw">
                                Current Password
                            </label>
                            <div className="input-wrap">
                                <input
                                    id="set-current-pw"
                                    type="password"
                                    value={currentPassword}
                                    onChange={(e) => setCurrentPassword(e.target.value)}
                                    required
                                />
                            </div>
                        </div>
                        <div className="field">
                            <label className="field-label" htmlFor="set-new-pw">
                                New Password
                            </label>
                            <div className="input-wrap">
                                <input
                                    id="set-new-pw"
                                    type="password"
                                    value={newPassword}
                                    onChange={(e) => setNewPassword(e.target.value)}
                                    minLength={8}
                                    maxLength={72}
                                    required
                                />
                            </div>
                        </div>
                        <button
                            className="btn-primary"
                            type="submit"
                            disabled={busySection === "password"}
                        >
                            {busySection === "password" ? "Updating..." : "Update password"}
                        </button>
                    </form>
                </section>

                <section className="settings-card">
                    <div className="settings-card-header">
                        <h2>Sign out</h2>
                        <p>Sign out of your Northstar account on this device.</p>
                    </div>
                    <button
                        type="button"
                        className="settings-logout-button"
                        onClick={onLogout}
                        disabled={logoutLoading}
                    >
                        {logoutLoading ? "Signing out..." : "Log out"}
                    </button>
                </section>
            </div>
            <nav className="settings-legal-links" aria-label="Legal policies">
                <Link to="/terms">Terms of Service</Link>
                <Link to="/privacy">Privacy Policy</Link>
            </nav>
        </main>
    );
}
