import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import jwt from "jsonwebtoken";
import { prisma } from "../../../../../lib/prisma";
import { awardXP } from "../../../../../lib/gamification";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ taskId: string }> }
) {
  try {
    // 1. Get authentication cookie
    const cookieStore = await cookies();
    const token = cookieStore.get("token")?.value;
    const secret = process.env.JWT_SECRET;

    if (!token || !secret) {
      return NextResponse.json(
        { message: "Please log in first." },
        { status: 401 }
      );
    }

    // 2. Verify JWT token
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

    // 3. Get task ID
    const { taskId } = await context.params;

    // 4. Read request body
    const body = await request.json();

    if (typeof body.isCompleted !== "boolean") {
      return NextResponse.json(
        { message: "Invalid completion status." },
        { status: 400 }
      );
    }

    // 5. Check whether task belongs to logged-in user
    const task = await prisma.roadmapTask.findFirst({
      where: {
        id: taskId,
        roadmap: {
          userId: decoded.userId,
        },
      },
    });

    if (!task) {
      return NextResponse.json(
        { message: "Task not found." },
        { status: 404 }
      );
    }

    // 6. Update task completion status
    const updatedTask = await prisma.roadmapTask.update({
      where: {
        id: taskId,
      },
      data: {
        isCompleted: body.isCompleted,
      },
    });

    let gamificationResult = null;
    if (body.isCompleted && !task.isCompleted) {
        gamificationResult = await awardXP(
          decoded.userId,
          task.xpReward || 20
        );
    }

    // 7. Return updated task with gamification details
    return NextResponse.json({
      message: "Task updated successfully!",
      task: updatedTask,
      xpGained: body.isCompleted && !task.isCompleted ? (task.xpReward || 20) : 0,
      gamification: gamificationResult,
    });
  } catch (error) {
    console.error("Task update error:", error);

    return NextResponse.json(
      { message: "Something went wrong while updating the task." },
      { status: 500 }
    );
  }
}