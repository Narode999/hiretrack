
import Job from "../models/job.js";
import mongoose from "mongoose";

// 1. Create Job
export const createJob = async (req, res) => {
  try {
    const {
      company,
      position,
      location,
      jobType,
      status,
      jobLink,
      appliedDate,
      followUpDate,
    } = req.body;

    if (!company || !position) {
      return res.status(400).json({
        message: "Company and position are required",
      });
    }

    const job = await Job.create({
      company,
      position,
      location,
      jobType,
      status,
      jobLink,
      appliedDate,
      followUpDate: followUpDate || null,
      user: req.user.userId,

      activities: [
        {
          action: "created",
          message: "Job application created",
          toStatus: status || "Applied",
        },
      ],
    });

    res.status(201).json({
      message: "Job application created successfully",
      job,
    });
  } catch (error) {
    console.error("Create Job Error:", error);

    res.status(500).json({
      message: "Failed to create job application",
    });
  }
};

// 2. Get All Jobs
export const getJobs = async (req, res) => {
  try {
    const jobs = await Job.find({
      user: req.user.userId,
    }).sort({ createdAt: -1 });

    res.status(200).json({
      count: jobs.length,
      jobs,
    });
  } catch (error) {
    res.status(500).json({
      message: "Failed to fetch job applications",
      error: error.message,
    });
  }
};

// 3. Get Single Job
export const getJobById = async (req, res) => {
  try {
    const job = await Job.findOne({
      _id: req.params.id,
      user: req.user.userId,
    });

    if (!job) {
      return res.status(404).json({
        message: "Job application not found",
      });
    }

    res.status(200).json({ job });
  } catch (error) {
    res.status(500).json({
      message: "Failed to fetch job application",
      error: error.message,
    });
  }
};

// 4. Update Job
export const updateJob = async (req, res) => {
  if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
    return res.status(400).json({
      message: "Invalid job ID",
    });
  }

  try {
    const job = await Job.findOne({
      _id: req.params.id,
      user: req.user.userId,
    });

    if (!job) {
      return res.status(404).json({
        message: "Job application not found",
      });
    }

    const allowedFields = [
      "company",
      "position",
      "location",
      "jobType",
      "status",
      "jobLink",
      "appliedDate",
      "followUpDate",
    ];

    const updates = {};

    for (const field of allowedFields) {
      if (Object.hasOwn(req.body, field)) {
        updates[field] = req.body[field];
      }
    }

    if (Object.keys(updates).length === 0) {
      return res.status(400).json({
        message: "No valid fields provided for update",
      });
    }

    const oldStatus = job.status;
    const newStatus = updates.status;

    const terminalStatuses = ["Rejected", "Offer"];

    const statusChanged =
      Object.hasOwn(updates, "status") &&
      newStatus !== oldStatus;

    const followUpDateChanged =
      Object.hasOwn(updates, "followUpDate") &&
      String(updates.followUpDate || "") !==
        String(job.followUpDate || "");

    // Re-enable reminder when follow-up date changes
    if (followUpDateChanged) {
      job.followUpEmailSentAt = null;
    }

    // Re-enable reminder when job becomes active again
    if (
      statusChanged &&
      terminalStatuses.includes(oldStatus) &&
      !terminalStatuses.includes(newStatus)
    ) {
      job.followUpEmailSentAt = null;
    }

    Object.assign(job, updates);

    if (statusChanged) {
      job.activities.push({
        action: "status_changed",
        message: `Status changed from ${oldStatus} to ${newStatus}`,
        fromStatus: oldStatus,
        toStatus: newStatus,
      });
    } else {
      job.activities.push({
        action: "updated",
        message: "Job application details updated",
      });
    }

    await job.save();

    res.status(200).json({
      message: "Job application updated successfully",
      job,
    });
  } catch (error) {
    console.error("Update Job Error:", error);

    res.status(500).json({
      message: "Failed to update job application",
    });
  }
};

// 5. Delete Job
export const deleteJob = async (req, res) => {
  if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
    return res.status(400).json({
      message: "Invalid job ID",
    });
  }

  try {
    const job = await Job.findOneAndDelete({
      _id: req.params.id,
      user: req.user.userId,
    });

    if (!job) {
      return res.status(404).json({
        message: "Job application not found",
      });
    }

    res.status(200).json({
      message: "Job application deleted successfully",
    });
  } catch (error) {
    res.status(500).json({
      message: "Failed to delete job application",
      error: error.message,
    });
  }
};
