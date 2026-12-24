
import express from "express";
import authMiddleware from "../middleware/authmiddleware.js";

import {
  createJob,
  getJobs,
  getJobById,
  updateJob,
  deleteJob,
} from "../controllers/jobController.js";

const router = express.Router();

// Create job
router.post("/", authMiddleware, createJob);

// Get all jobs
router.get("/", authMiddleware, getJobs);

// Get single job
router.get("/:id", authMiddleware, getJobById);

// Update job
router.put("/:id", authMiddleware, updateJob);

// Delete job
router.delete("/:id", authMiddleware, deleteJob);

export default router;
