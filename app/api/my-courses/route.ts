import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import jwt from "jsonwebtoken";
import { z } from "zod";
import { prisma } from "../../../lib/prisma";

const courseSchema = z.object({
  title: z.string().min(1),
  provider: z.string().min(1),
  url: z.string().url(),
  description: z.string().optional(),
  type: z.string().optional(),
  certificateInfo: z.string().optional(),
});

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

// GET: Retrieve saved courses
export async function GET() {
  try {
    const userId = await getUserId();

    if (!userId) {
      return NextResponse.json(
        { message: "Please log in first." },
        { status: 401 }
      );
    }

    const courses = await prisma.userCourse.findMany({
      where: { userId },
      orderBy: { createdAt: "desc" },
    });

    return NextResponse.json({ courses }, {
      headers: { "Cache-Control": "private, max-age=10, stale-while-revalidate=30" },
    });
  } catch (error) {
    console.error("Fetch courses error:", error);

    return NextResponse.json(
      { message: "Unable to fetch courses." },
      { status: 500 }
    );
  }
}

// POST: Save a selected course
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
    const result = courseSchema.safeParse(body);

    if (!result.success) {
      return NextResponse.json(
        { message: "Invalid course information." },
        { status: 400 }
      );
    }

    const course = await prisma.userCourse.upsert({
      where: {
        userId_url: {
          userId,
          url: result.data.url,
        },
      },
      update: {},
      create: {
        userId,
        title: result.data.title,
        provider: result.data.provider,
        url: result.data.url,
        description: result.data.description || null,
        courseType: result.data.type || null,
        certificateInfo: result.data.certificateInfo || null,
      },
    });

    return NextResponse.json({
      message: "Course saved successfully!",
      course,
    });
  } catch (error) {
    console.error("Save course error:", error);

    return NextResponse.json(
      { message: "Unable to save course." },
      { status: 500 }
    );
  }
}