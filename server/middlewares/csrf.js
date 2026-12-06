import { randomBytes, timingSafeEqual } from "node:crypto";

export function createCsrfToken(req) {
    if (!req.session.csrfToken) {
        req.session.csrfToken = randomBytes(32).toString("hex");
    }
    return req.session.csrfToken;
}

export function csrfProtection(req, res, next) {
    if (["GET", "HEAD", "OPTIONS"].includes(req.method)) return next();

    const expectedToken = req.session.csrfToken;
    const submittedToken = req.get("x-csrf-token");

    if (!expectedToken || typeof submittedToken !== "string") {
        return res
            .status(403)
            .json({ error: "Invalid security token. Refresh and try again." });
    }

    const expected = Buffer.from(expectedToken);
    const submitted = Buffer.from(submittedToken);

    if (
        expected.length !== submitted.length ||
        !timingSafeEqual(expected, submitted)
    ) {
        return res
            .status(403)
            .json({ error: "Invalid security token. Refresh and try again." });
    }

    next();
}
