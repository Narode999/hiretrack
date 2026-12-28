
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import * as pdfjsLib from "pdfjs-dist";
import api from "../services/api";
import "./AIJobMatch.css";

// PDF worker configuration
pdfjsLib.GlobalWorkerOptions.workerSrc = new URL(
  "pdfjs-dist/build/pdf.worker.min.mjs",
  import.meta.url
).toString();

function AIJobMatch() {
  const navigate = useNavigate();

  const [resumeText, setResumeText] = useState("");
  const [jobDescription, setJobDescription] = useState("");
  const [analysis, setAnalysis] = useState(null);
  const [loading, setLoading] = useState(false);
  const [extracting, setExtracting] = useState(false);
  const [error, setError] = useState("");
  const [fileMessage, setFileMessage] = useState("");
  const [fileName, setFileName] = useState("");

  // Extract text from uploaded PDF
  const handlePDFUpload = async (e) => {
    const file = e.target.files?.[0];

    if (!file) return;

    setError("");
    setFileMessage("");
    setAnalysis(null);

    if (file.type !== "application/pdf") {
      setError("Please upload a valid PDF file.");
      e.target.value = "";
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setError("PDF size must be less than 5 MB.");
      e.target.value = "";
      return;
    }

    try {
      setExtracting(true);
      setFileName(file.name);

      const arrayBuffer = await file.arrayBuffer();

      const loadingTask = pdfjsLib.getDocument({
        data: new Uint8Array(arrayBuffer),
      });

      const pdf = await loadingTask.promise;

      let extractedText = "";

      for (let pageNumber = 1; pageNumber <= pdf.numPages; pageNumber++) {
        const page = await pdf.getPage(pageNumber);
        const textContent = await page.getTextContent();

        const pageText = textContent.items
          .filter((item) => "str" in item)
          .map((item) => item.str)
          .join(" ");

        extractedText += pageText + "\n";
      }

      extractedText = extractedText.trim();

      if (!extractedText) {
        setResumeText("");
        setFileName("");
        setError(
          "No readable text found. This may be a scanned PDF. Please use a text-based PDF."
        );
        return;
      }

      if (extractedText.length > 20000) {
        setResumeText(extractedText.slice(0, 20000));
        setFileMessage(
          "Only the first 20,000 characters were extracted due to the AI analysis limit."
        );
      } else {
        setResumeText(extractedText);
        setFileMessage("Resume text extracted successfully!");
      }
    } catch (err) {
      console.error("PDF extraction error:", err);
      setResumeText("");
      setFileName("");
      setError("Unable to read this PDF. Please try another PDF file.");
    } finally {
      setExtracting(false);
      e.target.value = "";
    }
  };

  // Analyze job match
  const handleAnalyze = async (e) => {
    e.preventDefault();

    setError("");
    setAnalysis(null);

    if (!resumeText.trim() || !jobDescription.trim()) {
      setError("Please enter both resume text and job description.");
      return;
    }

    if (resumeText.length > 20000) {
      setError("Resume text cannot exceed 20,000 characters.");
      return;
    }

    if (jobDescription.length > 15000) {
      setError("Job description cannot exceed 15,000 characters.");
      return;
    }

    try {
      setLoading(true);

      const response = await api.post("/ai/job-match", {
        resumeText,
        jobDescription,
      });

      setAnalysis(response.data.analysis);
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Failed to analyze job match. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="ai-match-page">
      <header className="ai-match-header">
        <div>
          <h1>AI Job Match Analyzer</h1>
          <p>
            Discover how well your resume matches a job opportunity.
          </p>
        </div>

        <button
          type="button"
          className="ai-back-button"
          onClick={() => navigate("/dashboard")}
        >
          ← Back to Dashboard
        </button>
      </header>

      <form className="ai-match-form" onSubmit={handleAnalyze}>
        {/* Resume Upload */}
        <div className="ai-pdf-upload">
          <label>Upload Your Resume (PDF)</label>

          <input
            type="file"
            accept=".pdf,application/pdf"
            onChange={handlePDFUpload}
            disabled={extracting || loading}
          />

          {extracting && (
            <p className="ai-file-message">
              Extracting text from your PDF...
            </p>
          )}

          {fileName && !extracting && (
            <p className="ai-file-message">
              📄 {fileName}
            </p>
          )}

          {fileMessage && (
            <p className="ai-file-message">
              {fileMessage}
            </p>
          )}
        </div>

        {/* Resume Text */}
        <div>
          <label>Resume Text</label>

          <textarea
            value={resumeText}
            onChange={(e) => {
              setResumeText(e.target.value);
              setAnalysis(null);
            }}
            placeholder="Upload your PDF or paste your resume text here..."
            rows="10"
            maxLength={20000}
          />

          <p className="ai-character-count">
            {resumeText.length}/20000 characters
          </p>
        </div>

        {/* Job Description */}
        <div>
          <label>Job Description</label>

          <textarea
            value={jobDescription}
            onChange={(e) => {
              setJobDescription(e.target.value);
              setAnalysis(null);
            }}
            placeholder="Paste the complete job description here..."
            rows="8"
            maxLength={15000}
          />
        </div>

        {error && (
          <p className="ai-error" role="alert">
            {error}
          </p>
        )}

        <button
          className="ai-analyze-button"
          type="submit"
          disabled={loading || extracting}
        >
          {loading ? "Analyzing with AI..." : "Analyze Job Match"}
        </button>
      </form>

      {/* AI Results */}
      {analysis && (
        <section className="ai-results">
          <h2>AI Analysis Results</h2>

          <div className="ai-result-section">
            <h3>Overall Match Score</h3>
            <div className="ai-score">
              {analysis.matchScore}%
            </div>
          </div>

          <div className="ai-result-section">
            <h3>Matched Skills</h3>
            <ul className="ai-skill-list">
              {analysis.matchedSkills?.map((skill, index) => (
                <li key={index}>{skill}</li>
              ))}
            </ul>
          </div>

          <div className="ai-result-section">
            <h3>Missing Skills</h3>
            <ul className="ai-skill-list missing">
              {analysis.missingSkills?.length > 0 ? (
                analysis.missingSkills.map((skill, index) => (
                  <li key={index}>{skill}</li>
                ))
              ) : (
                <li>No missing skills found</li>
              )}
            </ul>
          </div>

          <div className="ai-result-section">
            <h3>Strengths</h3>
            {analysis.strengths?.map((item, index) => (
              <p className="ai-text-item" key={index}>
                ✓ {item}
              </p>
            ))}
          </div>

          <div className="ai-result-section">
            <h3>Improvement Suggestions</h3>
            {analysis.improvements?.map((item, index) => (
              <p className="ai-text-item" key={index}>
                • {item}
              </p>
            ))}
          </div>

          <div className="ai-result-section">
            <h3>AI Summary</h3>
            <p>{analysis.summary}</p>
          </div>
        </section>
      )}
    </div>
  );
}

export default AIJobMatch;
