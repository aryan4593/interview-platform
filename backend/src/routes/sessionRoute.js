import express from "express";
import { protectRoute } from "../middleware/protectRoute.js";
import { createSession, endSession, getActiveSessions, getMyRecentSessions, getSessionById, joinSession } from "../controllers/sessionController.js";
import mongoose from "mongoose";
const router = express.Router();

router.param("id", (req, res, next, id) => {
    if (!mongoose.isObjectIdOrHexString(id)) return res.status(400).json({ message: "Invalid session ID" });
    next();
});

router.post('/', protectRoute ,createSession);
router.get('/active', protectRoute ,getActiveSessions);
router.get('/my-recent', protectRoute ,getMyRecentSessions);

router.get('/:id', protectRoute ,getSessionById);
router.post('/:id/join', protectRoute ,joinSession);
router.post('/:id/end', protectRoute ,endSession);

export default router;
