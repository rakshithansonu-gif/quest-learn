import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import jwt from "jsonwebtoken";
import { prisma } from "../../../lib/prisma";

// POST: Create a new learning roadmap
export async function POST(request: Request) {
  try {
    // 1. Check authentication
    const cookieStore = await cookies();
    const token = cookieStore.get("token")?.value;
    const secret = process.env.JWT_SECRET;

    if (!token || !secret) {
      return NextResponse.json(
        { message: "Please log in first." },
        { status: 401 }
      );
    }

    // 2. Verify JWT
    let decoded: string | jwt.JwtPayload;

    try {
      decoded = jwt.verify(token, secret);
    } catch {
      return NextResponse.json(
        { message: "Invalid or expired session." },
        { status: 401 }
      );
    }

    if (
      typeof decoded === "string" ||
      typeof decoded.userId !== "string"
    ) {
      return NextResponse.json(
        { message: "Invalid session." },
        { status: 401 }
      );
    }

    // 3. Read request data
    const body = await request.json();

    const {
      skill,
      level,
      durationDays,
      tasks,
      courseTitle,
      courseProvider,
      courseUrl,
      courseDescription,
      courseType,
      certificateInfo,
    } = body;

    // 4. Validate input
    const allowedLevels = ["Beginner", "Intermediate", "Advanced"];
    const allowedDurations = [7, 15, 30, 60, 90];

    if (
      typeof skill !== "string" ||
      !skill.trim() ||
      skill.trim().length > 100
    ) {
      return NextResponse.json(
        { message: "Please enter a valid skill name." },
        { status: 400 }
      );
    }

    if (!allowedLevels.includes(level)) {
      return NextResponse.json(
        { message: "Please select a valid skill level." },
        { status: 400 }
      );
    }

    if (!allowedDurations.includes(Number(durationDays))) {
      return NextResponse.json(
        { message: "Please select a valid learning duration." },
        { status: 400 }
      );
    }

    if (
      !Array.isArray(tasks) ||
      tasks.length !== Number(durationDays) ||
      !tasks.every(
        (task: any, index: number) =>
          task.dayNumber === index + 1 &&
          typeof task.title === "string" &&
          task.title.trim().length > 0 &&
          typeof task.description === "string"
      )
    ) {
      return NextResponse.json(
        { message: "Invalid AI-generated learning tasks." },
        { status: 400 }
      );
    }

    // 5. Create roadmap and daily tasks
    const roadmap = await prisma.learningRoadmap.create({
      data: {
        userId: decoded.userId,
        skill: skill.trim(),
        level,
        durationDays: Number(durationDays),
        title: `${skill.trim()} Learning Roadmap`,

        courseTitle: courseTitle || null,
        courseProvider: courseProvider || null,
        courseUrl: courseUrl || null,
        courseDescription: courseDescription || null,
        courseType: courseType || null,
        certificateInfo: certificateInfo || null,

        tasks: {
          create: tasks.map((task: any) => {
            const total = Number(durationDays);
            const third = Math.ceil(total / 3);
            let questNumber = 1;
            let questName = "Quest 1: The Foundation";
            if (task.dayNumber > third && task.dayNumber <= third * 2) {
              questNumber = 2;
              questName = "Quest 2: Core Concepts";
            } else if (task.dayNumber > third * 2) {
              questNumber = 3;
              questName = "Quest 3: Capstone & Mastery";
            }

            return {
              title: task.title.trim(),
              description: task.description.trim(),
              dayNumber: task.dayNumber,
              questNumber,
              questName,
              xpReward: 20,
            };
          }),
        },
      },
      include: {
        tasks: {
          orderBy: {
            dayNumber: "asc",
          },
        },
      },
    });

    // 6. Return created roadmap
    return NextResponse.json(
      {
        message: "Learning roadmap created successfully!",
        roadmap,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Roadmap creation error:", error);

    return NextResponse.json(
      { message: "Something went wrong while creating the roadmap." },
      { status: 500 }
    );
  }
}

// GET: Fetch all roadmaps belonging to the logged-in user
export async function GET() {
  try {
    // 1. Check authentication
    const cookieStore = await cookies();
    const token = cookieStore.get("token")?.value;
    const secret = process.env.JWT_SECRET;

    if (!token || !secret) {
      return NextResponse.json(
        { message: "Please log in first." },
        { status: 401 }
      );
    }

    // 2. Verify JWT
    const decoded = jwt.verify(token, secret);

    if (
      typeof decoded === "string" ||
      typeof decoded.userId !== "string"
    ) {
      return NextResponse.json(
        { message: "Invalid session." },
        { status: 401 }
      );
    }

    // 3. Fetch user's roadmaps
    const roadmaps = await prisma.learningRoadmap.findMany({
      where: {
        userId: decoded.userId,
      },
      include: {
        tasks: {
          orderBy: {
            dayNumber: "asc",
          },
        },
      },
      orderBy: {
        createdAt: "desc",
      },
    });

    // 4. Return roadmaps
    return NextResponse.json({ roadmaps });
  } catch (error) {
    console.error("Fetch roadmaps error:", error);

    return NextResponse.json(
      { message: "Something went wrong while fetching roadmaps." },
      { status: 500 }
    );
  }
}