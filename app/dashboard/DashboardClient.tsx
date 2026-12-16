"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";

type CourseItem = {
  id: string;
  title: string;
  provider: string;
  url: string;
  courseType: string | null;
  certificateInfo: string | null;
  status: string;
  totalHours: number;
  sessionsCount: number;
  updatedAt: string;
};

type BadgeItem = {
  id: string;
  name: string;
  description: string;
  icon: string;
  color: string;
  earnedAt: string;
};

type RoadmapItem = {
  id: string;
  title: string;
  skill: string;
  level: string;
  durationDays: number;
  progress: number;
  completedTasks: number;
  totalTasks: number;
};

const FEATURED_CERT_COURSES = [
  {
    id: "cs50",
    title: "CS50: Introduction to Computer Science",
    provider: "Harvard University",
    certificate: "Verified Certificate",
    duration: "12 Weeks",
    level: "Beginner to Intermediate",
    url: "https://cs50.harvard.edu/x",
    tags: ["C", "Python", "SQL", "Algorithms"],
  },
  {
    id: "google-data",
    title: "Google Data Analytics Professional Certificate",
    provider: "Google",
    certificate: "Official Career Certificate",
    duration: "6 Months (10 hrs/wk)",
    level: "Beginner",
    url: "https://www.coursera.org/professional-certificates/google-data-analytics",
    tags: ["SQL", "Spreadsheets", "Tableau", "R"],
  },
  {
    id: "fcc-rwd",
    title: "Responsive Web Design Certification",
    provider: "freeCodeCamp",
    certificate: "100% Free Verified Certificate",
    duration: "300 Hours",
    level: "Beginner",
    url: "https://www.freecodecamp.org/learn/2022/responsive-web-design/",
    tags: ["HTML5", "CSS3", "Flexbox", "Grid"],
  },
  {
    id: "helsinki-fs",
    title: "Full Stack Open: Modern Web Development",
    provider: "University of Helsinki",
    certificate: "University Certificate & Credits",
    duration: "Self-paced",
    level: "Intermediate",
    url: "https://fullstackopen.com/en/",
    tags: ["React", "Node.js", "TypeScript", "GraphQL"],
  },
];

export default function DashboardClient({
  fullName,
  email,
  bio,
  targetSkill,
  avatarUrl,
  xp,
  level,
  levelInfo,
  streakDays,
  totalHours,
  completedTasks,
  totalTasks,
  courses,
  badges,
  roadmaps,
}: {
  fullName: string;
  email: string;
  bio: string;
  targetSkill: string;
  avatarUrl: string;
  xp: number;
  level: number;
  levelInfo: any;
  streakDays: number;
  totalHours: number;
  completedTasks: number;
  totalTasks: number;
  courses: CourseItem[];
  badges: BadgeItem[];
  roadmaps: RoadmapItem[];
}) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  const name = fullName?.trim() || "Learner";
  const firstName = name.split(/\s+/)[0];

  // Dynamic Greeting based on time of day
  const hour = new Date().getHours();
  let greeting = "Good morning";
  if (hour >= 12 && hour < 17) greeting = "Good afternoon";
  else if (hour >= 17) greeting = "Good evening";

  const todayFormatted = new Intl.DateTimeFormat("en-US", {
    weekday: "long",
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(new Date());

  async function handleLogout() {
    setLoading(true);
    try {
      const response = await fetch("/api/logout", { method: "POST" });
      if (response.ok) {
        router.push("/login");
        router.refresh();
      }
    } finally {
      setLoading(false);
    }
  }

  // Calculate learning progress stats
  const overallRoadmapProgress =
    totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;

  // Weekly study goal (e.g. 10 hours target)
  const weeklyTargetHours = 10;
  const weeklyProgressPct = Math.min(
    100,
    Math.round((totalHours / weeklyTargetHours) * 100)
  );

  return (
    <main className="min-h-screen w-full bg-[#f7f7f5] text-zinc-900 antialiased">
      <div className="flex min-h-screen w-full">
        {/* ── SIDEBAR ─────────────────────────────────────────── */}
        <aside className="hidden w-64 shrink-0 flex-col border-r border-zinc-200 bg-white px-6 py-7 lg:flex">
          {/* Brand */}
          <Link href="/dashboard" className="mb-8 flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-zinc-900 font-semibold text-white">
              Q
            </div>
            <div>
              <span className="font-display text-base font-black tracking-tight text-white">
                Quest<span className="text-indigo-400">Learn</span>
              </span>
              <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                Learning Platform
              </p>
            </div>
          </Link>

          {/* User Status Card */}
          <div className="mb-6 rounded-2xl border border-slate-800 bg-slate-900/60 p-3.5">
            <div className="flex items-center gap-3">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-950 text-xl border border-indigo-500/30">
                {avatarUrl || firstName?.charAt(0).toUpperCase()}
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-xs font-bold text-white">{name}</p>
                <p className="text-[11px] font-semibold text-indigo-400">
                  Level {level} {levelInfo?.name || "Apprentice"}
                </p>
              </div>
            </div>
          </div>

          <p className="mb-2 text-[10px] font-bold uppercase tracking-wider text-slate-400">
            Navigation
          </p>

          <nav className="space-y-1">
            <Link
              href="/dashboard"
              className="flex items-center gap-3 rounded-xl bg-indigo-600/15 px-3.5 py-2.5 text-xs font-bold text-indigo-300 border border-indigo-500/30"
            >
              <span className="text-base">▦</span>
              Dashboard Overview
            </Link>

            <Link
              href="/courses"
              className="flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-xs font-semibold text-slate-400 transition hover:bg-slate-800/50 hover:text-white"
            >
              <span className="text-base" aria-hidden="true">C</span>
              Certificate Courses
            </Link>

            <Link
              href="/roadmap"
              className="flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-xs font-semibold text-slate-400 transition hover:bg-slate-800/50 hover:text-white"
            >
              <span className="text-base" aria-hidden="true">R</span>
              Quests &amp; Roadmaps
            </Link>

            <Link
              href="/progress"
              className="flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-xs font-semibold text-slate-400 transition hover:bg-slate-800/50 hover:text-white"
            >
              <span className="text-base" aria-hidden="true">A</span>
              Activity &amp; Heatmap
            </Link>

            <Link
              href="/learning-log"
              className="flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-xs font-semibold text-slate-400 transition hover:bg-slate-800/50 hover:text-white"
            >
              <span className="text-base" aria-hidden="true">L</span>
              Learning Log
            </Link>

            <Link
              href="/my-courses"
              className="flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-xs font-semibold text-slate-400 transition hover:bg-slate-800/50 hover:text-white"
            >
              <span className="text-base" aria-hidden="true">M</span>
              My Enrolled Courses
            </Link>

            <Link
              href="/profile"
              className="flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-xs font-semibold text-slate-400 transition hover:bg-slate-800/50 hover:text-white"
            >
              <span className="text-base" aria-hidden="true">P</span>
              Account Settings
            </Link>
          </nav>

          {/* Bottom Action */}
          <div className="mt-auto pt-6 border-t border-slate-800/60">
            <button
              onClick={handleLogout}
              disabled={loading}
              className="flex w-full items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-semibold text-slate-400 transition hover:bg-red-500/10 hover:text-red-400 disabled:opacity-50"
            >
              <span>↪</span>
              <span>{loading ? "Logging out..." : "Sign Out"}</span>
            </button>
          </div>
        </aside>

        {/* ── MAIN CONTENT ─────────────────────────────────────── */}
        <section className="min-w-0 flex-1">
          {/* Top Bar */}
          <header className="flex flex-wrap items-center justify-between gap-4 border-b border-zinc-200 bg-white px-6 py-4 sm:px-8 lg:px-10">
            <div>
              <p className="text-xs font-medium text-slate-400">
                {todayFormatted}
              </p>
              <p className="text-sm font-bold text-white">
                {targetSkill ? `Focus: ${targetSkill}` : "General Engineering & Skills"}
              </p>
            </div>

            <div className="flex items-center gap-3">
              {/* Streak */}
              <div className="flex items-center gap-2 rounded-lg border border-zinc-200 bg-white px-3 py-1.5 text-xs font-medium text-zinc-700">
                <span className="tabular-nums">{streakDays} days</span>
              </div>

              {/* XP */}
              <div className="flex items-center gap-2 rounded-lg border border-zinc-200 bg-white px-3 py-1.5 text-xs font-medium text-zinc-700">
                <span className="tabular-nums">{xp.toLocaleString()} XP</span>
              </div>

              {/* Profile Link */}
              <Link
                href="/profile"
                className="flex items-center gap-2 rounded-xl border border-slate-700 bg-slate-800 px-3 py-1.5 text-xs font-bold text-white hover:bg-slate-700 transition"
              >
                <span>{avatarUrl || firstName?.charAt(0).toUpperCase()}</span>
                <span>{firstName}</span>
              </Link>
            </div>
          </header>

          {/* Page Body */}
          <div className="space-y-8 px-6 py-8 sm:px-8 lg:px-10">
            {/* 1. EXECUTIVE WELCOME BANNER */}
            <section className="dashboard-welcome rounded-xl border border-zinc-200 bg-white p-6 sm:p-8">
              <div className="dashboard-welcome-art" aria-hidden="true" />
              <div className="relative z-10 max-w-2xl">
                <span className="text-xs font-semibold uppercase tracking-[0.12em] text-indigo-600">
                  Learning overview
                </span>

                <h1 className="mt-3 text-2xl font-black text-white sm:text-3xl">
                  {greeting}, {firstName}
                </h1>

                <p className="mt-2 text-xs leading-relaxed text-slate-300 sm:text-sm">
                  {streakDays > 0
                    ? `You're on an active ${streakDays}-day learning streak. Keep up the momentum to reach Level ${level + 1}.`
                    : "Track your progress, unlock verified certificate courses, and complete structured quests."}
                </p>

                <div className="mt-5 flex flex-wrap items-center gap-3">
                  <Link
                    href="/roadmap"
                    className="rounded-xl bg-indigo-600 px-5 py-2.5 text-xs font-bold text-white shadow-md shadow-indigo-600/20 transition hover:bg-indigo-500"
                  >
                    Resume Current Quest →
                  </Link>
                  <Link
                    href="/learning-log"
                    className="rounded-xl border border-slate-700 bg-slate-800/80 px-4 py-2.5 text-xs font-semibold text-slate-200 transition hover:bg-slate-700"
                  >
                    + Log Study Time
                  </Link>
                </div>
              </div>
            </section>

            {/* 2. CORE KPI METRICS (4 ESSENTIAL CARDS) */}
            <section className="dashboard-stats grid grid-cols-2 gap-4 sm:grid-cols-4">
              <div className="rounded-2xl border border-slate-800 bg-[#0E1322] p-5 shadow-sm">
                <div className="flex items-center justify-between text-slate-400 text-xs font-semibold">
                  <span>Hours Studied</span>
                  <span className="text-xs text-zinc-400">HRS</span>
                </div>
                <p className="mt-2 font-display text-2xl font-black text-white">
                  {totalHours.toFixed(1)}h
                </p>
                <p className="mt-1 text-[11px] text-slate-400">Total time logged</p>
              </div>

              <div className="rounded-2xl border border-slate-800 bg-[#0E1322] p-5 shadow-sm">
                <div className="flex items-center justify-between text-slate-400 text-xs font-semibold">
                  <span>Tasks Completed</span>
                  <span className="text-xs text-zinc-400">DONE</span>
                </div>
                <p className="mt-2 font-display text-2xl font-black text-white">
                  {completedTasks}
                  <span className="text-xs text-slate-400 font-normal"> / {totalTasks}</span>
                </p>
                <p className="mt-1 text-[11px] text-slate-400">Quests &amp; lessons</p>
              </div>

              <div className="rounded-2xl border border-slate-800 bg-[#0E1322] p-5 shadow-sm">
                <div className="flex items-center justify-between text-slate-400 text-xs font-semibold">
                  <span>Current Rank</span>
                  <span className="text-xs text-zinc-400">LVL</span>
                </div>
                <p className="mt-2 font-display text-xl font-black text-amber-400">
                  Lv {level} {levelInfo?.name || "Apprentice"}
                </p>
                <p className="mt-1 text-[11px] text-slate-400">
                  {levelInfo?.xpToNext > 0 ? `${levelInfo.xpToNext} XP to next level` : "Top tier reached"}
                </p>
              </div>

              <div className="rounded-2xl border border-slate-800 bg-[#0E1322] p-5 shadow-sm">
                <div className="flex items-center justify-between text-slate-400 text-xs font-semibold">
                  <span>Active Streak</span>
                  <span className="text-xs text-zinc-400">DAYS</span>
                </div>
                <p className="mt-2 font-display text-2xl font-black text-orange-400">
                  {streakDays} Days
                </p>
                <p className="mt-1 text-[11px] text-slate-400">Consecutive days</p>
              </div>
            </section>

            {/* 3. DEDICATED LEARNING PROGRESS SECTION */}
            <section className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-lg font-black text-white flex items-center gap-2">
                    Learning Progress
                  </h2>
                  <p className="text-xs text-slate-400">
                    Real-time status of your active learning roadmaps and completion rates
                  </p>
                </div>
                <Link
                  href="/progress"
                  className="text-xs font-bold text-indigo-400 hover:underline"
                >
                  View Heatmap &amp; Detailed Analytics →
                </Link>
              </div>

              <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
                {/* Active Roadmaps Progress */}
                <div className="rounded-2xl border border-slate-800 bg-[#0E1322] p-5 lg:col-span-2">
                  <div className="flex items-center justify-between border-b border-slate-800/80 pb-3">
                    <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
                      Active Roadmaps &amp; Quests ({roadmaps.length})
                    </span>
                    <Link
                      href="/roadmap"
                      className="text-xs font-semibold text-indigo-400 hover:text-indigo-300"
                    >
                      Open Roadmap →
                    </Link>
                  </div>

                  {roadmaps.length === 0 ? (
                    <div className="py-8 text-center">
                      <p className="mt-2 text-xs text-slate-400">
                        No active roadmaps found. Generate your first structured quest path!
                      </p>
                      <Link
                        href="/roadmap"
                        className="mt-3 inline-block rounded-xl bg-indigo-600 px-4 py-2 text-xs font-bold text-white hover:bg-indigo-500"
                      >
                        Create Roadmap
                      </Link>
                    </div>
                  ) : (
                    <div className="mt-4 space-y-4">
                      {roadmaps.map((r) => (
                        <div
                          key={r.id}
                          className="rounded-xl border border-slate-800/80 bg-slate-900/50 p-4 transition hover:border-slate-700"
                        >
                          <div className="flex items-center justify-between">
                            <span className="rounded-md bg-indigo-500/10 px-2 py-0.5 text-[10px] font-bold text-indigo-300 border border-indigo-500/20">
                              {r.level} • {r.durationDays} Days
                            </span>
                            <span className="text-xs font-black text-indigo-400">
                              {r.progress}% Completed
                            </span>
                          </div>

                          <h3 className="mt-2 text-sm font-bold text-white">
                            {r.title}
                          </h3>

                          {/* Progress bar */}
                          <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-slate-800">
                            <div
                              className="h-full bg-gradient-to-r from-indigo-500 to-purple-500 transition-all duration-500"
                              style={{ width: `${r.progress}%` }}
                            />
                          </div>

                          <div className="mt-3 flex items-center justify-between text-[11px] text-slate-400">
                            <span>
                              {r.completedTasks} of {r.totalTasks} tasks completed
                            </span>
                            <Link
                              href="/roadmap"
                              className="font-bold text-indigo-400 hover:underline"
                            >
                              Continue Quest →
                            </Link>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Overall Progress & Level Breakdown */}
                <div className="flex flex-col justify-between rounded-2xl border border-slate-800 bg-[#0E1322] p-5">
                  <div>
                    <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 border-b border-slate-800/80 pb-3">
                      Level &amp; Study Cadence
                    </h3>

                    {/* Level Progress */}
                    <div className="mt-4">
                      <div className="flex justify-between text-xs font-bold">
                        <span className="text-white">Rank Progression</span>
                        <span className="text-amber-400 font-extrabold">{levelInfo?.progressToNext || 0}%</span>
                      </div>
                      <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-slate-800">
                        <div
                          className="h-full bg-gradient-to-r from-amber-400 to-orange-400"
                          style={{ width: `${levelInfo?.progressToNext || 0}%` }}
                        />
                      </div>
                      <p className="mt-1.5 text-[11px] text-slate-400">
                        Level {level} {levelInfo?.name || "Apprentice"} ({xp.toLocaleString()} XP)
                      </p>
                    </div>

                    {/* Weekly Target Hours */}
                    <div className="mt-6 border-t border-slate-800/80 pt-4">
                      <div className="flex justify-between text-xs font-bold">
                        <span className="text-white">Weekly Study Target</span>
                        <span className="text-indigo-400 font-extrabold">
                          {totalHours.toFixed(1)} / {weeklyTargetHours} hrs
                        </span>
                      </div>
                      <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-slate-800">
                        <div
                          className="h-full bg-indigo-500"
                          style={{ width: `${weeklyProgressPct}%` }}
                        />
                      </div>
                      <p className="mt-1.5 text-[11px] text-slate-400">
                        {weeklyProgressPct >= 100
                          ? "Weekly target achieved! Outstanding work."
                          : `${(weeklyTargetHours - totalHours).toFixed(1)} hours left to reach weekly goal`}
                      </p>
                    </div>
                  </div>

                  <Link
                    href="/learning-log"
                    className="mt-6 block text-center rounded-xl bg-slate-800 py-2.5 text-xs font-bold text-white hover:bg-slate-700 transition"
                  >
                    Log Study Session
                  </Link>
                </div>
              </div>
            </section>

            {/* 4. CERTIFICATE COURSES PRIORITY SECTION */}
            <section className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-lg font-black text-white flex items-center gap-2">
                    Certificate Courses
                    <span className="rounded-full bg-amber-500/10 border border-amber-500/30 px-2.5 py-0.5 text-[10px] font-bold uppercase text-amber-400">
                      Priority Catalog
                    </span>
                  </h2>
                  <p className="text-xs text-slate-400">
                    Courses featuring recognized or free completion certificates are prioritized first
                  </p>
                </div>

                <Link
                  href="/courses"
                  className="text-xs font-bold text-indigo-400 hover:underline"
                >
                  Explore Full Catalog ({courses.length + FEATURED_CERT_COURSES.length}) →
                </Link>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {FEATURED_CERT_COURSES.map((c) => (
                  <div
                    key={c.id}
                    className="flex flex-col justify-between rounded-2xl border border-slate-800 bg-[#0E1322] p-5 shadow-sm transition hover:border-indigo-500/40 hover:-translate-y-0.5"
                  >
                    <div>
                      <div className="flex items-center justify-between text-[10px] font-bold">
                        <span className="text-slate-400">{c.provider}</span>
                        <span className="rounded-full bg-amber-500/10 px-2 py-0.5 text-amber-400 border border-amber-500/20">
                          {c.certificate}
                        </span>
                      </div>

                      <h3 className="mt-3 text-sm font-bold text-white leading-snug">
                        {c.title}
                      </h3>

                      <div className="mt-3 flex flex-wrap gap-1">
                        {c.tags.map((tag) => (
                          <span
                            key={tag}
                            className="rounded-md bg-slate-900 px-1.5 py-0.5 text-[10px] text-slate-400"
                          >
                            {tag}
                          </span>
                        ))}
                      </div>
                    </div>

                    <div className="mt-5 border-t border-slate-800/80 pt-3 flex items-center justify-between">
                      <span className="text-[11px] text-slate-400">
                        {c.level}
                      </span>
                      <a
                        href={c.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="rounded-lg bg-indigo-600/15 px-2.5 py-1 text-xs font-bold text-indigo-300 hover:bg-indigo-600/30 transition"
                      >
                        Enroll ↗
                      </a>
                    </div>
                  </div>
                ))}
              </div>
            </section>

            {/* 5. ACHIEVEMENTS & BADGES SHELF */}
            {badges.length > 0 && (
              <section className="rounded-2xl border border-slate-800 bg-[#0E1322] p-5">
                <div className="flex items-center justify-between mb-3 border-b border-slate-800/80 pb-3">
                  <div>
                    <h3 className="text-sm font-bold text-white flex items-center gap-2">
                      🏆 Earned Badges ({badges.length})
                    </h3>
                    <p className="text-[11px] text-slate-400">Milestone achievements</p>
                  </div>
                  <Link
                    href="/progress"
                    className="text-xs font-semibold text-indigo-400 hover:underline"
                  >
                    View All Badges →
                  </Link>
                </div>

                <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                  {badges.slice(0, 4).map((b) => (
                    <div
                      key={b.id}
                      className="flex items-center gap-3 rounded-xl border border-slate-800/80 bg-slate-900/40 p-3"
                    >
                      <span className="text-2xl">{b.icon}</span>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-xs font-bold text-white">{b.name}</p>
                        <p className="truncate text-[10px] text-slate-400">{b.description}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            )}
          </div>
        </section>
      </div>
    </main>
  );
}