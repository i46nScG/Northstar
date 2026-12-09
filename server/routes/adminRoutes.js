import { Router } from "express";
import {
    deleteAdminFollow,
    deleteAdminPost,
    deleteAdminUser,
    getAdminPosts,
    getAdminStats,
    getAdminUserDetail,
    getAdminUsers,
    updateAdminUserRole,
    updateAdminUserSuspension,
} from "../controllers/adminController.js";
import { requireAdmin, requireAuth } from "../middlewares/auth.js";

const router = Router();

router.use(requireAuth, requireAdmin);

router.get("/stats", getAdminStats);
router.get("/users", getAdminUsers);
router.get("/users/:id", getAdminUserDetail);
router.patch("/users/:id/role", updateAdminUserRole);
router.patch("/users/:id/suspend", updateAdminUserSuspension);
router.delete("/users/:id", deleteAdminUser);
router.delete("/follows/:followId", deleteAdminFollow);
router.get("/posts", getAdminPosts);
router.delete("/posts/:id", deleteAdminPost);

export default router;
