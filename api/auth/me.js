import app from "../../server/app.js";

export default function authMeHandler(req, res) {
    req.url = "/api/auth/me";
    return app(req, res);
}
