"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

type Course = {
  id: string;
  title: string;
  provider: string;
};

export default function LearningLogPage() {
  const [courses, setCourses] = useState<Course[]>([]);
  const [courseId, setCourseId] = useState("");
  const [date, setDate] = useState(new Date().toLocaleDateString("en-CA"));
  const [studied, setStudied] = useState(true);
  const [hours, setHours] = useState("1");
  const [topic, setTopic] = useState("");
  const [notes, setNotes] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    async function fetchCourses() {
      try {
        const response = await fetch("/api/my-courses");
        const data = await response.json();

        if (response.ok && data.courses) {
          setCourses(data.courses);
          if (data.courses.length > 0) {
            setCourseId(data.courses[0].id);
          }
        }
      } catch {
        setMessage("Unable to load courses.");
      }
    }

    fetchCourses();
  }, []);

  async function saveSession(e: React.FormEvent) {
    e.preventDefault();
    if (!courseId) {
      setMessage("Please select a course to log your session.");
      return;
    }

    setLoading(true);
    setMessage("");

    try {
      const response = await fetch("/api/learning-sessions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          courseId,
          date,
          studied,
          hours: studied ? Number(hours) : 0,
          topic,
          notes,
        }),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.message || "Unable to save session.");
      }

      setMessage("Learning session logged.");
      setTopic("");
      setNotes("");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Something went wrong.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="min-h-screen bg-[#0A0F1E] px-4 py-10 text-slate-100 sm:px-8 lg:px-12">
      <div className="mx-auto max-w-2xl space-y-8">
        {/* Navigation & Header */}
        <div>
          <Link
            href="/dashboard"
            className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-indigo-400 hover:text-indigo-300"
          >
            ← Back to Dashboard
          </Link>
          <h1 className="mt-2 text-3xl font-black text-white sm:text-4xl">
            Log Learning Session
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            Keep track of your study hours, topics covered, and power your contribution heatmap
          </p>
        </div>

        {/* Message Banner */}
        {message && (
          <div
            className={`rounded-2xl p-4 text-sm font-semibold ${
              message.includes("successfully")
                ? "border border-emerald-500/30 bg-emerald-500/10 text-emerald-400"
                : "border border-red-500/30 bg-red-500/10 text-red-400"
            }`}
          >
            {message}
          </div>
        )}

        {/* Form Card */}
        <section className="rounded-3xl border border-indigo-500/20 bg-[#0D1428] p-6 shadow-2xl sm:p-8">
          {courses.length === 0 ? (
            <div className="py-6 text-center">
              <p className="mt-3 text-sm text-slate-300">
                You haven&apos;t added any courses yet to log sessions for.
              </p>
              <Link
                href="/courses"
                className="mt-4 inline-block rounded-xl bg-indigo-600 px-5 py-2.5 text-xs font-bold text-white hover:bg-indigo-500"
              >
                Discover Courses First →
              </Link>
            </div>
          ) : (
            <form onSubmit={saveSession} className="space-y-5">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-300">
                  Select Course
                </label>
                <select
                  value={courseId}
                  onChange={(e) => setCourseId(e.target.value)}
                  className="mt-2 w-full rounded-xl border border-slate-700 bg-slate-900 px-4 py-3 text-sm text-white focus:border-indigo-500 focus:outline-none"
                >
                  {courses.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.title} ({c.provider})
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-300">
                    Date
                  </label>
                  <input
                    type="date"
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                    required
                    className="mt-2 w-full rounded-xl border border-slate-700 bg-slate-900 px-4 py-3 text-sm text-white focus:border-indigo-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-300">
                    Hours Studied
                  </label>
                  <input
                    type="number"
                    step="0.5"
                    min="0.5"
                    max="24"
                    value={hours}
                    onChange={(e) => setHours(e.target.value)}
                    required
                    className="mt-2 w-full rounded-xl border border-slate-700 bg-slate-900 px-4 py-3 text-sm text-white focus:border-indigo-500 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-300">
                  Topic / Lesson Title
                </label>
                <input
                  type="text"
                  value={topic}
                  onChange={(e) => setTopic(e.target.value)}
                  placeholder="e.g. Asynchronous JavaScript & Promises"
                  className="mt-2 w-full rounded-xl border border-slate-700 bg-slate-900/80 px-4 py-3 text-sm text-white focus:border-indigo-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-300">
                  Study Notes (Optional)
                </label>
                <textarea
                  rows={3}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Key concepts, breakthroughs, or things to review..."
                  className="mt-2 w-full rounded-xl border border-slate-700 bg-slate-900/80 px-4 py-3 text-sm text-white focus:border-indigo-500 focus:outline-none"
                />
              </div>

              <div className="flex items-center justify-between pt-2">
                <button
                  type="submit"
                  disabled={loading}
                  className="rounded-xl bg-gradient-to-r from-indigo-500 to-purple-600 px-7 py-3.5 text-sm font-bold text-white shadow-lg shadow-indigo-500/25 transition hover:brightness-110 disabled:opacity-50"
                >
                  {loading ? "Saving Session..." : "Save Session & Update Heatmap"}
                </button>

                <Link
                  href="/progress"
                  className="text-xs font-bold text-indigo-400 hover:underline"
                >
                  View Heatmap →
                </Link>
              </div>
            </form>
          )}
        </section>
      </div>
    </main>
  );
}