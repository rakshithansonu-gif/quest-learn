import { prisma } from './prisma';
import { seedBadges } from './seedBadges';

export const LEVEL_TIERS = [
  { level: 1, name: 'Apprentice', icon: '🌱', minXP: 0, maxXP: 200 },
  { level: 2, name: 'Explorer', icon: '🧭', minXP: 200, maxXP: 500 },
  { level: 3, name: 'Craftsman', icon: '⚔️', minXP: 500, maxXP: 1000 },
  { level: 4, name: 'Architect', icon: '🏛️', minXP: 1000, maxXP: 2000 },
  { level: 5, name: 'Master', icon: '👑', minXP: 2000, maxXP: 5000 },
];

export function getLevelInfo(xp: number) {
  for (let i = LEVEL_TIERS.length - 1; i >= 0; i--) {
    if (xp >= LEVEL_TIERS[i].minXP) {
      const current = LEVEL_TIERS[i];
      const next = LEVEL_TIERS[i + 1] || current;
      const progressToNext =
        next.level === current.level
          ? 100
          : Math.min(
              100,
              Math.round(
                ((xp - current.minXP) / (next.minXP - current.minXP)) * 100
              )
            );
      return {
        ...current,
        nextLevel: next,
        progressToNext,
        xpToNext: Math.max(0, next.minXP - xp),
      };
    }
  }
  return {
    ...LEVEL_TIERS[0],
    nextLevel: LEVEL_TIERS[1],
    progressToNext: 0,
    xpToNext: 200,
  };
}

export async function checkAndAwardBadges(userId: string) {
  // Ensure default badges exist
  await seedBadges();

  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      xp: true,
      level: true,
      streakDays: true,
      badges: {
        select: { badgeId: true },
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
            select: { isCompleted: true, questNumber: true },
          },
        },
      },
    },
  });

  if (!user) return [];

  const earnedBadgeIds = new Set(user.badges.map((ub) => ub.badgeId));
  const allBadges = await prisma.badge.findMany();

  // Metrics
  const totalCompletedTasks = user.roadmaps.reduce(
    (acc, r) => acc + r.tasks.filter((t) => t.isCompleted).length,
    0
  );

  const completedQuests = user.roadmaps.reduce((acc, r) => {
    // A quest is considered completed if all tasks with that questNumber are completed
    const questMap: { [key: number]: boolean[] } = {};
    r.tasks.forEach((t) => {
      if (!questMap[t.questNumber]) questMap[t.questNumber] = [];
      questMap[t.questNumber].push(t.isCompleted);
    });
    const completed = Object.values(questMap).filter(
      (tasks) => tasks.length > 0 && tasks.every(Boolean)
    ).length;
    return acc + completed;
  }, 0);

  const totalHours = user.courses.reduce((acc, c) => {
    return (
      acc +
      c.sessions.reduce((sAcc, s) => sAcc + (s.studied ? s.hours : 0), 0)
    );
  }, 0);

  const completedRoadmaps = user.roadmaps.filter(
    (r) => r.tasks.length > 0 && r.tasks.every((t) => t.isCompleted)
  ).length;

  const coursesEnrolled = user.courses.length;

  const newBadges = [];

  for (const badge of allBadges) {
    if (earnedBadgeIds.has(badge.id)) continue;

    let unlocked = false;
    switch (badge.conditionType) {
      case 'lessons_completed':
        unlocked = totalCompletedTasks >= badge.conditionValue;
        break;
      case 'quests_completed':
        unlocked = completedQuests >= badge.conditionValue;
        break;
      case 'streak_days':
        unlocked = user.streakDays >= badge.conditionValue;
        break;
      case 'xp_earned':
        unlocked = user.xp >= badge.conditionValue;
        break;
      case 'courses_completed':
        unlocked = completedRoadmaps >= badge.conditionValue;
        break;
      case 'courses_enrolled':
        unlocked = coursesEnrolled >= badge.conditionValue;
        break;
      case 'total_hours':
        unlocked = totalHours >= badge.conditionValue;
        break;
      default:
        break;
    }

    if (unlocked) {
      await prisma.userBadge.create({
        data: {
          userId,
          badgeId: badge.id,
        },
      });
      newBadges.push(badge);
    }
  }

  return newBadges;
}

export async function awardXP(userId: string, xpPoints: number) {
  const updatedUser = await prisma.user.update({
    where: { id: userId },
    data: {
      xp: { increment: xpPoints },
    },
  });

  const levelInfo = getLevelInfo(updatedUser.xp);
  if (updatedUser.level !== levelInfo.level) {
    await prisma.user.update({
      where: { id: userId },
      data: { level: levelInfo.level },
    });
  }

  const newlyAwardedBadges = await checkAndAwardBadges(userId);

  return {
    user: updatedUser,
    levelInfo,
    newlyAwardedBadges,
  };
}

export async function recordUserActivity(userId: string) {
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) return null;

  const now = new Date();
  let streak = user.streakDays;

  if (user.lastActive) {
    const lastDate = new Date(user.lastActive);
    const diffTime = Math.abs(now.getTime() - lastDate.getTime());
    const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));

    if (diffDays === 1) {
      streak += 1;
    } else if (diffDays > 1) {
      streak = 1;
    }
  } else {
    streak = 1;
  }

  const updated = await prisma.user.update({
    where: { id: userId },
    data: {
      streakDays: streak,
      lastActive: now,
    },
  });

  await checkAndAwardBadges(userId);
  return updated;
}
