"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

type Session = {
  id: string;
  date: string;
  hours: number;
  studied: boolean;
  topic?: string;
  notes?: string;
  course?: { title: string };
};

type Badge = {
  id: string;
  name: string;
  description: string;
  icon: string;
  color: string;
  isEarned: boolean;
  earnedAt?: string;
};

export default function ProgressPage() {
  const [profile, setProfile] = useState<any>(null);
  const [sessions, setSessions] = useState<Session[]>([]);
  const [badges, setBadges] = useState<Badge[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedCell, setSelectedCell] = useState<{ date: string; hours: number; count: number } | null>(null);

  useEffect(() => {
    async function loadData() {
      try {
        const [profRes, sessRes, badgeRes] = await Promise.all([
          fetch("/api/profile"),
          fetch("/api/learning-sessions"),
          fetch("/api/gamification/badges"),
        ]);

        if (profRes.ok) {
          const pData = await profRes.json();
          setProfile(pData);
        }

        if (sessRes.ok) {
          const sData = await sessRes.json();
          setSessions(sData.sessions || []);
        }

        if (badgeRes.ok) {
          const bData = await badgeRes.json();
          setBadges(bData.badges || []);
        }
      } catch (err) {
        console.error("Error loading progress data:", err);
      } finally {
        setLoading(false);
      }
    }

    loadData();
  }, []);

  // Compute 52-week calendar grid (past 365 days)
  const today = new Date();
  const dateMap: { [dateStr: string]: { hours: number; count: number } } = {};

  sessions.forEach((s) => {
    const dStr = s.date.split("T")[0];
    if (!dateMap[dStr]) dateMap[dStr] = { hours: 0, count: 0 };
    if (s.studied) {
      dateMap[dStr].hours += s.hours;
      dateMap[dStr].count += 1;
    }
  });

  // Generate 52 weeks (7 days each)
  const weeks: { date: Date; dateStr: string; hours: number; count: number; level: number }[][] = [];
  const startDate = new Date();
  startDate.setDate(today.getDate() - 52 * 7 + 1);

  let currentWeek: { date: Date; dateStr: string; hours: number; count: number; level: number }[] = [];

  for (let d = new Date(startDate); d <= today; d.setDate(d.getDate() + 1)) {
    const cur = new Date(d);
    const dateStr = cur.toISOString().split("T")[0];
    const data = dateMap[dateStr] || { hours: 0, count: 0 };

    let level = 0;
    if (data.hours > 0 || data.count > 0) {
      if (data.hours >= 3 || data.count >= 3) level = 4;
      else if (data.hours >= 2 || data.count >= 2) level = 3;
      else if (data.hours >= 1) level = 2;
      else level = 1;
    }

    currentWeek.push({
      date: cur,
      dateStr,
      hours: data.hours,
      count: data.count,
      level,
    });

    if (currentWeek.length === 7) {
      weeks.push(currentWeek);
      currentWeek = [];
    }
  }

  if (currentWeek.length > 0) {
    weeks.push(currentWeek);
  }

  const levelColor = (level: number) => {
    switch (level) {
      case 1:
        return "bg-indigo-900 border-indigo-700/50";
      case 2:
        return "bg-indigo-600 border-indigo-500/50";
      case 3:
        return "bg-purple-500 border-purple-400/50";
      case 4:
        return "bg-amber-400 border-amber-300";
      default:
        return "bg-slate-900 border-slate-800";
    }
  };

  const totalStudyHours = sessions.reduce(
    (acc, s) => acc + (s.studied ? s.hours : 0),
    0
  );

  return (
    <main className="min-h-screen bg-[#0A0F1E] px-4 py-10 text-slate-100 sm:px-8 lg:px-12">
      <div className="mx-auto max-w-7xl space-y-10">
        {/* Navigation & Header */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <Link
              href="/dashboard"
              className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-indigo-400 hover:text-indigo-300"
            >
              ← Back to Dashboard
            </Link>
            <h1 className="mt-2 text-3xl font-black text-white sm:text-4xl">
              Learning Progress
            </h1>
            <p className="mt-1 text-sm text-slate-400">
              Contribution heatmap, study milestones, and achievement showcase
            </p>
          </div>

          <Link
            href="/learning-log"
            className="rounded-xl border border-indigo-500/30 bg-indigo-500/10 px-4 py-2.5 text-xs font-bold text-indigo-300 hover:bg-indigo-500/20"
          >
            + Log Learning Session
          </Link>
        </div>

        {/* TOP STATS CARDS */}
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
          <div className="rounded-3xl border border-slate-800 bg-[#0D1428] p-5 shadow-xl">
            <p className="mt-2 text-xs font-bold uppercase tracking-wider text-slate-400">
              Current Streak
            </p>
            <p className="mt-1 font-display text-2xl font-black text-orange-400">
              {profile?.streakDays || 0} Days
            </p>
            <p className="mt-1 text-[11px] text-slate-500">Consecutive learning</p>
          </div>

          <div className="rounded-3xl border border-slate-800 bg-[#0D1428] p-5 shadow-xl">
            <p className="mt-2 text-xs font-bold uppercase tracking-wider text-slate-400">
              Total Hours
            </p>
            <p className="mt-1 font-display text-2xl font-black text-blue-400">
              {totalStudyHours.toFixed(1)}h
            </p>
            <p className="mt-1 text-[11px] text-slate-500">Across all sessions</p>
          </div>

          <div className="rounded-3xl border border-slate-800 bg-[#0D1428] p-5 shadow-xl">
            <p className="mt-2 text-xs font-bold uppercase tracking-wider text-slate-400">
              Lessons Finished
            </p>
            <p className="mt-1 font-display text-2xl font-black text-emerald-400">
              {profile?.completedTasks || 0}
            </p>
            <p className="mt-1 text-[11px] text-slate-500">Quests and tasks</p>
          </div>

          <div className="rounded-3xl border border-slate-800 bg-[#0D1428] p-5 shadow-xl">
            <p className="mt-2 text-xs font-bold uppercase tracking-wider text-slate-400">
              XP Points
            </p>
            <p className="mt-1 font-display text-2xl font-black text-amber-400">
              {(profile?.xp || 0).toLocaleString()}
            </p>
            <p className="mt-1 text-[11px] text-slate-500">Level {profile?.level || 1} Rank</p>
          </div>
        </div>

        {/* 52-WEEK CONTRIBUTION HEATMAP */}
        <section className="rounded-3xl border border-indigo-500/20 bg-[#0D1428] p-6 shadow-2xl sm:p-8">
          <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
            <div>
              <h2 className="text-xl font-black text-white flex items-center gap-2">
                📅 52-Week Contribution Heatmap
              </h2>
              <p className="text-xs text-slate-400">
                Visual record of learning consistency and hours logged over the past year
              </p>
            </div>

            {selectedCell && (
              <div className="rounded-xl border border-indigo-500/30 bg-indigo-500/10 px-3 py-1.5 text-xs font-bold text-indigo-300">
                {selectedCell.date}: {selectedCell.hours} hrs ({selectedCell.count} sessions)
              </div>
            )}
          </div>

          {/* Heatmap Grid */}
          <div className="mt-6 overflow-x-auto pb-4">
            <div className="flex gap-1.5 min-w-[750px]">
              {weeks.map((week, wIdx) => (
                <div key={wIdx} className="flex flex-col gap-1.5">
                  {week.map((day) => (
                    <div
                      key={day.dateStr}
                      onClick={() =>
                        setSelectedCell({
                          date: day.dateStr,
                          hours: day.hours,
                          count: day.count,
                        })
                      }
                      title={`${day.dateStr}: ${day.hours} hrs (${day.count} sessions)`}
                      className={`h-3.5 w-3.5 rounded-sm border cursor-pointer transition hover:scale-125 ${levelColor(
                        day.level
                      )}`}
                    />
                  ))}
                </div>
              ))}
            </div>
          </div>

          {/* Heatmap Legend */}
          <div className="mt-4 flex flex-wrap items-center justify-between gap-4 border-t border-slate-800 pt-4 text-xs text-slate-400">
            <span>Learn everyday to keep your heatmap vibrant</span>

            <div className="flex items-center gap-2">
              <span className="text-[11px]">Less</span>
              <div className="h-3 w-3 rounded-sm border border-slate-800 bg-slate-900" />
              <div className="h-3 w-3 rounded-sm border border-indigo-700/50 bg-indigo-900" />
              <div className="h-3 w-3 rounded-sm border border-indigo-500/50 bg-indigo-600" />
              <div className="h-3 w-3 rounded-sm border border-purple-400/50 bg-purple-500" />
              <div className="h-3 w-3 rounded-sm border border-amber-300 bg-amber-400" />
              <span className="text-[11px]">More</span>
            </div>
          </div>
        </section>

        {/* FULL BADGES GALLERY */}
        <section className="space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-xl font-black text-white flex items-center gap-2">
                🏆 Achievement Badges Gallery ({badges.filter((b) => b.isEarned).length}/{badges.length})
              </h2>
              <p className="text-xs text-slate-400">
                Unlock milestones across courses, streaks, and learning hours
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {badges.map((b) => (
              <div
                key={b.id}
                className={`flex items-start gap-4 rounded-3xl border p-5 shadow-lg transition ${
                  b.isEarned
                    ? "border-purple-500/40 bg-gradient-to-br from-[#121936] to-[#1c143d] shadow-purple-500/10"
                    : "border-slate-800 bg-slate-900/40 opacity-50 grayscale"
                }`}
              >
                <div
                  className={`flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl text-3xl ${
                    b.isEarned ? "bg-purple-600/20 border border-purple-400/40" : "bg-slate-800"
                  }`}
                >
                  {b.icon}
                </div>

                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="font-extrabold text-white text-sm">{b.name}</h3>
                    <span
                      className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full ${
                        b.isEarned
                          ? "bg-emerald-500/20 text-emerald-300 border border-emerald-500/30"
                          : "bg-slate-800 text-slate-400"
                      }`}
                    >
                      {b.isEarned ? "Unlocked" : "Locked"}
                    </span>
                  </div>

                  <p className="mt-1 text-xs text-slate-300 leading-relaxed">
                    {b.description}
                  </p>

                  {b.isEarned && b.earnedAt && (
                    <p className="mt-2 text-[10px] text-purple-300 font-semibold">
                      Unlocked on {new Date(b.earnedAt).toLocaleDateString()}
                    </p>
                  )}
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* RECENT SESSIONS LOG */}
        <section className="rounded-3xl border border-slate-800 bg-[#0D1428] p-6 shadow-xl sm:p-8">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-bold text-white">Recent Learning Sessions</h3>
            <Link href="/learning-log" className="text-xs font-bold text-indigo-400 hover:underline">
              Log Session →
            </Link>
          </div>

          {sessions.length === 0 ? (
            <p className="text-xs text-slate-400">
              No study sessions logged yet. Record your learning time in the Learning Log!
            </p>
          ) : (
            <div className="divide-y divide-slate-800/80">
              {sessions.slice(0, 5).map((s) => (
                <div key={s.id} className="flex items-center justify-between py-3.5 text-xs">
                  <div>
                    <p className="font-bold text-white">
                      {s.course?.title || s.topic || "Self-directed Study"}
                    </p>
                    <p className="text-[11px] text-slate-400">
                      {new Date(s.date).toLocaleDateString()} {s.notes ? `• ${s.notes}` : ""}
                    </p>
                  </div>
                  <span className="rounded-lg bg-indigo-500/10 px-2.5 py-1 font-bold text-indigo-400">
                    {s.hours} hrs
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
