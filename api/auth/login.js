import app from "../../server/app.js";

export default function loginHandler(req, res) {
    req.url = "/api/auth/login";
    return app(req, res);
}
