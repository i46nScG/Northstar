const siteverifyUrl = "https://challenges.cloudflare.com/turnstile/v0/siteverify";

export async function requireTurnstile(req, res, next) {
    const secret = process.env.TURNSTILE_SECRET_KEY;
    if (!secret) {
        return res.status(503).json({
            error: "Security verification is not configured on the server.",
        });
    }

    const token = req.body?.turnstileToken;
    if (typeof token !== "string" || token.length === 0 || token.length > 2048) {
        return res.status(400).json({
            error: "Please complete the security check and try again.",
        });
    }

    const response = await fetch(siteverifyUrl, {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({ secret, response: token }),
    });

    if (!response.ok) {
        return res.status(503).json({
            error: "Security verification is temporarily unavailable. Please try again.",
        });
    }

    const verification = await response.json();
    if (verification.success !== true) {
        return res.status(400).json({
            error: "Security verification failed. Please try again.",
        });
    }

    return next();
}
