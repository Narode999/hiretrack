
import cron from "node-cron";
import Job from "../models/job.js";
import { sendEmail } from "./emailService.js";

let isReminderRunning = false;

const escapeHtml = (value = "") => {
  return String(value).replace(/[&<>"']/g, (char) => {
    const entities = {
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;",
    };

    return entities[char];
  });
};

const sendFollowUpReminders = async () => {
  if (isReminderRunning) {
    console.log("Previous reminder process is still running.");
    return;
  }

  isReminderRunning = true;

  try {
    const todayStart = new Date();
    todayStart.setHours(0, 0, 0, 0);

    const tomorrowStart = new Date(todayStart);
    tomorrowStart.setDate(tomorrowStart.getDate() + 1);

    const jobs = await Job.find({
      followUpDate: { $lt: tomorrowStart },
      followUpEmailSentAt: null,
      status: { $nin: ["Rejected", "Offer"] },
    }).populate("user", "name email");

    for (const job of jobs) {
      try {
        if (!job.user?.email) {
          console.log(`No email found for job ${job._id}`);
          continue;
        }

        const followUpDay = new Date(job.followUpDate);
        followUpDay.setHours(0, 0, 0, 0);

        const isOverdue = followUpDay < todayStart;

        const company = escapeHtml(job.company);
        const position = escapeHtml(job.position);
        const name = escapeHtml(job.user.name || "User");

        await sendEmail({
          to: job.user.email,
          subject: isOverdue
            ? `Overdue Follow-up: ${job.company}`
            : `Follow-up Reminder: ${job.company}`,
          html: `
            <h2>HireTrack Follow-up Reminder</h2>
            <p>Hello ${name},</p>
            <p>
              ${
                isOverdue
                  ? "Your follow-up date has passed. Please follow up with the company."
                  : "Today is your scheduled follow-up date. Don't forget to follow up!"
              }
            </p>
            <p><strong>Company:</strong> ${company}</p>
            <p><strong>Position:</strong> ${position}</p>
            <p><strong>Follow-up Date:</strong> ${followUpDay.toDateString()}</p>
            <p>— HireTrack Team</p>
          `,
        });

        job.followUpEmailSentAt = new Date();
        await job.save();

        console.log(`Follow-up email sent for ${job.company}`);
      } catch (error) {
        console.error(
          `Email failed for job ${job._id}:`,
          error.message
        );
      }
    }
  } catch (error) {
    console.error("Follow-up reminder error:", error);
  } finally {
    isReminderRunning = false;
  }
};

export const startEmailReminderScheduler = () => {
  cron.schedule("*/5 * * * *", sendFollowUpReminders);

  console.log("Email reminder scheduler started");
};
