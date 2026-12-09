import { Link } from "react-router-dom";

const effectiveDate = "December 8, 2026";

const termsPolicy = {
    title: "Terms of Service",
    introduction:
        "Northstar is a text-only social network for sharing short posts, replying, liking, and following people. These terms apply when you use this Northstar service.",
    sections: [
        {
            heading: "Your account",
            paragraphs: [
                "Registration asks for an email address, a display name, and a unique username. Usernames are 3 to 24 characters and may contain lowercase letters, numbers, and underscores. Northstar does not currently verify email ownership. Keep your password private and use your account responsibly.",
                "You can update your profile, email address, password, and account privacy setting in Settings.",
            ],
        },
        {
            heading: "Posts and conduct",
            paragraphs: [
                "Posts and replies are text-only and limited to 500 characters. Image, video, and other media uploads are not supported.",
                "You are responsible for what you post and how you use Northstar. Do not use the service to break the law, threaten or harass others, impersonate someone, spam people, violate another person's rights, or interfere with the service.",
            ],
        },
        {
            heading: "Visibility and interactions",
            paragraphs: [
                "Posts from public accounts can be viewed without signing in. For a private account, posts are limited to the account owner and followers whose requests have been accepted. A pending follow request does not grant access.",
                "People who can see your posts may copy or share them outside Northstar. Account privacy cannot control what someone does with content they have already seen.",
            ],
        },
        {
            heading: "Your content",
            paragraphs: [
                "You keep your rights to the content you create. You give the Northstar operator permission to store, process, and display that content as needed to provide the service and according to your visibility settings.",
                "You can delete posts and replies you created. Deleting a post may also remove its replies and related interactions. Public feed copies may remain in a short-lived cache for up to 30 seconds. Copies already seen or made by other people cannot be recalled.",
            ],
        },
        {
            heading: "How the feed works",
            paragraphs: [
                "The home feed may rank recent posts using their age, likes, replies, and whether you follow the author. Ranking does not change the visibility rules for public and private accounts.",
                "Northstar may limit some actions to protect the service from excessive or abusive use.",
            ],
        },
        {
            heading: "Service changes",
            paragraphs: [
                "Northstar is provided as available. Features may change, and uninterrupted access or permanent preservation of content is not guaranteed.",
            ],
        },
        {
            heading: "Questions",
            paragraphs: [
                "Northstar is operated by the person or organization hosting this instance. Contact that operator through the contact method provided for this deployment if you have questions about these terms.",
            ],
        },
    ],
};

const privacyPolicy = {
    title: "Privacy Policy",
    introduction:
        "This policy explains what information Northstar handles, how the service uses it, and what other people can see. Northstar is operated by the person or organization hosting this instance.",
    sections: [
        {
            heading: "Information you provide",
            paragraphs: [
                "When you register, Northstar receives your username, display name, email address, and password. Passwords are stored as bcrypt hashes, not as plain text. You can also add a bio and choose whether your account is public or private.",
                "Northstar stores the text of your posts and replies, along with likes, follows, follow requests, notifications, and the dates associated with these actions.",
                "Your email address is used for sign-in and account settings; it is not included in public profile or search results.",
            ],
        },
        {
            heading: "How information is used",
            paragraphs: [
                "The service uses this information to create and secure accounts, show profiles and posts, apply privacy settings, provide search and feeds, and deliver follow, like, and reply notifications.",
                "The home feed can use post age, likes, replies, and whether you follow an author to rank eligible posts.",
            ],
        },
        {
            heading: "What other people can see",
            paragraphs: [
                "Public posts can appear in the home feed and search and may be viewed without an account. Public profiles have visible follower and following lists. For private accounts, only the owner and accepted followers can view those lists and posts. Usernames, display names, bios, privacy status, join dates, and follower counts may still appear on profiles or in search.",
                "Only you and followers you have accepted can view posts from your private account through Northstar. Information already seen by another user may be copied or shared by them.",
            ],
        },
        {
            heading: "Cookies and session security",
            paragraphs: [
                "Northstar uses a necessary session cookie to keep you signed in. It is HttpOnly, uses SameSite=Lax, is marked Secure in production, and is configured to expire after 24 hours. Logging out destroys the session.",
                "The service also uses session-based CSRF protection for requests that change data. Login and registration requests are rate-limited; the server temporarily uses request information such as IP address to apply these limits.",
                "Your light or dark theme preference is saved in this browser's local storage. If you have not chosen a theme, Northstar follows your device's color preference.",
            ],
        },
        {
            heading: "Storage and service providers",
            paragraphs: [
                "Account and social-network data are stored in PostgreSQL. Login sessions and a short-lived public-feed cache use a Redis-compatible service. Public-feed cache entries are configured to expire after 30 seconds.",
                "The site loads fonts from Google Fonts. When your browser fetches those fonts, Google may receive standard connection information. Login and registration use Cloudflare Turnstile; Cloudflare processes verification and browser data to help detect automated traffic. The hosting and database providers selected by the operator may also process information to run this instance.",
            ],
        },
        {
            heading: "When information is shared",
            paragraphs: [
                "Information is visible to other users according to your account and post privacy settings. The operator may also share necessary information with service providers that host or operate this instance, or when disclosure is required by law or needed to protect the service and its users.",
            ],
        },
        {
            heading: "Analytics and advertising",
            paragraphs: [
                "The current Northstar application does not include an advertising or analytics feature. The hosting operator or infrastructure providers may handle technical connection or error information under their own practices.",
            ],
        },
        {
            heading: "Retention and your choices",
            paragraphs: [
                "Account and social-network data remain in the service database until the operator removes them. You can edit profile details, change account privacy, and delete posts or replies you created in the app.",
                "The current app does not provide self-service account deletion or a data-export tool. To request account or data removal, contact the person or organization operating this Northstar instance. Short-lived session and cache data may remain until they expire.",
            ],
        },
        {
            heading: "Policy changes and questions",
            paragraphs: [
                "If this policy changes, the updated text and effective date will appear here.",
                "For privacy questions or requests, contact the operator of this Northstar deployment through the contact method they provide.",
            ],
        },
    ],
};

function PolicyDocument({ policy, type, user }) {
    return (
        <div className="legal-shell">
            <header className="legal-header">
                <Link
                    to={user ? "/home" : "/login"}
                    className="legal-brand"
                    aria-label="Northstar home"
                >
                    northstar<span>.</span>
                </Link>
                <nav aria-label="Legal and account links">
                    <Link to="/terms" aria-current={type === "terms" ? "page" : undefined}>
                        Terms of Service
                    </Link>
                    <Link to="/privacy" aria-current={type === "privacy" ? "page" : undefined}>
                        Privacy Policy
                    </Link>
                    {user ? (
                        <Link to="/settings">Settings</Link>
                    ) : (
                        <>
                            <Link to="/login">Sign in</Link>
                            <Link to="/register">Create account</Link>
                        </>
                    )}
                </nav>
            </header>

            <main className="legal-document">
                <span className="eyebrow">NORTHSTAR · LEGAL</span>
                <h1>{policy.title}</h1>
                <p className="legal-effective-date">Effective date: {effectiveDate}</p>
                <p className="legal-introduction">{policy.introduction}</p>

                {policy.sections.map((section) => (
                    <section className="legal-section" key={section.heading}>
                        <h2>{section.heading}</h2>
                        {section.paragraphs.map((paragraph) => (
                            <p key={paragraph}>{paragraph}</p>
                        ))}
                    </section>
                ))}
            </main>
        </div>
    );
}

export function TermsPage({ user }) {
    return <PolicyDocument policy={termsPolicy} type="terms" user={user} />;
}

export function PrivacyPage({ user }) {
    return <PolicyDocument policy={privacyPolicy} type="privacy" user={user} />;
}
