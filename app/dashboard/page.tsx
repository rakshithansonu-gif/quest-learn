import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import jwt from "jsonwebtoken";
import { prisma } from "../../lib/prisma";
import DashboardClient from "./DashboardClient";
import { getLevelInfo } from "../../lib/gamification";

export default async function DashboardPage() {
  const cookieStore = await cookies();
  const token = cookieStore.get("token")?.value;
  const secret = process.env.JWT_SECRET;

  if (!token || !secret) {
    redirect("/login");
  }

  let decoded: jwt.JwtPayload;

  try {
    const result = jwt.verify(token, secret);

    if (typeof result === "string") {
      redirect("/login");
    }

    decoded = result;
  } catch {
    redirect("/login");
  }

  if (typeof decoded.userId !== "string") {
    redirect("/login");
  }

  const user = await prisma.user.findUnique({
    where: { id: decoded.userId },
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
        take: 20,
      },
      courses: {
        select: {
          id: true,
          title: true,
          provider: true,
          url: true,
          courseType: true,
          certificateInfo: true,
          status: true,
          updatedAt: true,
          sessions: {
            select: {
              studied: true,
              hours: true,
            },
          },
        },
        orderBy: { updatedAt: "desc" },
      },
      roadmaps: {
        select: {
          id: true,
          title: true,
          skill: true,
          level: true,
          durationDays: true,
          tasks: {
            select: {
              isCompleted: true,
            },
          },
        },
        orderBy: { updatedAt: "desc" },
      },
    },
  });

  if (!user) {
    redirect("/login");
  }

  const totalHours = user.courses.reduce((acc, c) => {
    return (
      acc +
      c.sessions.reduce((sAcc, s) => sAcc + (s.studied ? s.hours : 0), 0)
    );
  }, 0);

  const totalTasks = user.roadmaps.reduce((acc, r) => acc + r.tasks.length, 0);
  const completedTasks = user.roadmaps.reduce(
    (acc, r) => acc + r.tasks.filter((t) => t.isCompleted).length,
    0
  );

  const levelInfo = getLevelInfo(user.xp);

  const serializedCourses = user.courses.map((c) => {
    const totalSessions = c.sessions.length;
    const totalCourseHours = c.sessions.reduce(
      (h, s) => h + (s.studied ? s.hours : 0),
      0
    );
    return {
      id: c.id,
      title: c.title,
      provider: c.provider,
      url: c.url,
      courseType: c.courseType,
      certificateInfo: c.certificateInfo,
      status: c.status,
      totalHours: Number(totalCourseHours.toFixed(1)),
      sessionsCount: totalSessions,
      updatedAt: c.updatedAt.toISOString(),
    };
  });

  const serializedBadges = user.badges.map((ub) => ({
    id: ub.badge.id,
    name: ub.badge.name,
    description: ub.badge.description,
    icon: ub.badge.icon,
    color: ub.badge.color,
    earnedAt: ub.earnedAt.toISOString(),
  }));

  const serializedRoadmaps = user.roadmaps.map((r) => {
    const rCompleted = r.tasks.filter((t) => t.isCompleted).length;
    const rTotal = r.tasks.length;
    const rProgress = rTotal > 0 ? Math.round((rCompleted / rTotal) * 100) : 0;
    return {
      id: r.id,
      title: r.title,
      skill: r.skill,
      level: r.level,
      durationDays: r.durationDays,
      progress: rProgress,
      completedTasks: rCompleted,
      totalTasks: rTotal,
    };
  });

  return (
    <DashboardClient
      fullName={user.profile?.fullName ?? "Learner"}
      email={user.email}
      bio={user.profile?.bio ?? ""}
      targetSkill={user.profile?.targetSkill ?? ""}
      avatarUrl={user.profile?.avatarUrl ?? ""}
      xp={user.xp}
      level={user.level}
      levelInfo={levelInfo}
      streakDays={user.streakDays}
      totalHours={Number(totalHours.toFixed(1))}
      completedTasks={completedTasks}
      totalTasks={totalTasks}
      courses={serializedCourses}
      badges={serializedBadges}
      roadmaps={serializedRoadmaps}
    />
  );
}