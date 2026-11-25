import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import jwt from "jsonwebtoken";
import { randomBytes, createHash } from "crypto";
import { prisma } from "../../../../lib/prisma";

export async function POST() {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get("token")?.value;
    const secret = process.env.JWT_SECRET;

    if (!token || !secret) {
      return NextResponse.json(
        { message: "Please log in first." },
        { status: 401 }
      );
    }

    const decoded = jwt.verify(token, secret);

    if (
      typeof decoded === "string" ||
      typeof decoded.userId !== "string"
    ) {
      return NextResponse.json(
        { message: "Invalid authentication." },
        { status: 401 }
      );
    }

    // Generate a secure random token
    const extensionToken = randomBytes(32).toString("hex");

    // Store only its SHA-256 hash in the database
    const tokenHash = createHash("sha256")
      .update(extensionToken)
      .digest("hex");

    await prisma.extensionConnection.create({
      data: {
        userId: decoded.userId,
        tokenHash,
      },
    });

    return NextResponse.json({
      message: "Extension connected successfully!",
      extensionToken,
    });
  } catch (error) {
    console.error("Extension connection error:", error);

    return NextResponse.json(
      { message: "Unable to connect extension." },
      { status: 500 }
    );
  }
}