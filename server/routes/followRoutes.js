import { Router } from "express";
import {
    acceptFollowRequest,
    followUser,
    getFollowRequests,
    rejectFollowRequest,
    unfollowUser,
} from "../controllers/followController.js";
import { requireAuth } from "../middlewares/auth.js";

const router = Router();

router.use(requireAuth);

router.get("/requests", getFollowRequests);
router.post("/requests/:followId/accept", acceptFollowRequest);
router.delete("/requests/:followId", rejectFollowRequest);
router.post("/:username", followUser);
router.delete("/:username", unfollowUser);

export default router;
