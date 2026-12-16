import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import jwt from "jsonwebtoken";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { prisma } from "../../../lib/prisma";
import { getLevelInfo } from "../../../lib/gamification";

async function getUserId() {
  const cookieStore = await cookies();
  const token = cookieStore.get("token")?.value;
  const secret = process.env.JWT_SECRET;

  if (!token || !secret) return null;

  try {
    const decoded = jwt.verify(token, secret);
    if (typeof decoded === "string" || typeof decoded.userId !== "string") {
      return null;
    }
    return decoded.userId;
  } catch {
    return null;
  }
}

// GET: Fetch profile and stats
export async function GET() {
  try {
    const userId = await getUserId();
    if (!userId) {
      return NextResponse.json({ message: "Please log in first." }, { status: 401 });
    }

    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: {
        email: true,
        xp: true,
        level: true,
        streakDays: true,
        profile: {
          select: {
            fullName: true,
            bio: true,
            targetSkill: true,
            avatarUrl: true,
          },
        },
        badges: {
          select: {
            earnedAt: true,
            badge: {
              select: {
                id: true,
                name: true,
                description: true,
                icon: true,
                color: true,
              },
            },
          },
          orderBy: { earnedAt: "desc" },
        },
        courses: {
          select: {
            sessions: {
              select: { studied: true, hours: true },
            },
          },
        },
        roadmaps: {
          select: {
            tasks: {
              select: { isCompleted: true },
            },
          },
        },
      },
    });

    if (!user) {
      return NextResponse.json({ message: "User not found." }, { status: 404 });
    }

    const totalHours = user.courses.reduce((acc, c) => {
      return (
        acc +
        c.sessions.reduce((sAcc, s) => sAcc + (s.studied ? s.hours : 0), 0)
      );
    }, 0);

    const completedTasks = user.roadmaps.reduce(
      (acc, r) => acc + r.tasks.filter((t) => t.isCompleted).length,
      0
    );

    const levelInfo = getLevelInfo(user.xp);

    return NextResponse.json({
      fullName: user.profile?.fullName || "Learner",
      email: user.email,
      bio: user.profile?.bio || "",
      targetSkill: user.profile?.targetSkill || "",
      avatarUrl: user.profile?.avatarUrl || "⚔️",
      xp: user.xp,
      level: user.level,
      levelInfo,
      streakDays: user.streakDays,
      totalHours: Number(totalHours.toFixed(1)),
      completedTasks,
      enrolledCoursesCount: user.courses.length,
      badges: user.badges.map((ub) => ({
        id: ub.badge.id,
        name: ub.badge.name,
        description: ub.badge.description,
        icon: ub.badge.icon,
        color: ub.badge.color,
        earnedAt: ub.earnedAt,
      })),
    }, {
      headers: { "Cache-Control": "private, max-age=10, stale-while-revalidate=30" },
    });
  } catch (error) {
    console.error("Profile GET error:", error);
    return NextResponse.json({ message: "Unable to load profile." }, { status: 500 });
  }
}

const updateProfileSchema = z.object({
  fullName: z.string().min(1).optional(),
  bio: z.string().max(500).optional(),
  targetSkill: z.string().max(100).optional(),
  avatarUrl: z.string().max(20).optional(),
  oldPassword: z.string().optional(),
  newPassword: z.string().min(8).optional(),
});

// PUT: Update profile & optionally password
export async function PUT(request: Request) {
  try {
    const userId = await getUserId();
    if (!userId) {
      return NextResponse.json({ message: "Please log in first." }, { status: 401 });
    }

    const body = await request.json();
    const result = updateProfileSchema.safeParse(body);
    if (!result.success) {
      return NextResponse.json(
        { message: result.error.issues[0]?.message || "Invalid input." },
        { status: 400 }
      );
    }

    const { fullName, bio, targetSkill, avatarUrl, oldPassword, newPassword } = result.data;

    // Check password update if requested
    if (newPassword) {
      if (!oldPassword) {
        return NextResponse.json(
          { message: "Current password is required to change password." },
          { status: 400 }
        );
      }
      const user = await prisma.user.findUnique({
  where: { id: userId },
  select: {
    id: true,
    email: true,
    passwordHash: true,
    xp: true,
    level: true,
    streakDays: true,

    profile: {
      select: {
        fullName: true,
        bio: true,
        targetSkill: true,
        avatarUrl: true,
      },
    },

    badges: {
      select: {
        earnedAt: true,
        badge: {
          select: {
            id: true,
            name: true,
            description: true,
            icon: true,
            color: true,
          },
        },
      },
      orderBy: { earnedAt: "desc" },
    },

    courses: {
      select: {
        sessions: {
          select: {
            studied: true,
            hours: true,
          },
        },
      },
    },

    roadmaps: {
      select: {
        tasks: {
          select: {
            isCompleted: true,
          },
        },
      },
    },
  },
});
      if (!user) return NextResponse.json({ message: "User not found." }, { status: 404 });

      const matches = await bcrypt.compare(oldPassword, user.passwordHash);
      if (!matches) {
        return NextResponse.json(
          { message: "Current password does not match." },
          { status: 400 }
        );
      }

      const passwordHash = await bcrypt.hash(newPassword, 12);
      await prisma.user.update({
        where: { id: userId },
        data: { passwordHash },
      });
    }

    // Update profile
    await prisma.profile.upsert({
      where: { userId },
      update: {
        ...(fullName ? { fullName } : {}),
        ...(bio !== undefined ? { bio } : {}),
        ...(targetSkill !== undefined ? { targetSkill } : {}),
        ...(avatarUrl ? { avatarUrl } : {}),
      },
      create: {
        userId,
        fullName: fullName || "Learner",
        bio: bio || "",
        targetSkill: targetSkill || "",
        avatarUrl: avatarUrl || "⚔️",
      },
    });

    return NextResponse.json({
      message: "Profile updated successfully! ✨",
    });
  } catch (error) {
    console.error("Profile update error:", error);
    return NextResponse.json(
      { message: "Unable to update profile. Please try again." },
      { status: 500 }
    );
  }
}