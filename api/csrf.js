import app from "../server/app.js";

export default function csrfHandler(req, res) {
    req.url = "/api/csrf";
    return app(req, res);
}
