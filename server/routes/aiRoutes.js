import express from "express";
import { analyzeJobMatch } from "../controllers/aiController.js";
import authMiddleware from "../middleware/authmiddleware.js";

const router = express.Router();

router.post("/job-match", authMiddleware, analyzeJobMatch);

export default router;