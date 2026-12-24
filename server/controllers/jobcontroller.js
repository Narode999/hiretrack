
import Job from "../models/Job.js";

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
      user: req.user.userId,
    });

    res.status(201).json({
      message: "Job application created successfully",
      job,
    });
  } catch (error) {
    res.status(500).json({
      message: "Failed to create job application",
      error: error.message,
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
  try {
    const job = await Job.findOneAndUpdate(
      {
        _id: req.params.id,
        user: req.user.userId,
      },
      req.body,
      {
        new: true,
        runValidators: true,
      }
    );

    if (!job) {
      return res.status(404).json({
        message: "Job application not found",
      });
    }

    res.status(200).json({
      message: "Job application updated successfully",
      job,
    });
  } catch (error) {
    res.status(500).json({
      message: "Failed to update job application",
      error: error.message,
    });
  }
};

// 5. Delete Job
export const deleteJob = async (req, res) => {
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
