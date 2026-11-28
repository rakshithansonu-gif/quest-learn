import { prisma } from './prisma';

export const INITIAL_BADGES = [
  {
    name: 'First Step',
    description: 'Complete your first lesson or task',
    icon: '🌱',
    color: '#10B981',
    conditionType: 'lessons_completed',
    conditionValue: 1,
  },
  {
    name: 'Quest Starter',
    description: 'Complete your first quest milestone',
    icon: '⚔️',
    color: '#6366F1',
    conditionType: 'quests_completed',
    conditionValue: 1,
  },
  {
    name: 'Week Warrior',
    description: 'Maintain a 7-day learning streak',
    icon: '🔥',
    color: '#EF4444',
    conditionType: 'streak_days',
    conditionValue: 7,
  },
  {
    name: 'XP Hunter',
    description: 'Earn 500 total XP points',
    icon: '⚡',
    color: '#F59E0B',
    conditionType: 'xp_earned',
    conditionValue: 500,
  },
  {
    name: 'Scholar',
    description: 'Earn 2,000 total XP points',
    icon: '🎓',
    color: '#8B5CF6',
    conditionType: 'xp_earned',
    conditionValue: 2000,
  },
  {
    name: 'Course Master',
    description: 'Complete an entire course roadmap',
    icon: '🏆',
    color: '#F59E0B',
    conditionType: 'courses_completed',
    conditionValue: 1,
  },
  {
    name: 'Curious Mind',
    description: 'Enroll in 3 different courses',
    icon: '🧭',
    color: '#06B6D4',
    conditionType: 'courses_enrolled',
    conditionValue: 3,
  },
  {
    name: 'Night Owl',
    description: 'Log 10 total hours of learning',
    icon: '🦉',
    color: '#4B5563',
    conditionType: 'total_hours',
    conditionValue: 10,
  },
  {
    name: 'Dedication',
    description: 'Reach an impressive 30-day streak',
    icon: '🛡️',
    color: '#3B82F6',
    conditionType: 'streak_days',
    conditionValue: 30,
  },
  {
    name: 'Polyglot',
    description: 'Explore 5 diverse learning paths',
    icon: '🌐',
    color: '#10B981',
    conditionType: 'courses_enrolled',
    conditionValue: 5,
  },
];

export async function seedBadges() {
  if (seedBadgesPromise) {
    return seedBadgesPromise;
  }

  seedBadgesPromise = seedBadgesOnce();
  return seedBadgesPromise;
}

let seedBadgesPromise: Promise<void> | null = null;

async function seedBadgesOnce() {
  const existingBadges = await prisma.badge.count();

  if (existingBadges >= INITIAL_BADGES.length) {
    return;
  }

  await Promise.all(INITIAL_BADGES.map((badge) =>
    prisma.badge.upsert({
      where: { name: badge.name },
      update: {},
      create: badge,
    })
  ));
}