
import mongoose from "mongoose";

const activitySchema = new mongoose.Schema(
  {
    action: {
      type: String,
      enum: ["created", "status_changed", "updated"],
      required: true,
    },

    message: {
      type: String,
      required: true,
      trim: true,
    },

    fromStatus: {
      type: String,
      enum: ["Applied", "Interview", "Rejected", "Offer"],
      default: null,
    },

    toStatus: {
      type: String,
      enum: ["Applied", "Interview", "Rejected", "Offer"],
      default: null,
    },

    changedAt: {
      type: Date,
      default: Date.now,
    },
  },
  {
    timestamps: false,
  }
);

const jobSchema = new mongoose.Schema(
  {
    company: {
      type: String,
      required: true,
      trim: true,
    },

    position: {
      type: String,
      required: true,
      trim: true,
    },

    location: {
      type: String,
      trim: true,
      default: "",
    },

    jobType: {
      type: String,
      enum: ["Full-time", "Internship", "Part-time", "Remote"],
      default: "Full-time",
    },

    status: {
      type: String,
      enum: ["Applied", "Interview", "Rejected", "Offer"],
      default: "Applied",
    },

    jobLink: {
      type: String,
      trim: true,
      default: "",
    },


    appliedDate: {
      type: Date,
      default: Date.now,
    },
    
    followUpDate: {
  type: Date,
  default: null,
},

followUpEmailSentAt: {
  type: Date,
  default: null,
},

    activities: {
      type: [activitySchema],
      default: [],
    },

    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
  },
  {
    timestamps: true,
  }
);

const Job = mongoose.model("Job", jobSchema);

export default Job;
