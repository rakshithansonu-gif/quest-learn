import { NextResponse } from "next/server";
import { createHash } from "crypto";
import { prisma } from "../../../../lib/prisma";

export async function GET(request: Request) {
  try {
    // Verify extension token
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

    // Fetch courses belonging to the connected user
    const courses = await prisma.userCourse.findMany({
      where: {
        userId: connection.userId,
      },
      select: {
        id: true,
        title: true,
        provider: true,
        url: true,
      },
    });

    // Update last-used time
    await prisma.extensionConnection.update({
      where: { id: connection.id },
      data: { lastUsedAt: new Date() },
    });

    return NextResponse.json({ courses });

  } catch (error) {
    console.error("Extension courses error:", error);

    return NextResponse.json(
      { message: "Unable to fetch courses." },
      { status: 500 }
    );
  }
}