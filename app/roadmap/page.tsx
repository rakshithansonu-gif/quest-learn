"use client";

import Link from "next/link";
import { useState, useEffect } from "react";
import Confetti from "../components/ui/Confetti";
import XPPopup, { ToastEvent } from "../components/ui/XPPopup";

type Task = {
  id: string;
  title: string;
  description: string | null;
  dayNumber: number;
  isCompleted: boolean;
  questNumber: number;
  questName: string;
  xpReward: number;
};

type Roadmap = {
  id: string;
  title: string;
  skill: string;
  level: string;
  durationDays: number;
  courseTitle: string | null;
  courseProvider: string | null;
  tasks: Task[];
};

export default function RoadmapPage() {
  const [skill, setSkill] = useState("");
  const [level, setLevel] = useState("Beginner");
  const [duration, setDuration] = useState("15");
  const [message, setMessage] = useState("");
  const [selectedCourse, setSelectedCourse] = useState<any>(null);

  const [roadmap, setRoadmap] = useState<Roadmap | null>(null);
  const [roadmaps, setRoadmaps] = useState<Roadmap[]>([]);
  const [generating, setGenerating] = useState(false);

  // Animations & Gamification UI
  const [showConfetti, setShowConfetti] = useState(false);
  const [toastEvent, setToastEvent] = useState<ToastEvent | null>(null);
  const [completingTaskId, setCompletingTaskId] = useState<string | null>(null);

  // Check if course was selected from Course Discovery
  useEffect(() => {
    const saved = sessionStorage.getItem("selectedCourse");
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        setSelectedCourse(parsed);
        setSkill(parsed.title || "");
      } catch (e) {
        console.error(e);
      }
    }
  }, []);

  // Fetch user roadmaps
  useEffect(() => {
    async function loadRoadmaps() {
      try {
        const res = await fetch("/api/roadmap");
        const data = await res.json();
        if (res.ok && data.roadmaps) {
          setRoadmaps(data.roadmaps);
          if (data.roadmaps.length > 0) {
            setRoadmap(data.roadmaps[0]);
          }
        }
      } catch (err) {
        console.error("Error loading roadmaps:", err);
      }
    }
    loadRoadmaps();
  }, []);

  // Compute progress
  const totalTasks = roadmap?.tasks?.length || 0;
  const completedTasks = roadmap?.tasks?.filter((t) => t.isCompleted).length || 0;
  const progressPercent = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;

  // Group tasks into Quests
  const questsMap: {
    [questNum: number]: {
      name: string;
      tasks: Task[];
      isLocked: boolean;
      isCompleted: boolean;
    };
  } = {};

  if (roadmap && roadmap.tasks) {
    // Sort tasks by day number
    const sorted = [...roadmap.tasks].sort((a, b) => a.dayNumber - b.dayNumber);

    // Group into 3 quests if questNumber is not set or default
    const total = sorted.length;
    const third = Math.ceil(total / 3);

    sorted.forEach((t) => {
      let qNum = t.questNumber || 1;
      let qName = t.questName || "Quest 1: The Foundation";

      if (!t.questNumber) {
        if (t.dayNumber > third && t.dayNumber <= third * 2) {
          qNum = 2;
          qName = "Quest 2: Core Concepts";
        } else if (t.dayNumber > third * 2) {
          qNum = 3;
          qName = "Quest 3: Capstone & Mastery";
        }
      }

      if (!questsMap[qNum]) {
        questsMap[qNum] = {
          name: qName,
          tasks: [],
          isLocked: false,
          isCompleted: false,
        };
      }
      questsMap[qNum].tasks.push(t);
    });

    // Determine lock gating: Quest N is locked if Quest N-1 is not 100% complete
    const questNumbers = Object.keys(questsMap)
      .map(Number)
      .sort((a, b) => a - b);

    questNumbers.forEach((qNum, idx) => {
      const q = questsMap[qNum];
      q.isCompleted = q.tasks.length > 0 && q.tasks.every((t) => t.isCompleted);
      if (idx > 0) {
        const prevQ = questsMap[questNumbers[idx - 1]];
        q.isLocked = !prevQ.isCompleted;
      }
    });
  }

  // Toggle task completion
  async function toggleTask(task: Task, questIsLocked: boolean) {
    if (questIsLocked) {
      alert("This quest is locked. Complete the previous quest first.");
      return;
    }

    setCompletingTaskId(task.id);
    const newStatus = !task.isCompleted;

    try {
      const res = await fetch(`/api/roadmap/tasks/${task.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isCompleted: newStatus }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.message || "Failed to update task.");
      }

      // Update state
      if (roadmap) {
        const updatedTasks = roadmap.tasks.map((t) =>
          t.id === task.id ? { ...t, isCompleted: newStatus } : t
        );
        const updatedRoadmap = { ...roadmap, tasks: updatedTasks };
        setRoadmap(updatedRoadmap);

        setRoadmaps((prev) =>
          prev.map((r) => (r.id === roadmap.id ? updatedRoadmap : r))
        );

        // Check if quest or task was completed
        if (newStatus) {
          setToastEvent({
            id: String(Date.now()),
            type: "xp",
            amount: data.xpGained || 20,
          });

          // Check if newly unlocked badges
          if (data.gamification?.newlyAwardedBadges?.length > 0) {
            const badge = data.gamification.newlyAwardedBadges[0];
            setTimeout(() => {
              setToastEvent({
                id: String(Date.now() + 1),
                type: "badge",
                title: badge.name,
                icon: badge.icon,
              });
            }, 1000);
          }

          // Check if quest completed
          const q = questsMap[task.questNumber];
          if (q) {
            const allCompleted = q.tasks.every((t) =>
              t.id === task.id ? true : t.isCompleted
            );
            if (allCompleted) {
              setShowConfetti(true);
            }
          }
        }
      }
    } catch (err) {
      console.error(err);
      alert("Unable to update task completion.");
    } finally {
      setCompletingTaskId(null);
    }
  }

  // Generate new roadmap
  async function handleCreateRoadmap(e: React.FormEvent) {
    e.preventDefault();
    if (!skill.trim()) return;

    setGenerating(true);
    setMessage("Generating your learning roadmap...");

    try {
      const aiRes = await fetch("/api/roadmap/generate-tasks", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          skill,
          level,
          durationDays: Number(duration),
          courseTitle: selectedCourse?.title || null,
          courseDescription: selectedCourse?.description || null,
        }),
      });

      const aiData = await aiRes.json();
      if (!aiRes.ok) {
        throw new Error(aiData.message || "AI task generation failed.");
      }

      setMessage("Saving your structured quest roadmap...");

      const saveRes = await fetch("/api/roadmap", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          skill,
          level,
          durationDays: Number(duration),
          courseTitle: selectedCourse?.title || null,
          courseProvider: selectedCourse?.provider || null,
          courseUrl: selectedCourse?.url || null,
          courseDescription: selectedCourse?.description || null,
          tasks: aiData.tasks,
        }),
      });

      const saveData = await saveRes.json();
      if (!saveRes.ok) {
        throw new Error(saveData.message || "Failed to save roadmap.");
      }

      setRoadmap(saveData.roadmap);
      setRoadmaps((prev) => [saveData.roadmap, ...prev]);
      setMessage("Your learning roadmap is ready.");
      sessionStorage.removeItem("selectedCourse");
      setSelectedCourse(null);
    } catch (err) {
      setMessage(err instanceof Error ? err.message : "Error generating roadmap.");
    } finally {
      setGenerating(false);
    }
  }

  return (
    <main className="min-h-screen bg-[#0A0F1E] px-4 py-10 text-slate-100 sm:px-8 lg:px-12">
      <Confetti active={showConfetti} onDone={() => setShowConfetti(false)} />
      <XPPopup event={toastEvent} onDismiss={() => setToastEvent(null)} />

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
              Roadmaps &amp; Quests
            </h1>
            <p className="mt-1 text-sm text-slate-400">
              Interactive node graph, sequential gating, and checklist progression
            </p>
          </div>

          <Link
            href="/courses"
            className="rounded-xl border border-indigo-500/30 bg-indigo-500/10 px-4 py-2.5 text-xs font-bold text-indigo-300 hover:bg-indigo-500/20"
          >
            + Select from Courses
          </Link>
        </div>

        {/* ACTIVE ROADMAP & QUEST GRAPH */}
        {roadmap && (
          <div className="space-y-8">
            {/* Roadmap Header Card */}
            <div className="rounded-3xl border border-indigo-500/25 bg-[#0D1428] p-6 shadow-2xl sm:p-8">
              <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
                <div>
                  <div className="flex items-center gap-2.5">
                    <span className="rounded-full bg-indigo-500/20 px-3 py-1 text-xs font-bold text-indigo-300 border border-indigo-500/30">
                      {roadmap.level} Level
                    </span>
                    <span className="text-xs font-semibold text-slate-400">
                      {roadmap.durationDays} Days Path
                    </span>
                    {roadmap.courseProvider && (
                      <span className="text-xs text-amber-400">
                        • {roadmap.courseProvider}
                      </span>
                    )}
                  </div>
                  <h2 className="mt-2 text-2xl font-black text-white sm:text-3xl">
                    {roadmap.title}
                  </h2>
                </div>

                <div className="flex items-center gap-3">
                  {roadmaps.length > 1 && (
                    <select
                      value={roadmap.id}
                      onChange={(e) => {
                        const r = roadmaps.find((x) => x.id === e.target.value);
                        if (r) setRoadmap(r);
                      }}
                      className="rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-xs font-semibold text-white focus:outline-none"
                    >
                      {roadmaps.map((r) => (
                        <option key={r.id} value={r.id}>
                          {r.title}
                        </option>
                      ))}
                    </select>
                  )}
                </div>
              </div>

              {/* Overall Progress */}
              <div className="mt-6 border-t border-slate-800 pt-5">
                <div className="flex justify-between text-xs font-bold text-slate-400">
                  <span>Quest Roadmap Progression</span>
                  <span className="text-indigo-400 font-extrabold">{progressPercent}% Completed</span>
                </div>
                <div className="mt-2 h-3 w-full overflow-hidden rounded-full bg-slate-900 border border-slate-800">
                  <div
                    className="h-full bg-gradient-to-r from-indigo-500 via-purple-500 to-amber-400 transition-all duration-500"
                    style={{ width: `${progressPercent}%` }}
                  />
                </div>
                <div className="mt-2 flex justify-between text-[11px] text-slate-500">
                  <span>{completedTasks} of {totalTasks} lessons checked</span>
                  <span>+{completedTasks * 20} XP earned on this roadmap</span>
                </div>
              </div>
            </div>

            {/* VISUAL SVG NODE ROADMAP */}
            <section className="rounded-3xl border border-slate-800 bg-[#0D1428] p-6 shadow-2xl sm:p-8">
              <div className="flex items-center justify-between mb-6">
                <div>
                  <h3 className="text-lg font-bold text-white flex items-center gap-2">
                    Visual Quest Path
                  </h3>
                  <p className="text-xs text-slate-400">
                    Connect milestones in sequence. Locked quests require finishing prior stages.
                  </p>
                </div>
              </div>

              {/* Node Connector Graph */}
              <div className="flex flex-col items-center justify-center gap-4 py-4 md:flex-row md:gap-8">
                {Object.keys(questsMap).map((qKey, index, arr) => {
                  const qNum = Number(qKey);
                  const q = questsMap[qNum];
                  const qCompletedTasks = q.tasks.filter((t) => t.isCompleted).length;

                  return (
                    <div key={qNum} className="flex flex-col items-center md:flex-row md:gap-8">
                      {/* Quest Milestone Node */}
                      <div
                        className={`relative flex w-64 flex-col rounded-2xl border p-5 shadow-lg transition ${
                          q.isLocked
                            ? "border-slate-800 bg-slate-900/40 opacity-60"
                            : q.isCompleted
                            ? "border-emerald-500/40 bg-emerald-950/20"
                            : "border-indigo-500/50 bg-[#121936] shadow-indigo-500/10"
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <span
                            className={`flex h-8 w-8 items-center justify-center rounded-xl text-xs font-black ${
                              q.isCompleted
                                ? "bg-emerald-500 text-slate-950"
                                : q.isLocked
                                ? "bg-slate-800 text-slate-400"
                                : "bg-indigo-600 text-white"
                            }`}
                          >
                            {q.isCompleted ? "Done" : q.isLocked ? "Locked" : qNum}
                          </span>
                          <span
                            className={`text-[10px] font-extrabold uppercase tracking-wider ${
                              q.isCompleted
                                ? "text-emerald-400"
                                : q.isLocked
                                ? "text-slate-500"
                                : "text-indigo-400"
                            }`}
                          >
                            {q.isCompleted
                              ? "Completed"
                              : q.isLocked
                              ? "Locked"
                              : "In Progress"}
                          </span>
                        </div>

                        <h4 className="mt-3 font-bold text-white text-sm">
                          {q.name}
                        </h4>

                        <p className="mt-1 text-xs text-slate-400">
                          {qCompletedTasks}/{q.tasks.length} tasks completed
                        </p>

                        <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
                          <div
                            className={`h-full ${
                              q.isCompleted ? "bg-emerald-400" : "bg-indigo-500"
                            }`}
                            style={{
                              width: `${
                                q.tasks.length > 0
                                  ? Math.round((qCompletedTasks / q.tasks.length) * 100)
                                  : 0
                              }%`,
                            }}
                          />
                        </div>
                      </div>

                      {/* Connector Arrow */}
                      {index < arr.length - 1 && (
                        <div className="my-2 text-xl text-slate-600 md:my-0">
                          →
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </section>

            {/* QUEST TASK LISTS WITH GATING */}
            <div className="space-y-6">
              {Object.keys(questsMap).map((qKey) => {
                const qNum = Number(qKey);
                const q = questsMap[qNum];

                return (
                  <div
                    key={qNum}
                    className={`rounded-3xl border p-6 shadow-xl transition sm:p-8 ${
                      q.isLocked
                        ? "border-slate-800/80 bg-slate-900/40"
                        : "border-slate-800 bg-[#0D1428]"
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-4">
                      <div className="flex items-center gap-3">
                        <span
                          className={`flex h-9 w-9 items-center justify-center rounded-xl text-sm font-black ${
                            q.isCompleted
                              ? "bg-emerald-500/20 text-emerald-400 border border-emerald-500/30"
                              : q.isLocked
                              ? "bg-slate-800 text-slate-500"
                              : "bg-indigo-600/20 text-indigo-400 border border-indigo-500/30"
                          }`}
                        >
                          {q.isCompleted ? "Done" : q.isLocked ? "Locked" : qNum}
                        </span>
                        <div>
                          <h3 className="text-lg font-black text-white">
                            {q.name}
                          </h3>
                          <p className="text-xs text-slate-400">
                            {q.isLocked
                              ? `Locked: Complete Quest ${qNum - 1} to unlock this stage`
                              : `${q.tasks.filter((t) => t.isCompleted).length} of ${
                                  q.tasks.length
                                } lessons completed`}
                          </p>
                        </div>
                      </div>

                      {q.isLocked && (
                        <span className="rounded-full bg-slate-800 px-3 py-1 text-xs font-bold text-slate-400">
                          Level locked
                        </span>
                      )}
                    </div>

                    {/* Task Checklist */}
                    <div className="mt-5 divide-y divide-slate-800/60">
                      {q.tasks.map((task) => (
                        <div
                          key={task.id}
                          className={`flex items-start gap-3.5 py-4 transition ${
                            q.isLocked ? "opacity-50" : "hover:bg-slate-900/30"
                          }`}
                        >
                          <button
                            type="button"
                            disabled={q.isLocked || completingTaskId === task.id}
                            onClick={() => toggleTask(task, q.isLocked)}
                            className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border transition ${
                              task.isCompleted
                                ? "border-emerald-500 bg-emerald-500 text-slate-950 font-black text-xs"
                                : "border-slate-600 bg-slate-800 hover:border-indigo-400"
                            }`}
                          >
                            {task.isCompleted ? "✓" : ""}
                          </button>

                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="text-[11px] font-bold text-indigo-400">
                                Day {task.dayNumber}
                              </span>
                              <h4
                                className={`text-sm font-bold ${
                                  task.isCompleted
                                    ? "text-slate-400 line-through"
                                    : "text-white"
                                }`}
                              >
                                {task.title}
                              </h4>
                              <span className="rounded-full bg-amber-500/10 px-2 py-0.5 text-[10px] font-black text-amber-400">
                                +{task.xpReward || 20} XP
                              </span>
                            </div>

                            {task.description && (
                              <p className="mt-1 text-xs text-slate-400 leading-relaxed">
                                {task.description}
                              </p>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* CREATE / GENERATE NEW ROADMAP FORM */}
        <section className="rounded-3xl border border-indigo-500/20 bg-[#0D1428] p-6 shadow-2xl sm:p-8">
          <div className="max-w-2xl">
            <h2 className="text-xl font-black text-white">
              Create a New Quest Roadmap
            </h2>
            <p className="mt-1 text-xs text-slate-400">
              Generate a sequenced, milestone-gated curriculum tailored with Google Gemini AI
            </p>

            {message && (
              <div className="mt-4 rounded-xl border border-indigo-500/30 bg-indigo-500/10 p-3 text-xs font-semibold text-indigo-300">
                {message}
              </div>
            )}

            {selectedCourse && (
              <div className="mt-4 flex items-center justify-between rounded-2xl border border-amber-500/30 bg-amber-500/5 p-4 text-xs">
                <div>
                  <span className="font-bold text-amber-400">Selected Course:</span>{" "}
                  <span className="text-white font-medium">{selectedCourse.title}</span>
                  <p className="text-[11px] text-slate-400">{selectedCourse.provider}</p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedCourse(null);
                    setSkill("");
                  }}
                  className="text-xs text-red-400 hover:underline font-bold"
                >
                  Clear
                </button>
              </div>
            )}

            <form onSubmit={handleCreateRoadmap} className="mt-6 space-y-5">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-300">
                  Target Skill / Course Topic
                </label>
                <input
                  type="text"
                  value={skill}
                  onChange={(e) => setSkill(e.target.value)}
                  placeholder="e.g. Python for Data Science, Modern Full-Stack Web, Cyber Defense"
                  required
                  className="mt-2 w-full rounded-xl border border-slate-700 bg-slate-900/90 px-4 py-3 text-sm text-white focus:border-indigo-500 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-300">
                    Proficiency Level
                  </label>
                  <select
                    value={level}
                    onChange={(e) => setLevel(e.target.value)}
                    className="mt-2 w-full rounded-xl border border-slate-700 bg-slate-900 px-4 py-3 text-sm text-white focus:border-indigo-500 focus:outline-none"
                  >
                    <option value="Beginner">Beginner (Foundations)</option>
                    <option value="Intermediate">Intermediate (Core Concepts)</option>
                    <option value="Advanced">Advanced (Mastery &amp; Capstone)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-300">
                    Duration (Days)
                  </label>
                  <select
                    value={duration}
                    onChange={(e) => setDuration(e.target.value)}
                    className="mt-2 w-full rounded-xl border border-slate-700 bg-slate-900 px-4 py-3 text-sm text-white focus:border-indigo-500 focus:outline-none"
                  >
                    <option value="7">7 Days Sprint</option>
                    <option value="15">15 Days Quest Path</option>
                    <option value="30">30 Days Intensive</option>
                    <option value="60">60 Days Complete Track</option>
                    <option value="90">90 Days Full Mastery</option>
                  </select>
                </div>
              </div>

              <button
                type="submit"
                disabled={generating}
                className="rounded-xl bg-gradient-to-r from-indigo-500 to-purple-600 px-7 py-3.5 text-sm font-bold text-white shadow-lg shadow-indigo-500/25 transition hover:brightness-110 disabled:opacity-50"
              >
                {generating ? "Generating roadmap..." : "Generate Roadmap"}
              </button>
            </form>
          </div>
        </section>
      </div>
    </main>
  );
}