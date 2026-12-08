import dotenv from "dotenv";

dotenv.config({ path: "../.env" });

console.log("DATABASE_URL loaded:", Boolean(process.env.DATABASE_URL));

import express, { Request, Response } from "express";
import cors from "cors";
import { PrismaClient } from "@prisma/client";

const app = express();
const prisma = new PrismaClient();

app.use(cors());
app.use(express.json());

// 1. GET: Retrieve all active (non-deleted) students
app.get("/api/students", async (_req: Request, res: Response) => {
  try {
    const students = await prisma.student.findMany({
      where: { isDeleted: false },
      orderBy: { createdAt: "desc" },
    });
    
    res.json(students);
  } catch (error) {
    console.error("Failed to fetch students:", error);
    res.status(500).json({ error: "Failed to fetch students" });
  }
});

// 2. PUT: Update student details from form
app.put("/api/students/:id", async (req: Request, res: Response) => {
  const studentId = parseInt(req.params.id, 10);
  const { firstName, lastName, email } = req.body;

  try {
    const updatedStudent = await prisma.student.update({
      where: { studentId },
      data: {
        firstName,
        lastName,
        email,
      },
    });
    res.json(updatedStudent);
  } catch (error) {
    res.status(400).json({ error: "Failed to update student" });
  }
});

// 3. POST: Soft delete & anonymize residual PII atomically
app.post("/api/students/:id/soft-delete", async (req: Request, res: Response) => {
  const studentId = parseInt(req.params.id, 10);

  try {
    // Atomic update: Mark deleted and scrub PII in a single operation
    const anonymizedStudent = await prisma.student.update({
      where: { studentId },
      data: {
        isDeleted: true,
        deletedAt: new Date(),
        firstName: "Anonymized",
        lastName: "Student",
        // Replace unique email with non-identifiable collision-free placeholder
        email: `deleted_${studentId}_${Date.now()}@redacted.local`,
      },
    });

    res.json({ message: "Student anonymized and soft-deleted", student: anonymizedStudent });
  } catch (error) {
    res.status(400).json({ error: "Failed to soft delete student" });
  }
});


// AI-powered book recommendations using Google's Gemini API. The API key stays
// on the server and must never be placed in the React application's environment.
app.post("/api/ai/recommendations", async (req: Request, res: Response) => {
  const { title, author, genre, interests } = req.body || {};
  if (!title || typeof title !== "string" || title.trim().length > 150) {
    return res.status(400).json({ error: "Please enter a book title (150 characters or fewer)." });
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return res.status(503).json({
      error: "AI recommendations are not configured yet. Add GEMINI_API_KEY to the server environment and restart the server."
    });
  }

  try {
    const prompt = [
      "You are a helpful school librarian. Recommend exactly 3 age-appropriate books based on the reader's book preference.",
      "Return only valid JSON in this shape: {\"recommendations\":[{\"title\":\"...\",\"author\":\"...\",\"reason\":\"...\"}]}",
      "Do not include markdown fences or extra text. Keep each reason to 1-2 sentences.",
      `Favorite book: ${title.trim()}`,
      `Author: ${typeof author === "string" ? author.slice(0, 100) : "Not provided"}`,
      `Genre: ${typeof genre === "string" ? genre.slice(0, 80) : "Not provided"}`,
      `Other interests: ${typeof interests === "string" ? interests.slice(0, 300) : "Not provided"}`
    ].join("\n");

    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(process.env.GEMINI_MODEL || "gemini-2.5-flash")}:generateContent?key=${encodeURIComponent(apiKey)}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: { temperature: 0.7, responseMimeType: "application/json" }
        })
      }
    );

    if (!response.ok) {
      const detail = await response.text();
      console.error("Gemini API error:", response.status, detail);
      return res.status(502).json({ error: "The AI service could not generate recommendations. Please try again later." });
    }

    const result: any = await response.json();
    const generatedText = result?.candidates?.[0]?.content?.parts?.[0]?.text;
    if (typeof generatedText !== "string") throw new Error("AI returned an empty response");
    const parsed = JSON.parse(generatedText);
    const recommendations = Array.isArray(parsed.recommendations)
      ? parsed.recommendations.slice(0, 3).filter((book: any) =>
          book && typeof book.title === "string" && typeof book.author === "string" && typeof book.reason === "string")
      : [];
    if (!recommendations.length) throw new Error("AI response did not contain recommendations");
    return res.json({ recommendations });
  } catch (error) {
    console.error("Recommendation generation failed:", error);
    return res.status(502).json({ error: "We couldn't process the AI recommendations. Please try again." });
  }
});

app.listen(5000, () => {
  console.log("Server running on http://localhost:5000");
});