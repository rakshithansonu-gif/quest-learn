import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import jwt from "jsonwebtoken";
import { prisma } from "../../../../../../lib/prisma";

type Params = {
  params: Promise<{
    resourceId: string;
  }>;
};

// PATCH: Mark resource as completed or incomplete
export async function PATCH(
  request: Request,
  { params }: Params
) {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get("token")?.value;

    if (!token) {
      return NextResponse.json(
        { message: "Please log in first." },
        { status: 401 }
      );
    }

    const secret = process.env.JWT_SECRET;
    if (!secret) throw new Error("JWT_SECRET is not configured.");

    const decoded = jwt.verify(token, secret);

    if (typeof decoded === "string" || typeof decoded.userId !== "string") {
      return NextResponse.json(
        { message: "Invalid session." },
        { status: 401 }
      );
    }

    const { resourceId } = await params;
    const body = await request.json();

    if (typeof body.isCompleted !== "boolean") {
      return NextResponse.json(
        { message: "Invalid completion status." },
        { status: 400 }
      );
    }

    const resource = await prisma.learningResource.findFirst({
      where: {
        id: resourceId,
        roadmap: {
          userId: decoded.userId,
        },
      },
    });

    if (!resource) {
      return NextResponse.json(
        { message: "Resource not found." },
        { status: 404 }
      );
    }

    const updatedResource = await prisma.learningResource.update({
      where: { id: resourceId },
      data: { isCompleted: body.isCompleted },
    });

    return NextResponse.json({
      message: "Resource updated successfully!",
      resource: updatedResource,
    });
  } catch (error) {
    console.error("Update resource error:", error);

    return NextResponse.json(
      { message: "Unable to update resource." },
      { status: 500 }
    );
  }
}

// DELETE: Delete a learning resource
export async function DELETE(
  request: Request,
  { params }: Params
) {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get("token")?.value;

    if (!token) {
      return NextResponse.json(
        { message: "Please log in first." },
        { status: 401 }
      );
    }

    const secret = process.env.JWT_SECRET;
    if (!secret) throw new Error("JWT_SECRET is not configured.");

    const decoded = jwt.verify(token, secret);

    if (typeof decoded === "string" || typeof decoded.userId !== "string") {
      return NextResponse.json(
        { message: "Invalid session." },
        { status: 401 }
      );
    }

    const { resourceId } = await params;

    const resource = await prisma.learningResource.findFirst({
      where: {
        id: resourceId,
        roadmap: {
          userId: decoded.userId,
        },
      },
    });

    if (!resource) {
      return NextResponse.json(
        { message: "Resource not found." },
        { status: 404 }
      );
    }

    await prisma.learningResource.delete({
      where: { id: resourceId },
    });

    return NextResponse.json({
      message: "Resource deleted successfully!",
    });
  } catch (error) {
    console.error("Delete resource error:", error);

    return NextResponse.json(
      { message: "Unable to delete resource." },
      { status: 500 }
    );
  }
}