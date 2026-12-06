import { Router } from "express";
import {
    getNotifications,
    markNotificationsRead,
} from "../controllers/notificationController.js";
import { requireAuth } from "../middlewares/auth.js";

const router = Router();

router.use(requireAuth);

router.get("/", getNotifications);
router.patch("/read", markNotificationsRead);

export default router;
