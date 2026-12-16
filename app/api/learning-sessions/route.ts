import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import jwt from "jsonwebtoken";
import { z } from "zod";
import { prisma } from "../../../lib/prisma";

async function getUserId() {
  const cookieStore = await cookies();
  const token = cookieStore.get("token")?.value;
  const secret = process.env.JWT_SECRET;

  if (!token || !secret) return null;

  const decoded = jwt.verify(token, secret);

  if (
    typeof decoded === "string" ||
    typeof decoded.userId !== "string"
  ) {
    return null;
  }

  return decoded.userId;
}

const sessionSchema = z.object({
  courseId: z.string().min(1),
  date: z.string().min(1),
  studied: z.boolean(),
  hours: z.number().min(0).max(24),
  topic: z.string().optional(),
  notes: z.string().optional(),
});

// GET: Retrieve learning sessions
export async function GET() {
  try {
    const userId = await getUserId();

    if (!userId) {
      return NextResponse.json(
        { message: "Please log in first." },
        { status: 401 }
      );
    }

    const sessions = await prisma.learningSession.findMany({
      where: {
        course: {
          userId,
        },
        date: {
          gte: new Date(Date.now() - 366 * 24 * 60 * 60 * 1000),
        },
      },
      select: {
        id: true,
        date: true,
        hours: true,
        studied: true,
        topic: true,
        notes: true,
        course: {
          select: { title: true },
        },
      },
      orderBy: {
        date: "desc",
      },
    });

    return NextResponse.json({ sessions }, {
      headers: { "Cache-Control": "private, max-age=10, stale-while-revalidate=30" },
    });
  } catch (error) {
    console.error("Fetch sessions error:", error);

    return NextResponse.json(
      { message: "Unable to fetch learning sessions." },
      { status: 500 }
    );
  }
}

// POST: Add or update a learning session
export async function POST(request: Request) {
  try {
    const userId = await getUserId();

    if (!userId) {
      return NextResponse.json(
        { message: "Please log in first." },
        { status: 401 }
      );
    }

    const body = await request.json();
    const result = sessionSchema.safeParse(body);

    if (!result.success) {
      return NextResponse.json(
        { message: "Invalid session information." },
        { status: 400 }
      );
    }

    const { courseId, date, studied, hours, topic, notes } = result.data;

    const sessionDate = new Date(`${date}T00:00:00.000Z`);

    if (Number.isNaN(sessionDate.getTime())) {
      return NextResponse.json(
        { message: "Invalid date." },
        { status: 400 }
      );
    }

    const course = await prisma.userCourse.findFirst({
      where: {
        id: courseId,
        userId,
      },
    });

    if (!course) {
      return NextResponse.json(
        { message: "Course not found." },
        { status: 404 }
      );
    }

    const session = await prisma.learningSession.upsert({
      where: {
        courseId_date: {
          courseId,
          date: sessionDate,
        },
      },
      update: {
        studied,
        hours: studied ? hours : 0,
        topic: topic || null,
        notes: notes || null,
      },
      create: {
        courseId,
        date: sessionDate,
        studied,
        hours: studied ? hours : 0,
        topic: topic || null,
        notes: notes || null,
      },
    });

    return NextResponse.json({
      message: "Learning session saved successfully!",
      session,
    });
  } catch (error) {
    console.error("Save session error:", error);

    return NextResponse.json(
      { message: "Unable to save learning session." },
      { status: 500 }
    );
  }
}