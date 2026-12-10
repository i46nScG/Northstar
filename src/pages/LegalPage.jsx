import { Link } from "react-router-dom";

const effectiveDate = "December 10, 2026";

const termsPolicy = {
    title: "Terms of Service",
    introduction:
        "These Terms govern your use of this Northstar text-only social network, including its profiles, posts, replies, follows, search, notifications, and moderation features. This instance is operated by [TODO: insert the operator's legal name and contact details].",
    sections: [
        {
            heading: "Accepting these terms and eligibility",
            paragraphs: [
                "When you create an account, you must confirm that you agree to these Terms and the Privacy Policy. The registration process requires both confirmations but does not retain a separate consent record or timestamp.",
                "[TODO: The operator must set the minimum age and any eligibility requirements for this instance, taking applicable law into account.]",
            ],
        },
        {
            heading: "Accounts and account security",
            paragraphs: [
                "Registration requires a unique username, display name, email address, and password. Usernames must be 3–24 characters and use lowercase letters, numbers, or underscores. Display names may be up to 50 characters. Passwords must be 8–72 characters. Signup currently accepts addresses from a configured set of email providers; Northstar does not verify email ownership or provide an email-based password reset.",
                "You can change your username, display name, bio, email address, password, and account privacy setting in Settings. You are responsible for keeping your password secure and for activity performed through your account.",
            ],
        },
        {
            heading: "Posts, replies, and your responsibilities",
            paragraphs: [
                "Posts and replies are text-only and limited to 500 characters. Image, video, attachment, and other media uploads are not supported. You are responsible for the content you submit and must have the rights and permissions needed to post it.",
                "Do not use Northstar to violate the law or another person's rights, threaten or harass people, impersonate others, send spam, attempt to disrupt or gain unauthorized access to the service, or evade its security and rate limits.",
            ],
        },
        {
            heading: "Content rights and removal",
            paragraphs: [
                "You retain any rights you have in content you create. You grant the instance operator a non-exclusive permission to host, store, reproduce, and display that content as needed to operate Northstar, including showing it to the audiences allowed by your privacy settings and enabling search, feeds, replies, and moderation.",
                "You can edit or delete your own posts and replies. Deleting a post can also delete its replies and related records. The operator's administrators can remove content and can suspend, reactivate, or delete accounts. Deleting content cannot recall copies already viewed, copied, or shared by others. A public-feed cache may retain a copy for up to 30 seconds.",
            ],
        },
        {
            heading: "Privacy and interactions",
            paragraphs: [
                "Public-account posts may be shown in public feeds and search results. Private-account posts are available to the account owner, accepted followers, and administrators using moderation access. A pending follow request does not grant access. Private follower and following lists are available to the owner, accepted followers, and administrators.",
                "People who can view content may copy or share it outside Northstar. Privacy settings cannot control copies made after content has been viewed. The home feed can rank eligible posts based on recency, likes, replies, and whether you follow the author.",
            ],
        },
        {
            heading: "Limits, moderation, and availability",
            paragraphs: [
                "To limit abuse, the service rate-limits failed login and registration attempts by request IP address and limits post and reply creation to 30 requests per account in a 15-minute period. These limits may temporarily prevent an action.",
                "Administrators can review user and content information, including private-account content, for moderation. They can suspend or reactivate accounts, remove accounts, posts, or follow relationships, and change administrator roles. Northstar is provided as available; uninterrupted access, permanent availability, and preservation of content are not guaranteed.",
                "Northstar currently has no paid features, subscriptions, or in-app purchases.",
            ],
        },
        {
            heading: "Operator, governing law, and contact",
            paragraphs: [
                "Operator: [TODO: insert the operator's legal name and postal address]. Contact: [TODO: insert a monitored email address or other reliable contact method]. Governing law and venue: [TODO: identify the applicable country or jurisdiction and venue after legal review].",
                "These Terms are effective as of the date shown above. The operator may update them by publishing a revised version here. [TODO: specify how users will be notified of material changes, if required.]",
            ],
        },
    ],
};

const privacyPolicy = {
    title: "Privacy Policy",
    introduction:
        "This policy describes the information handled by this Northstar instance, how the application uses it, and what is visible to other users. The instance operator is [TODO: insert the operator's legal name and contact details].",
    sections: [
        {
            heading: "Information Northstar stores",
            paragraphs: [
                "Account records include an internal user ID, username, display name, email address, bcrypt password hash, bio, public/private setting, role, suspension status, and account creation and update timestamps. The application does not store the submitted password as plain text. Signup requires an email address from a configured provider list, but does not verify email ownership.",
                "Northstar stores text posts and replies (up to 500 characters), their authors and parent posts, timestamps, likes, follow relationships and their pending or accepted status, and notifications. Notifications record their type, recipient, actor, optional related post, read status, and creation time.",
                "Registration requires the user to confirm agreement to these Terms and this Privacy Policy. The current database schema does not store a separate consent record or consent timestamp.",
            ],
        },
        {
            heading: "Information handled during use",
            paragraphs: [
                "The application uses account information to create accounts, authenticate users, update account settings, enforce account roles and suspensions, and display profiles. It uses posts, replies, likes, follows, and their timestamps to provide feeds, search, follow lists, notifications, and administrator moderation and dashboard statistics.",
                "The home feed ranks eligible posts using post age, like and reply counts, and whether the viewer follows the author. These signals do not override visibility rules.",
                "Login and registration attempts are rate-limited by request IP address. Failed authentication attempts are limited to 10 per IP in a 15-minute window. Creating posts and replies is limited to 30 requests per signed-in account in a 15-minute window. The application does not implement a separate request analytics or advertising tracker.",
            ],
        },
        {
            heading: "Profiles, privacy, and administrator access",
            paragraphs: [
                "Public-account posts can appear in feeds and search and can be viewed without signing in. Public profiles, usernames, display names, bios, privacy status, join dates, and follower/following counts can be visible to others. User search may return profile information, including for private accounts; email addresses are not included in regular public profile or search responses.",
                "For a private account, posts and follower/following lists are visible through Northstar to the account owner, accepted followers, and administrators with moderation access. A pending follow request does not provide access. Administrators can access information such as account email addresses, private content, and follow relationships through the admin tools.",
                "Public pages are marked as eligible for search-engine indexing. Northstar cannot control whether third-party search engines index, cache, or later remove information they have accessed. Other users may copy or share content they can view.",
            ],
        },
        {
            heading: "Cookies, sessions, and browser storage",
            paragraphs: [
                "Northstar sets a necessary `sessionId` cookie to keep you signed in. The cookie is HttpOnly, uses SameSite=Lax, is marked Secure in production, and has a 24-hour maximum age. Session data, including the signed-in user details and CSRF token, is held server-side in the configured Redis-compatible store. Logging out destroys the session.",
                "The application uses a session-based CSRF token for requests that change data. It does not use a separate analytics or advertising cookie.",
                "Your light or dark theme choice is stored in this browser's local storage under `northstar-theme`. If there is no saved choice, the page reads your device's color-scheme preference.",
            ],
        },
        {
            heading: "Service providers and external requests",
            paragraphs: [
                "PostgreSQL stores account and social-network records. The database host and its location depend on the operator's configuration: [TODO: identify the database provider, hosting region, and any relevant cross-border processing for this deployment].",
                "Upstash Redis is used by this application for server-side login sessions and a public-feed cache. The feed cache contains serialized public posts and is configured to expire after 30 seconds. Session records are configured to expire with their session cookie, whose maximum age is 24 hours.",
                "Cloudflare Turnstile is used on registration and login to help detect automated traffic. The browser loads Turnstile resources from Cloudflare, and the server sends the verification secret and challenge response token to Cloudflare's verification endpoint. Cloudflare may process associated browser and connection data under its own practices.",
                "The site requests the DM Sans and Manrope fonts from Google Fonts. A browser making those requests sends standard connection information to Google.",
                "The application is configured for Vercel deployment. If this instance is hosted on Vercel, Vercel processes requests and may create platform logs. The actual hosting provider and its log practices depend on the operator's deployment: [TODO: name the hosting provider and describe applicable operational-log retention]. The operator-selected PostgreSQL provider may also process data to provide the database.",
                "The codebase does not include an OAuth provider, email delivery service, payment processor, advertising network, or third-party analytics service. The administrator dashboard does compute operational summaries from Northstar account and activity data.",
            ],
        },
        {
            heading: "Server logs and IP addresses",
            paragraphs: [
                "The application uses the request IP address for login and registration rate limiting. It writes server errors to the runtime console; the hosting platform may retain application or request logs under its own settings. The application does not define a separate retention period for those logs. [TODO: confirm what request, IP, and error data the deployment platform logs and how long it is retained.]",
                "Information is also shared as needed with the service providers described above, with users according to profile and post visibility, and with administrators using moderation tools. The operator may disclose information when legally required or when reasonably necessary to protect the service and its users, subject to applicable law.",
            ],
        },
        {
            heading: "Retention, deletion, and your choices",
            paragraphs: [
                "Account and social-network records remain in the database until changed or removed by an administrator. You can edit profile details, username, email, and password; change privacy settings; and edit or delete your posts and replies. Deleting an account through the admin tools removes associated records according to database relationships, including posts, follows, likes, and notifications.",
                "The application has no self-service account deletion or data-export feature. To request account or data removal, contact the operator at [TODO: insert a monitored privacy/contact email address]. The operator should specify how it handles backups and copies held by service providers: [TODO: add verified backup and deletion timeframes].",
                "Session records have a maximum configured lifetime of 24 hours, and public-feed cache records expire after 30 seconds. The application does not define a general retention period for account data or database backups.",
            ],
        },
        {
            heading: "Children, applicable rights, and policy updates",
            paragraphs: [
                "The application does not currently ask for or verify a user's age. [TODO: the operator must define an age policy and any required protections for children under the laws applicable to this deployment.]",
                "Privacy rights and request procedures depend on the operator's location and the laws that apply. [TODO: identify the operator's jurisdiction and add any required rights, response deadlines, and complaint authority information.]",
                "This policy is effective as of the date shown above. Material updates will be published on this page. Contact the operator at [TODO: insert the operator's privacy contact details] with questions or requests.",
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
