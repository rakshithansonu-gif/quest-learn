import { NextResponse } from "next/server";
import { GoogleGenAI } from "@google/genai";
import { cookies } from "next/headers";
import jwt from "jsonwebtoken";

export async function POST(request: Request) {
  try {
    // Check authentication
    const cookieStore = await cookies();
    const token = cookieStore.get("token")?.value;
    const secret = process.env.JWT_SECRET;

    if (!token || !secret) {
      return NextResponse.json(
        { message: "Please log in first." },
        { status: 401 }
      );
    }

    try {
      jwt.verify(token, secret);
    } catch {
      return NextResponse.json(
        { message: "Invalid or expired session." },
        { status: 401 }
      );
    }

    // Read course details
    const {
      skill,
      level,
      durationDays,
      courseTitle,
      courseDescription,
    } = await request.json();

    if (
      typeof skill !== "string" ||
      !skill.trim() ||
      !["Beginner", "Intermediate", "Advanced"].includes(level) ||
      ![7, 15, 30, 60, 90].includes(Number(durationDays))
    ) {
      return NextResponse.json(
        { message: "Invalid roadmap details." },
        { status: 400 }
      );
    }

    const apiKey = process.env.GEMINI_API_KEY;

    if (!apiKey) {
      return NextResponse.json(
        { message: "Gemini API key is missing." },
        { status: 500 }
      );
    }

    const ai = new GoogleGenAI({ apiKey });

    // Generate a personalized curriculum
    const prompt = `
      Create a structured ${durationDays}-day learning roadmap.

      Skill: ${skill}
      Level: ${level}
      Selected course: ${courseTitle || skill}
      Course description: ${courseDescription || "Not provided"}

      Requirements:
      1. Generate exactly ${durationDays} daily tasks.
      2. Make every topic specific to ${skill}.
      3. Start with prerequisites and fundamentals.
      4. Progress logically towards advanced concepts.
      5. Include practical exercises and mini-projects.
      6. Include revision and a final project.
      7. Adapt complexity to the selected level.
      8. Avoid repeating topics.

      Return ONLY valid JSON in this format:
      {
        "tasks": [
          {
            "dayNumber": 1,
            "title": "Specific topic",
            "description": "What to learn and practise"
          }
        ]
      }
    `;

    let response: Awaited<
  ReturnType<typeof ai.models.generateContent>
> | null = null;

for (let attempt = 1; attempt <= 3; attempt++) {
  try {
    response = await ai.models.generateContent({
      model: "gemini-3.5-flash-lite",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        temperature: 0.7,
      },
    });

    break;
  } catch (error) {
    const status = (error as { status?: number }).status;

    if (
      ![429, 500, 502, 503, 504].includes(status || 0) ||
      attempt === 3
    ) {
      throw error;
    }

    console.log(`Gemini attempt ${attempt} failed. Retrying...`);

    await new Promise((resolve) =>
      setTimeout(resolve, attempt * 2000)
    );
  }
}

if (!response) {
  throw new Error("Gemini could not generate the learning plan.");
}
    
    const result = JSON.parse(response.text || "{}");

    if (
      !Array.isArray(result.tasks) ||
      result.tasks.length !== Number(durationDays)
    ) {
      throw new Error("Gemini returned an invalid roadmap.");
    }

    return NextResponse.json({
      message: "Daily learning plan generated successfully!",
      tasks: result.tasks,
    });

  } catch (error) {
    console.error("Gemini roadmap generation error:", error);

    return NextResponse.json(
      { message: "Unable to generate your learning plan. Please try again." },
      { status: 500 }
    );
  }
}