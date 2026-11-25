import { NextResponse } from "next/server";
import { createHash } from "crypto";
import { prisma } from "../../../../lib/prisma";

export async function POST(request: Request) {
  try {
    // 1. Verify extension token
    const authHeader = request.headers.get("authorization");

    if (!authHeader?.startsWith("Bearer ")) {
      return NextResponse.json(
        { message: "Authentication required." },
        { status: 401 }
      );
    }

    const token = authHeader.substring(7);

    const tokenHash = createHash("sha256")
      .update(token)
      .digest("hex");

    const connection = await prisma.extensionConnection.findUnique({
      where: { tokenHash },
    });

    if (!connection || connection.revokedAt) {
      return NextResponse.json(
        { message: "Invalid extension connection." },
        { status: 401 }
      );
    }

    // 2. Read activity information
    const body = await request.json();

    const { eventId, courseId, seconds, date } = body;

    if (
      typeof eventId !== "string" ||
      eventId.length < 1 ||
      eventId.length > 100 ||
      typeof courseId !== "string" ||
      typeof seconds !== "number" ||
      !Number.isInteger(seconds) ||
      seconds < 1 ||
      seconds > 120 ||
      typeof date !== "string" ||
      !/^\d{4}-\d{2}-\d{2}$/.test(date)
    ) {
      return NextResponse.json(
        { message: "Invalid activity information." },
        { status: 400 }
      );
    }

    const sessionDate = new Date(`${date}T00:00:00.000Z`);

    if (
      Number.isNaN(sessionDate.getTime()) ||
      sessionDate.toISOString().slice(0, 10) !== date
    ) {
      return NextResponse.json(
        { message: "Invalid date." },
        { status: 400 }
      );
    }

    // 3. Verify course ownership
    const course = await prisma.userCourse.findFirst({
      where: {
        id: courseId,
        userId: connection.userId,
      },
    });

    if (!course) {
      return NextResponse.json(
        { message: "Course not found." },
        { status: 404 }
      );
    }

    // 4. Save activity with duplicate protection
    const result = await prisma.$transaction(async (tx) => {
      const existingEvent =
        await tx.extensionActivityEvent.findUnique({
          where: { id: eventId },
        });

      if (existingEvent) {
        return {
          duplicate: true,
          session: await tx.learningSession.findUnique({
            where: {
              courseId_date: {
                courseId,
                date: sessionDate,
              },
            },
          }),
        };
      }

      await tx.extensionActivityEvent.create({
        data: {
          id: eventId,
          courseId,
        },
      });

      const session = await tx.learningSession.upsert({
        where: {
          courseId_date: {
            courseId,
            date: sessionDate,
          },
        },
        update: {
          studied: true,
          hours: {
            increment: seconds / 3600,
          },
        },
        create: {
          courseId,
          date: sessionDate,
          studied: true,
          hours: seconds / 3600,
        },
      });

      await tx.extensionConnection.update({
        where: { id: connection.id },
        data: { lastUsedAt: new Date() },
      });

      return {
        duplicate: false,
        session,
      };
    });

    return NextResponse.json({
      message: result.duplicate
        ? "Activity already recorded."
        : "Learning activity saved!",
      ...result,
    });

  } catch (error: any) {
    // Handle simultaneous duplicate requests
    if (error.code === "P2002") {
      return NextResponse.json({
        message: "Activity already recorded.",
        duplicate: true,
      });
    }

    console.error("Extension activity error:", error);

    return NextResponse.json(
      { message: "Unable to save learning activity." },
      { status: 500 }
    );
  }
}