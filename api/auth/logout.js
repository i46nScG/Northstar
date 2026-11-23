import app from "../../server/app.js";

export default function logoutHandler(req, res) {
    req.url = "/api/auth/logout";
    return app(req, res);
}
