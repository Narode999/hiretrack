
import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import API from "../services/api";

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
  };

  const [formData, setFormData] = useState(initialFormData);
  const [message, setMessage] = useState("");
  const [jobs, setJobs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [editingJobId, setEditingJobId] = useState(null);

  // Fetch all jobs
  const fetchJobs = async () => {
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
  };

  useEffect(() => {
    fetchJobs();
  }, []);

  // Logout
  const handleLogout = () => {
    localStorage.removeItem("token");
    navigate("/login", { replace: true });
  };

  // Handle form inputs
  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
  };

  // Add or Update Job
  const handleSubmit = async (e) => {
    e.preventDefault();
    setMessage("");

    try {
      const jobData = { ...formData };

      if (!jobData.appliedDate) {
        delete jobData.appliedDate;
      }

      if (editingJobId) {
        const response = await API.put(
          `/jobs/${editingJobId}`,
          jobData
        );

        setMessage(response.data.message);
        setEditingJobId(null);
      } else {
        const response = await API.post("/jobs", jobData);

        setMessage(response.data.message);
      }

      setFormData(initialFormData);
      await fetchJobs();
    } catch (error) {
      setMessage(
        error.response?.data?.message || "Failed to save job"
      );
    }
  };

  // Edit Job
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
    });

    setMessage("");
  };

  // Cancel Edit
  const handleCancelEdit = () => {
    setEditingJobId(null);
    setFormData(initialFormData);
    setMessage("");
  };

  // Delete Job
  const handleDelete = async (jobId) => {
    const confirmed = window.confirm(
      "Are you sure you want to delete this job?"
    );

    if (!confirmed) return;

    try {
      const response = await API.delete(`/jobs/${jobId}`);

      setMessage(response.data.message);
      await fetchJobs();
    } catch (error) {
      setMessage(
        error.response?.data?.message || "Failed to delete job"
      );
    }
  };

  return (
    <div>
      <h1>HireTrack Dashboard</h1>

      <p>Welcome to your job application dashboard.</p>

      <button onClick={handleLogout}>Logout</button>

      <hr />

      <h2>
        {editingJobId ? "Edit Job Application" : "Add Job Application"}
      </h2>

      <form onSubmit={handleSubmit}>
        <input
          name="company"
          placeholder="Company Name"
          value={formData.company}
          onChange={handleChange}
          required
        />

        <br /><br />

        <input
          name="position"
          placeholder="Job Position"
          value={formData.position}
          onChange={handleChange}
          required
        />

        <br /><br />

        <input
          name="location"
          placeholder="Location"
          value={formData.location}
          onChange={handleChange}
        />

        <br /><br />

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

        <br /><br />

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

        <br /><br />

        <input
          name="jobLink"
          type="url"
          placeholder="Job Link (optional)"
          value={formData.jobLink}
          onChange={handleChange}
        />

        <br /><br />

        <label>Applied Date:</label>

        <input
          name="appliedDate"
          type="date"
          value={formData.appliedDate}
          onChange={handleChange}
        />

        <br /><br />

        <button type="submit">
          {editingJobId ? "Save Changes" : "Add Job"}
        </button>

        {editingJobId && (
          <button type="button" onClick={handleCancelEdit}>
            Cancel Edit
          </button>
        )}
      </form>

      <p>{message}</p>

      <hr />

      <h2>My Job Applications</h2>

      {loading ? (
        <p>Loading jobs...</p>
      ) : jobs.length === 0 ? (
        <p>No job applications found.</p>
      ) : (
        jobs.map((job) => (
          <div key={job._id}>
            <h3>{job.company}</h3>

            <p>Position: {job.position}</p>
            <p>Location: {job.location || "Not specified"}</p>
            <p>Job Type: {job.jobType}</p>
            <p>Status: {job.status}</p>

            <button onClick={() => handleEdit(job)}>
              Edit
            </button>

            <button onClick={() => handleDelete(job._id)}>
              Delete
            </button>

            <hr />
          </div>
        ))
      )}
    </div>
  );
}

export default Dashboard;
