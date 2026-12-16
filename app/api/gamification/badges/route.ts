import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import jwt from "jsonwebtoken";
import { prisma } from "../../../../lib/prisma";
import { seedBadges } from "../../../../lib/seedBadges";

export async function GET() {
  try {
    await seedBadges();

    const cookieStore = await cookies();
    const token = cookieStore.get("token")?.value;
    const secret = process.env.JWT_SECRET;

    let userId: string | null = null;
    if (token && secret) {
      try {
        const decoded = jwt.verify(token, secret);
        if (typeof decoded !== "string" && typeof decoded.userId === "string") {
          userId = decoded.userId;
        }
      } catch {
        // Continue as unauthenticated or guest
      }
    }

    const allBadges = await prisma.badge.findMany({
      orderBy: { createdAt: "asc" },
    });

    let earnedBadgeMap: { [badgeId: string]: Date } = {};
    if (userId) {
      const userBadges = await prisma.userBadge.findMany({
        where: { userId },
      });
      userBadges.forEach((ub) => {
        earnedBadgeMap[ub.badgeId] = ub.earnedAt;
      });
    }

    const badgesWithStatus = allBadges.map((b) => ({
      ...b,
      isEarned: !!earnedBadgeMap[b.id],
      earnedAt: earnedBadgeMap[b.id] || null,
    }));

    return NextResponse.json({
      badges: badgesWithStatus,
    }, {
      headers: { "Cache-Control": "private, max-age=30, stale-while-revalidate=120" },
    });
  } catch (error) {
    console.error("Badges API error:", error);
    return NextResponse.json({ message: "Unable to load badges." }, { status: 500 });
  }
}
