
import "dotenv/config";

import dns from "dns";

dns.setServers(["1.1.1.1", "8.8.8.8"]);

import express from "express";
import cors from "cors";
import connectDB from "./config/db.js";
import authRoutes from "./routes/authRoutes.js";
import userRoutes from "./routes/userRoutes.js";
import jobRoutes from "./routes/jobRoutes.js";
import aiRoutes from "./routes/aiRoutes.js";
import { startEmailReminderScheduler } from "./services/emailReminderService.js";
import { verifyEmailConnection } from "./services/emailService.js";

const app = express();

app.use(cors());
app.use(express.json());

app.use("/api/auth", authRoutes);
app.use("/api/users", userRoutes);
app.use("/api/jobs", jobRoutes);
app.use("/api/ai", aiRoutes);

app.get("/", (req, res) => {
  res.json({
    message: "Welcome to HireTrack Backend API",
    status: "Server is running",
  });
});

const PORT = process.env.PORT || 5000;

const startServer = async () => {
  await connectDB();

  await verifyEmailConnection();

  startEmailReminderScheduler();

  app.listen(PORT, () => {
    console.log(`HireTrack server running on port ${PORT}`);
  });
};

startServer();
