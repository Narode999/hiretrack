
import { GoogleGenAI } from "@google/genai";

export const analyzeJobMatch = async (req, res) => {
  try {
    if (!process.env.GEMINI_API_KEY) {
  return res.status(500).json({
    message: "Gemini API key is not configured.",
  });
}

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
});
    const { resumeText, jobDescription } = req.body;

    if (!resumeText || !jobDescription) {
      return res.status(400).json({
        message: "Resume text and job description are required.",
      });
    }

    if (
      typeof resumeText !== "string" ||
      typeof jobDescription !== "string"
    ) {
      return res.status(400).json({
        message: "Resume and job description must be text.",
      });
    }

    if (resumeText.length > 20000 || jobDescription.length > 15000) {
      return res.status(400).json({
        message: "Input text is too long.",
      });
    }

    const prompt = `
You are a professional technical recruiter and career advisor.

Analyze the candidate's resume against the job description.

RESUME:
${resumeText}

JOB DESCRIPTION:
${jobDescription}

Return a valid JSON object with these fields:
{
  "matchScore": number between 0 and 100,
  "matchedSkills": ["skill1", "skill2"],
  "missingSkills": ["skill1", "skill2"],
  "strengths": ["strength1", "strength2"],
  "improvements": ["suggestion1", "suggestion2"],
  "summary": "short explanation of the candidate's suitability"
}

Use only evidence from the supplied text.
Do not invent qualifications or experience.
Return JSON only.
`;

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash-lite",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        temperature: 0.2,
      },
    });

    const result = JSON.parse(response.text);

    return res.status(200).json({
      message: "Job match analysis completed.",
      analysis: result,
    });
  } catch (error) {
    console.error("AI Job Match Error:", error.message);

    return res.status(500).json({
      message: "Failed to analyze job match. Please try again.",
    });
  }
};
