import { Router } from "express";
import { getMe, login, logout, register } from "../controllers/authController.js";
import { authLimiter, requireAuth } from "../middlewares/auth.js";
import { requireTurnstile } from "../middlewares/turnstile.js";

const router = Router();

router.get("/me", getMe);
router.post("/register", authLimiter, requireTurnstile, register);
router.post("/login", authLimiter, requireTurnstile, login);
router.post("/logout", requireAuth, logout);

export default router;
