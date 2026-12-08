import { Router } from "express";
import {
    acceptFollowRequest,
    followUser,
    getFollowers,
    getFollowing,
    getFollowRequests,
    rejectFollowRequest,
    removeFollower,
    unfollowUser,
} from "../controllers/followController.js";
import { requireAuth } from "../middlewares/auth.js";

const router = Router();

router.get("/:username/followers", getFollowers);
router.get("/:username/following", getFollowing);

router.use(requireAuth);

router.get("/requests", getFollowRequests);
router.post("/requests/:followId/accept", acceptFollowRequest);
router.delete("/requests/:followId", rejectFollowRequest);
router.delete("/followers/:username", removeFollower);
router.post("/:username", followUser);
router.delete("/:username", unfollowUser);

export default router;
