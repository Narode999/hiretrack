
import { useState, useEffect, useCallback, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import API from "../services/api";
import "./Dashboard.css";

function Dashboard() {
  const navigate = useNavigate();

  const initialFormData = {
    company: "",
    position: "",
    location: "",
    jobType: "Full-time",
    status: "Applied",
    jobLink: "",
    appliedDate: "",
    followUpDate: "",
  };

  const [formData, setFormData] = useState(initialFormData);
  const [message, setMessage] = useState("");
  const [jobs, setJobs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [editingJobId, setEditingJobId] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [selectedJob, setSelectedJob] = useState(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [dismissedReminderKey, setDismissedReminderKey] = useState("");

  const jobsPerPage = 5;

  // Fetch jobs
  const fetchJobs = useCallback(async () => {
    try {
      const response = await API.get("/jobs");
      setJobs(response.data.jobs || []);
    } catch (error) {
      setMessage(
        error.response?.data?.message || "Failed to fetch jobs"
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchJobs();
  }, [fetchJobs]);

  // Logout
  const handleLogout = () => {
    localStorage.removeItem("token");
    navigate("/login", { replace: true });
  };

  // Handle form inputs
  const handleChange = (e) => {
    setFormData((previous) => ({
      ...previous,
      [e.target.name]: e.target.value,
    }));
  };

  // Add or update job
  const handleSubmit = async (e) => {
    e.preventDefault();
    setMessage("");
    setSaving(true);

    try {
      const jobData = { ...formData };

      if (!jobData.appliedDate) {
        delete jobData.appliedDate;
      }

      if (!jobData.followUpDate) {
        jobData.followUpDate = null;
      }

      if (editingJobId) {
        const response = await API.put(
          `/jobs/${editingJobId}`,
          jobData
        );
        setMessage(response.data.message);
      } else {
        const response = await API.post("/jobs", jobData);
        setMessage(response.data.message);
      }

      setEditingJobId(null);
      setFormData(initialFormData);
      setShowForm(false);
      setCurrentPage(1);

      await fetchJobs();
    } catch (error) {
      setMessage(
        error.response?.data?.message || "Failed to save job"
      );
    } finally {
      setSaving(false);
    }
  };

  // Edit job
  const handleEdit = (job) => {
    setEditingJobId(job._id);

    setFormData({
      company: job.company || "",
      position: job.position || "",
      location: job.location || "",
      jobType: job.jobType || "Full-time",
      status: job.status || "Applied",
      jobLink: job.jobLink || "",
      appliedDate: job.appliedDate
        ? new Date(job.appliedDate).toISOString().split("T")[0]
        : "",
      followUpDate: job.followUpDate
        ? new Date(job.followUpDate).toISOString().split("T")[0]
        : "",
    });

    setSelectedJob(null);
    setShowForm(true);
    setMessage("");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  // Cancel form
  const handleCancelEdit = () => {
    setEditingJobId(null);
    setFormData(initialFormData);
    setShowForm(false);
    setMessage("");
  };

  // Delete job
  const handleDelete = async (jobId) => {
    const confirmed = window.confirm(
      "Are you sure you want to delete this job application?"
    );

    if (!confirmed) return;

    try {
      const response = await API.delete(`/jobs/${jobId}`);
      setMessage(response.data.message);

      if (selectedJob?._id === jobId) {
        setSelectedJob(null);
      }

      await fetchJobs();
    } catch (error) {
      setMessage(
        error.response?.data?.message || "Failed to delete job"
      );
    }
  };

  // Quick View
  const handleViewDetails = (job) => setSelectedJob(job);
  const handleCloseDetails = () => setSelectedJob(null);

  // Format date
  const formatDate = (date) => {
    if (!date) return "Not specified";

    const parsedDate = new Date(date);

    if (Number.isNaN(parsedDate.getTime())) {
      return "Not specified";
    }

    return parsedDate.toLocaleDateString("en-IN", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  };

  // Format activity date and time
  const formatActivityDate = (date) => {
    if (!date) return "Date unavailable";

    const parsedDate = new Date(date);

    if (Number.isNaN(parsedDate.getTime())) {
      return "Date unavailable";
    }

    return parsedDate.toLocaleString("en-IN", {
      day: "numeric",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  // Dashboard statistics
  const stats = useMemo(() => ({
    total: jobs.length,
    applied: jobs.filter(
      (job) => job.status === "Applied"
    ).length,
    interview: jobs.filter(
      (job) => job.status === "Interview"
    ).length,
    offers: jobs.filter(
      (job) => job.status === "Offer"
    ).length,
    rejected: jobs.filter(
      (job) => job.status === "Rejected"
    ).length,
  }), [jobs]);

  // Career Insights
  const careerInsights = useMemo(() => {
    const total = jobs.length;

    const interviewReached = jobs.filter(
      (job) =>
        job.status === "Interview" ||
        job.status === "Offer"
    ).length;

    const offerRate = total
      ? Math.round((stats.offers / total) * 100)
      : 0;

    const interviewRate = total
      ? Math.round((interviewReached / total) * 100)
      : 0;

    const rejectionRate = total
      ? Math.round((stats.rejected / total) * 100)
      : 0;

    const roleCounts = jobs.reduce((acc, job) => {
      const role = (job.position || "").trim();

      if (role) {
        const normalizedRole = role.toLowerCase();

        if (!acc[normalizedRole]) {
          acc[normalizedRole] = {
            name: role,
            count: 0,
          };
        }

        acc[normalizedRole].count += 1;
      }

      return acc;
    }, {});

    const topRoles = Object.values(roleCounts)
      .sort((a, b) => b.count - a.count)
      .slice(0, 3);

    return {
      interviewRate,
      offerRate,
      rejectionRate,
      topRoles,
    };
  }, [jobs, stats]);

  // Day 17 - Application Analytics
const applicationAnalytics = useMemo(() => {
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const weeklyData = Array.from({ length: 7 }, (_, index) => {
    const date = new Date(today);
    date.setDate(today.getDate() - (6 - index));

    const count = jobs.filter((job) => {
      if (!job.appliedDate) return false;

      const appliedDate = new Date(job.appliedDate);

      if (Number.isNaN(appliedDate.getTime())) return false;

      appliedDate.setHours(0, 0, 0, 0);

      return appliedDate.getTime() === date.getTime();
    }).length;

    return {
      day: date.toLocaleDateString("en-IN", {
        weekday: "short",
      }),
      count,
    };
  });

  const interviewReached = jobs.filter(
    (job) =>
      job.status === "Interview" ||
      job.status === "Offer"
  ).length;

  const interviewToOfferRate = interviewReached
    ? Math.round((stats.offers / interviewReached) * 100)
    : 0;

  return {
    weeklyData,
    interviewReached,
    interviewToOfferRate,
  };
}, [jobs, stats.offers]);

  // Follow-up Reminder Calculations
  const followUpReminders = useMemo(() => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const reminders = jobs.filter(
      (job) =>
        job.followUpDate &&
        job.status !== "Rejected" &&
        job.status !== "Offer"
    );

    const getLocalDate = (value) => {
      const date = new Date(value);

      if (Number.isNaN(date.getTime())) {
        return null;
      }

      return new Date(
        date.getUTCFullYear(),
        date.getUTCMonth(),
        date.getUTCDate()
      );
    };

    const overdue = reminders.filter((job) => {
      const followUpDay = getLocalDate(job.followUpDate);
      return followUpDay && followUpDay < today;
    });

    const dueToday = reminders.filter((job) => {
      const followUpDay = getLocalDate(job.followUpDate);

      return (
        followUpDay &&
        followUpDay.getTime() === today.getTime()
      );
    });

    const upcoming = reminders.filter((job) => {
      const followUpDay = getLocalDate(job.followUpDate);
      return followUpDay && followUpDay > today;
    });

    return { overdue, dueToday, upcoming };
  }, [jobs]);

  // Smart Reminder Alert
  const activeReminderCount =
    followUpReminders.overdue.length +
    followUpReminders.dueToday.length;

    const reminderKey = [
  ...followUpReminders.overdue,
  ...followUpReminders.dueToday,
]
  .map((job) => `${job._id}-${job.followUpDate}`)
  .sort()
  .join("-");

  const showReminderAlert =
    activeReminderCount > 0 &&
    dismissedReminderKey !== reminderKey;

  // Search and filter
  const filteredJobs = useMemo(() => {
    return jobs.filter((job) => {
      const searchText = search.toLowerCase();

      const matchesSearch =
        (job.company || "").toLowerCase().includes(searchText) ||
        (job.position || "").toLowerCase().includes(searchText) ||
        (job.location || "").toLowerCase().includes(searchText);

      const matchesStatus =
        statusFilter === "All" || job.status === statusFilter;

      return matchesSearch && matchesStatus;
    });
  }, [jobs, search, statusFilter]);

  // Pagination
  const totalPages = Math.max(
    1,
    Math.ceil(filteredJobs.length / jobsPerPage)
  );

  const startIndex = (currentPage - 1) * jobsPerPage;

  const paginatedJobs = filteredJobs.slice(
    startIndex,
    startIndex + jobsPerPage
  );

  useEffect(() => {
    if (currentPage > totalPages) {
      setCurrentPage(totalPages);
    }
  }, [currentPage, totalPages]);

  const handleNextPage = () => {
    setCurrentPage((prev) =>
      Math.min(prev + 1, totalPages)
    );
  };

  const handlePreviousPage = () => {
    setCurrentPage((prev) => Math.max(prev - 1, 1));
  };

  return (
    <div className="hiretrack-layout">
      <aside className="sidebar">
        <div className="brand">
          <span className="brand-icon">H</span>
          <span>HireTrack</span>
        </div>

        <div className="sidebar-label">WORKSPACE</div>

        <nav className="sidebar-nav">
          <a href="#overview" className="nav-link active">
            <span>▦</span> Overview
          </a>

          <a href="#applications" className="nav-link">
            <span>▤</span> Applications
          </a>

          <button
            type="button"
            className="nav-link sidebar-add"
            onClick={() => {
              setEditingJobId(null);
              setFormData(initialFormData);
              setShowForm(true);
              setMessage("");
            }}
          >
            <span>＋</span> Add Application
          </button>

          <button
            type="button"
            className="nav-link"
            onClick={() => navigate("/ai-job-match")}
          >
            <span>✦</span> AI Career Assistant
          </button>
        </nav>

        <div className="sidebar-bottom">
          <div className="sidebar-tip">
            <span>💡</span>
            <h4>Stay organized</h4>
            <p>
              Keep track of every opportunity in one place.
            </p>
          </div>

          <button
            className="logout-button"
            onClick={handleLogout}
          >
            <span>↪</span> Logout
          </button>
        </div>
      </aside>

      <main className="dashboard-main" id="overview">
        <header className="topbar">
          <div>
            <p className="breadcrumb">Workspace / Overview</p>
            <h1>Dashboard</h1>
          </div>

          <button
            className="primary-button"
            onClick={() => {
              setEditingJobId(null);
              setFormData(initialFormData);
              setShowForm(true);
              setMessage("");
            }}
          >
            + Add Application
          </button>
        </header>

        <section className="welcome-section">
          <div>
            <h2>Welcome back! 👋</h2>
            <p>
              Here's an overview of your job search journey.
            </p>
          </div>
          <div className="welcome-decoration">✦</div>
        </section>

        {/* AI Career Assistant */}
        <button
          type="button"
          className="ai-career-card"
          onClick={() => navigate("/ai-job-match")}
        >
          <div className="ai-career-content">
            <span>✦ AI POWERED FEATURE</span>
            <h2>Boost Your Job Search with AI</h2>
            <p>
              Analyze your resume, calculate job match scores
              and discover missing skills.
            </p>
          </div>

          <div className="ai-career-action">
            Explore AI Job Match →
          </div>
        </button>

        {/* Statistics */}
        <section className="stats-grid">
          <div className="stat-card">
            <div className="stat-top">
              <span>Total Applications</span>
              <span className="stat-icon purple">▦</span>
            </div>
            <h2>{stats.total}</h2>
            <p>All applications</p>
          </div>

          <div className="stat-card">
            <div className="stat-top">
              <span>Applied</span>
              <span className="stat-icon blue">↗</span>
            </div>
            <h2>{stats.applied}</h2>
            <p>Applications submitted</p>
          </div>

          <div className="stat-card">
            <div className="stat-top">
              <span>Interviews</span>
              <span className="stat-icon orange">◷</span>
            </div>
            <h2>{stats.interview}</h2>
            <p>Interview opportunities</p>
          </div>

          <div className="stat-card">
            <div className="stat-top">
              <span>Offers</span>
              <span className="stat-icon green">✓</span>
            </div>
            <h2>{stats.offers}</h2>
            <p>Offers received</p>
          </div>

          <div className="stat-card">
            <div className="stat-top">
              <span>Rejected</span>
              <span className="stat-icon red">×</span>
            </div>
            <h2>{stats.rejected}</h2>
            <p>Unsuccessful applications</p>
          </div>
        </section>

        {/* Smart Reminder Alert */}
        {showReminderAlert && (
          <div className="smart-reminder-alert" role="alert">
            <div>
              <strong>⚠️ Follow-up Reminder</strong>
              <p>
                You have {followUpReminders.overdue.length} overdue
                and {followUpReminders.dueToday.length} follow-up(s) due today.
              </p>
            </div>

            <button
              type="button"
              onClick={() => setDismissedReminderKey(reminderKey)}
              aria-label="Dismiss reminder"
            >
              ×
            </button>
          </div>
        )}

        {/* Follow-up Reminders */}
        <section className="followup-section">
          <div className="section-heading">
            <div>
              <h2>Follow-up Reminders</h2>
              <p>
                Stay on top of your job application follow-ups.
              </p>
            </div>
          </div>

          <div className="followup-grid">
            <div className="followup-card overdue-card">
              <div className="followup-card-header">
                <h3>Overdue</h3>
                <span>⚠️</span>
              </div>
              <h2>{followUpReminders.overdue.length}</h2>
              <p>Follow-ups need your attention</p>
            </div>

            <div className="followup-card upcoming-card">
              <div className="followup-card-header">
                <h3>Due Today</h3>
                <span>📅</span>
              </div>
              <h2>{followUpReminders.dueToday.length}</h2>
              <p>Follow-ups scheduled for today</p>
            </div>

            <div className="followup-card upcoming-card">
              <div className="followup-card-header">
                <h3>Upcoming</h3>
                <span>🔔</span>
              </div>
              <h2>{followUpReminders.upcoming.length}</h2>
              <p>Future scheduled follow-ups</p>
            </div>
          </div>

          {followUpReminders.overdue.length > 0 && (
            <div className="followup-list">
              <h3>Overdue Applications</h3>

              {followUpReminders.overdue.map((job) => (
                <div className="followup-item" key={job._id}>
                  <div>
                    <strong>{job.company}</strong>
                    <p>{job.position}</p>
                  </div>
                  <span>{formatDate(job.followUpDate)}</span>
                </div>
              ))}
            </div>
          )}

          {followUpReminders.dueToday.length > 0 && (
            <div className="followup-list">
              <h3>Follow-ups Due Today</h3>

              {followUpReminders.dueToday.map((job) => (
                <div className="followup-item" key={job._id}>
                  <div>
                    <strong>{job.company}</strong>
                    <p>{job.position}</p>
                  </div>
                  <span>{formatDate(job.followUpDate)}</span>
                </div>
              ))}
            </div>
          )}

          {followUpReminders.upcoming.length > 0 && (
            <div className="followup-list">
              <h3>Upcoming Applications</h3>

              {followUpReminders.upcoming.map((job) => (
                <div className="followup-item" key={job._id}>
                  <div>
                    <strong>{job.company}</strong>
                    <p>{job.position}</p>
                  </div>
                  <span>{formatDate(job.followUpDate)}</span>
                </div>
              ))}
            </div>
          )}

          {followUpReminders.overdue.length === 0 &&
            followUpReminders.dueToday.length === 0 &&
            followUpReminders.upcoming.length === 0 && (
              <p className="no-followups">
                No follow-up reminders yet. Add a follow-up date
                to an application.
              </p>
            )}
        </section>

        {/* Career Insights */}
        <section className="career-insights-section">
          <div className="section-heading">
            <div>
              <h2>Career Insights</h2>
              <p>
                Understand your job application performance.
              </p>
            </div>
          </div>

          <div className="insights-grid">
            <div className="insight-card">
              <div className="insight-card-top">
                <h3>Interview Rate</h3>
                <span>◷</span>
              </div>
              <p className="insight-value">
                {careerInsights.interviewRate}%
              </p>
              <span className="insight-description">
                Applications reaching interview stage
              </span>
            </div>

            <div className="insight-card">
              <div className="insight-card-top">
                <h3>Offer Rate</h3>
                <span>✓</span>
              </div>
              <p className="insight-value">
                {careerInsights.offerRate}%
              </p>
              <span className="insight-description">
                Applications resulting in offers
              </span>
            </div>

            <div className="insight-card">
              <div className="insight-card-top">
                <h3>Rejection Rate</h3>
                <span>×</span>
              </div>
              <p className="insight-value">
                {careerInsights.rejectionRate}%
              </p>
              <span className="insight-description">
                Applications marked as rejected
              </span>
            </div>
          </div>

          <div className="top-roles-card">
            <div className="section-heading">
              <div>
                <h3>Most Applied Job Roles</h3>
                <p>Your top three applied positions.</p>
              </div>
            </div>

            {careerInsights.topRoles.length > 0 ? (
              <div className="top-roles-list">
                {careerInsights.topRoles.map((role) => (
                  <div
                    className="role-item"
                    key={role.name.toLowerCase()}
                  >
                    <span>{role.name}</span>
                    <strong>
                      {role.count} application
                      {role.count > 1 ? "s" : ""}
                    </strong>
                  </div>
                ))}
              </div>
            ) : (
              <p className="no-insights">
                No job role data available yet. Add applications
                to see insights.
              </p>
            )}
          </div>
        </section>

        {/* Day 17 - Application Analytics */}
<section className="analytics-section">
  <div className="section-heading">
    <div>
      <h2>Application Analytics</h2>
      <p>Track your application trends and progress.</p>
    </div>
  </div>

  <div className="analytics-grid">
    {/* Weekly Trends */}
    <div className="analytics-card weekly-analytics">
      <h3>Weekly Application Trends</h3>
      <p>Applications submitted in the last 7 days.</p>

      <div className="weekly-chart">
        {applicationAnalytics.weeklyData.map((item) => {
          const maxCount = Math.max(
            ...applicationAnalytics.weeklyData.map(
              (day) => day.count
            ),
            1
          );

          return (
            <div className="weekly-bar-item" key={item.day}>
              <strong>{item.count}</strong>

              <div className="weekly-bar-track">
                <div
                  className="weekly-bar"
                  style={{
                    height: `${(item.count / maxCount) * 100}%`,
                  }}
                />
              </div>

              <span>{item.day}</span>
            </div>
          );
        })}
      </div>
    </div>

    {/* Status Breakdown */}
    <div className="analytics-card">
      <h3>Application Status Breakdown</h3>
      <p>Current distribution of your applications.</p>

      <div className="status-analytics-list">
        {[
          {
            label: "Applied",
            count: stats.applied,
            color: "analytics-blue",
          },
          {
            label: "Interview",
            count: stats.interview,
            color: "analytics-orange",
          },
          {
            label: "Offer",
            count: stats.offers,
            color: "analytics-green",
          },
          {
            label: "Rejected",
            count: stats.rejected,
            color: "analytics-red",
          },
        ].map((item) => {
          const percentage = stats.total
            ? Math.round((item.count / stats.total) * 100)
            : 0;

          return (
            <div className="status-analytics-item" key={item.label}>
              <div className="status-analytics-info">
                <span>{item.label}</span>
                <strong>
                  {item.count} ({percentage}%)
                </strong>
              </div>

              <div className="status-progress-track">
                <div
                  className={`status-progress-fill ${item.color}`}
                  style={{ width: `${percentage}%` }}
                />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  </div>

  {/* Conversion Insights */}
  <div className="conversion-card">
    <h3>Application Conversion Insights</h3>
    <p>Understand how your applications progress.</p>

    <div className="conversion-grid">
      <div>
        <span>Applications Reaching Interview</span>
        <strong>
          {applicationAnalytics.interviewReached}
        </strong>
      </div>

      <div>
        <span>Interview to Offer Rate</span>
        <strong>
          {applicationAnalytics.interviewToOfferRate}%
        </strong>
      </div>
    </div>
  </div>
</section>

        {message && (
          <div className="message-box" role="status">
            {message}
            <button onClick={() => setMessage("")}>×</button>
          </div>
        )}

        {/* Add / Edit Form */}
        {showForm && (
          <section className="form-panel">
            <div className="section-heading">
              <div>
                <h2>
                  {editingJobId
                    ? "Edit Application"
                    : "Add New Application"}
                </h2>
                <p>
                  Enter the details of your job application.
                </p>
              </div>

              <button
                className="close-button"
                onClick={handleCancelEdit}
                aria-label="Close form"
              >
                ×
              </button>
            </div>

            <form onSubmit={handleSubmit} className="job-form">
              <div className="form-grid">
                <div className="form-group">
                  <label>Company Name *</label>
                  <input
                    name="company"
                    placeholder="e.g. Google"
                    value={formData.company}
                    onChange={handleChange}
                    required
                  />
                </div>

                <div className="form-group">
                  <label>Job Position *</label>
                  <input
                    name="position"
                    placeholder="e.g. Software Developer"
                    value={formData.position}
                    onChange={handleChange}
                    required
                  />
                </div>

                <div className="form-group">
                  <label>Location</label>
                  <input
                    name="location"
                    placeholder="e.g. Pune"
                    value={formData.location}
                    onChange={handleChange}
                  />
                </div>

                <div className="form-group">
                  <label>Job Type</label>
                  <select
                    name="jobType"
                    value={formData.jobType}
                    onChange={handleChange}
                  >
                    <option>Full-time</option>
                    <option>Internship</option>
                    <option>Part-time</option>
                    <option>Remote</option>
                  </select>
                </div>

                <div className="form-group">
                  <label>Application Status</label>
                  <select
                    name="status"
                    value={formData.status}
                    onChange={handleChange}
                  >
                    <option>Applied</option>
                    <option>Interview</option>
                    <option>Rejected</option>
                    <option>Offer</option>
                  </select>
                </div>

                <div className="form-group">
                  <label>Applied Date</label>
                  <input
                    name="appliedDate"
                    type="date"
                    value={formData.appliedDate}
                    onChange={handleChange}
                  />
                </div>

                <div className="form-group">
                  <label>Follow-up Date</label>
                  <input
                    name="followUpDate"
                    type="date"
                    value={formData.followUpDate}
                    onChange={handleChange}
                    min={formData.appliedDate || undefined}
                  />
                </div>

                <div className="form-group full-width">
                  <label>Job Link</label>
                  <input
                    name="jobLink"
                    type="url"
                    placeholder="https://company.com/careers"
                    value={formData.jobLink}
                    onChange={handleChange}
                  />
                </div>
              </div>

              <div className="form-actions">
                <button
                  type="button"
                  className="secondary-button"
                  onClick={handleCancelEdit}
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  className="primary-button"
                  disabled={saving}
                >
                  {saving
                    ? "Saving..."
                    : editingJobId
                    ? "Save Changes"
                    : "Add Application"}
                </button>
              </div>
            </form>
          </section>
        )}

        {/* Applications */}
        <section
          className="applications-section"
          id="applications"
        >
          <div className="section-heading applications-heading">
            <div>
              <h2>My Applications</h2>
              <p>
                Manage and track all your job applications.
              </p>
            </div>
            <span className="application-count">
              {filteredJobs.length} Applications
            </span>
          </div>

          <div className="filter-bar">
            <div className="search-box">
              <span>⌕</span>
              <input
                type="search"
                placeholder="Search company, position or location..."
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setCurrentPage(1);
                }}
              />
            </div>

            <select
              className="filter-select"
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setCurrentPage(1);
              }}
            >
              <option value="All">All Statuses</option>
              <option value="Applied">Applied</option>
              <option value="Interview">Interview</option>
              <option value="Rejected">Rejected</option>
              <option value="Offer">Offer</option>
            </select>
          </div>

          {loading ? (
            <div className="empty-state">
              <p>Loading your applications...</p>
            </div>
          ) : filteredJobs.length === 0 ? (
            <div className="empty-state">
              <div className="empty-icon">▤</div>
              <h3>
                {jobs.length === 0
                  ? "No applications yet"
                  : "No matching applications"}
              </h3>
              <p>
                {jobs.length === 0
                  ? "Start tracking your job search by adding your first application."
                  : "Try changing your search or status filter."}
              </p>

              {jobs.length === 0 && (
                <button
                  className="primary-button"
                  onClick={() => {
                    setEditingJobId(null);
                    setFormData(initialFormData);
                    setShowForm(true);
                  }}
                >
                  + Add Your First Application
                </button>
              )}
            </div>
          ) : (
            <>
              <div className="jobs-grid">
                {paginatedJobs.map((job) => (
                  <article
                    className="job-card"
                    key={job._id}
                  >
                    <div className="job-card-top">
                      <div className="company-avatar">
                        {(job.company || "?")
                          .charAt(0)
                          .toUpperCase()}
                      </div>

                      <span
                        className={`status-badge ${(job.status || "Applied").toLowerCase()}`}
                      >
                        {job.status || "Applied"}
                      </span>
                    </div>

                    <h3>{job.position}</h3>
                    <h4>{job.company}</h4>

                    <div className="job-details">
                      <span>
                        📍 {job.location || "Location not specified"}
                      </span>
                      <span>
                        💼 {job.jobType || "Not specified"}
                      </span>
                      <span>
                        📅 {formatDate(job.appliedDate)}
                      </span>
                    </div>

                    {job.jobLink && (
                      <a
                        className="job-link"
                        href={job.jobLink}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        View Job Posting ↗
                      </a>
                    )}

                    <div className="job-card-actions">
                      <button
                        type="button"
                        className="view-details-button"
                        onClick={() => handleViewDetails(job)}
                      >
                        View Details
                      </button>

                      <button
                        type="button"
                        className="edit-button"
                        onClick={() => handleEdit(job)}
                      >
                        Edit
                      </button>

                      <button
                        type="button"
                        className="delete-button"
                        onClick={() => handleDelete(job._id)}
                      >
                        Delete
                      </button>
                    </div>
                  </article>
                ))}
              </div>

              <div className="pagination">
                <button
                  type="button"
                  className="secondary-button"
                  onClick={handlePreviousPage}
                  disabled={currentPage <= 1}
                >
                  Previous
                </button>

                <span>
                  Page {currentPage} of {totalPages}
                </span>

                <button
                  type="button"
                  className="primary-button"
                  onClick={handleNextPage}
                  disabled={currentPage >= totalPages}
                >
                  Next
                </button>
              </div>
            </>
          )}
        </section>

        <footer className="dashboard-footer">
          HireTrack · Keep moving towards your next opportunity.
        </footer>
      </main>

      {/* Quick View Modal */}
      {selectedJob && (
        <div
          className="quick-view-overlay"
          onClick={handleCloseDetails}
        >
          <div
            className="quick-view-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="quick-view-title"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="quick-view-header">
              <div>
                <p className="quick-view-eyebrow">
                  APPLICATION DETAILS
                </p>
                <h2 id="quick-view-title">Job Overview</h2>
              </div>

              <button
                type="button"
                className="quick-view-close"
                onClick={handleCloseDetails}
                aria-label="Close details"
              >
                ×
              </button>
            </div>

            <div className="quick-view-company">
              <div className="company-avatar">
                {(selectedJob.company || "?")
                  .charAt(0)
                  .toUpperCase()}
              </div>

              <div>
                <h3>
                  {selectedJob.position || "Position not specified"}
                </h3>
                <p>
                  {selectedJob.company || "Company not specified"}
                </p>
              </div>
            </div>

            <div className="quick-view-details">
              <div className="quick-view-detail">
                <span>Application Status</span>
                <strong
                  className={`status-badge ${(selectedJob.status || "Applied").toLowerCase()}`}
                >
                  {selectedJob.status || "Applied"}
                </strong>
              </div>

              <div className="quick-view-detail">
                <span>Location</span>
                <strong>
                  {selectedJob.location || "Not specified"}
                </strong>
              </div>

              <div className="quick-view-detail">
                <span>Job Type</span>
                <strong>
                  {selectedJob.jobType || "Not specified"}
                </strong>
              </div>

              <div className="quick-view-detail">
                <span>Applied Date</span>
                <strong>
                  {formatDate(selectedJob.appliedDate)}
                </strong>
              </div>

              <div className="quick-view-detail">
                <span>Follow-up Date</span>
                <strong>
                  {formatDate(selectedJob.followUpDate)}
                </strong>
              </div>
            </div>

            {/* Application Activity Timeline */}
            <section className="activity-timeline-section">
              <h3>Application Activity</h3>
              <p className="activity-subtitle">
                Track the history of this application.
              </p>

              {Array.isArray(selectedJob.activities) &&
              selectedJob.activities.length > 0 ? (
                <div className="activity-timeline">
                  {[...selectedJob.activities]
                    .sort(
                      (a, b) =>
                        new Date(b.changedAt || 0) -
                        new Date(a.changedAt || 0)
                    )
                    .map((activity, index) => (
                      <div
                        className="activity-item"
                        key={
                          activity._id ||
                          `${activity.action}-${activity.changedAt}-${index}`
                        }
                      >
                        <div
                          className={`activity-dot ${
                            activity.action === "created"
                              ? "activity-created"
                              : activity.action === "status_changed"
                              ? "activity-status"
                              : "activity-updated"
                          }`}
                        />

                        <div className="activity-content">
                          <span className="activity-icon">
                            {activity.action === "created"
                              ? "🟢"
                              : activity.action === "status_changed"
                              ? "🔄"
                              : "✏️"}
                          </span>

                          <h4>
                            {activity.action === "created"
                              ? "Application Created"
                              : activity.action === "status_changed"
                              ? "Status Changed"
                              : "Details Updated"}
                          </h4>

                          <p>
                            {activity.message ||
                              "Application activity recorded"}
                          </p>

                          {activity.action === "status_changed" && (
                            <span className="activity-status-change">
                              {activity.fromStatus || "Unknown"} →{" "}
                              {activity.toStatus || "Unknown"}
                            </span>
                          )}

                          <small>
                            {formatActivityDate(activity.changedAt)}
                          </small>
                        </div>
                      </div>
                    ))}
                </div>
              ) : (
                <p className="no-activity">
                  No activity history available.
                </p>
              )}
            </section>

            <div className="quick-view-footer">
              {selectedJob.jobLink ? (
                <a
                  className="primary-button"
                  href={selectedJob.jobLink}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  Open Job Posting ↗
                </a>
              ) : (
                <span className="no-job-link">
                  No job posting link added
                </span>
              )}

              <button
                type="button"
                className="secondary-button"
                onClick={() => handleEdit(selectedJob)}
              >
                Edit Application
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default Dashboard;
