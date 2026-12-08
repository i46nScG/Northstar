import { Router } from "express";
import {
    createPost,
    createReply,
    deletePost,
    getHomeFeed,
    getPostDetail,
    getUserPosts,
    getUserReplies,
    likePost,
    unlikePost,
    updatePost,
} from "../controllers/postController.js";
import { postLimiter, requireAuth } from "../middlewares/auth.js";

const router = Router();

router.get("/", getHomeFeed);
router.get("/user/:username/replies", getUserReplies);
router.get("/user/:username", getUserPosts);
router.get("/:id", getPostDetail);
router.post("/", requireAuth, postLimiter, createPost);
router.post("/:id/replies", requireAuth, postLimiter, createReply);
router.post("/:id/like", requireAuth, likePost);
router.delete("/:id/like", requireAuth, unlikePost);
router.patch("/:id", requireAuth, updatePost);
router.delete("/:id", requireAuth, deletePost);

export default router;
