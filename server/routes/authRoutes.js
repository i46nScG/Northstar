import { Router } from "express";
import { getMe, login, logout, register } from "../controllers/authController.js";
import { authLimiter, requireAuth } from "../middlewares/auth.js";

const router = Router();

router.get("/me", getMe);
router.post("/register", authLimiter, register);
router.post("/login", authLimiter, login);
router.post("/logout", requireAuth, logout);

export default router;
