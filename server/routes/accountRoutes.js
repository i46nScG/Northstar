import { Router } from "express";
import {
    updateEmail,
    updatePassword,
    updatePrivacy,
    updateProfile,
    updateUsername,
} from "../controllers/accountController.js";
import { requireAuth } from "../middlewares/auth.js";

const router = Router();

router.use(requireAuth);

router.patch("/profile", updateProfile);
router.patch("/username", updateUsername);
router.patch("/email", updateEmail);
router.patch("/password", updatePassword);
router.patch("/privacy", updatePrivacy);

export default router;
