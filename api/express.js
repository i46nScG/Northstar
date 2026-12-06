import app from "../server/app.js";

export default function expressHandler(req, res) {
    const requestUrl = new URL(req.url, `http://${req.headers.host || "localhost"}`);
    const apiPath = requestUrl.searchParams.get("__path");

    if (!apiPath?.startsWith("/") || apiPath.startsWith("//")) {
        return res.status(404).json({ error: "Endpoint not found." });
    }

    requestUrl.searchParams.delete("__path");
    req.url = `/api${apiPath}${requestUrl.search}`;

    return app(req, res);
}
