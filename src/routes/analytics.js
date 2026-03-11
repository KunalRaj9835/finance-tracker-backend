import express from "express";
import { getAnalytics } from "../controllers/analyticsController.js";
import { verifyToken } from "../middleware/auth.js";
import { analyticsLimiter } from "../middleware/rateLimiter.js";

const router = express.Router();

router.get("/",verifyToken,analyticsLimiter,getAnalytics);

export default router;