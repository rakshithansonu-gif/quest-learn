"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

type Course = {
  id: string;
  title: string;
  provider: string;
  url: string;
  description: string | null;
  courseType: string | null;
  certificateInfo?: string | null;
  status: string;
  enrolledAt: string;
};

export default function MyCoursesPage() {
  const [courses, setCourses] = useState<Course[]>([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");

  useEffect(() => {
    async function fetchCourses() {
      try {
        const response = await fetch("/api/my-courses");
        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.message || "Unable to load courses.");
        }

        setCourses(data.courses || []);
      } catch (error) {
        setMessage(error instanceof Error ? error.message : "Something went wrong.");
      } finally {
        setLoading(false);
      }
    }

    fetchCourses();
  }, []);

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
              My Saved Courses
            </h1>
            <p className="mt-1 text-sm text-slate-400">
              Manage your selected courses and access official learning portals
            </p>
          </div>

          <Link
            href="/courses"
            className="rounded-xl bg-gradient-to-r from-indigo-500 to-purple-600 px-5 py-2.5 text-xs font-bold text-white shadow-lg shadow-indigo-500/20 hover:brightness-110"
          >
            + Discover More Courses
          </Link>
        </div>

        {/* Courses Section */}
        <section>
          {loading && (
            <div className="text-center py-12">
              <p className="mt-4 text-xs text-slate-400">Loading your courses...</p>
            </div>
          )}

          {!loading && message && (
            <div className="rounded-2xl border border-red-500/30 bg-red-500/10 p-4 text-xs text-red-400">
              {message}
            </div>
          )}

          {!loading && !message && courses.length === 0 && (
            <div className="rounded-3xl border border-dashed border-slate-800 bg-[#0D1428]/60 p-12 text-center">
              <h2 className="mt-4 text-xl font-bold text-white">
                No courses enrolled yet
              </h2>
              <p className="mt-2 text-xs text-slate-400">
                Explore our catalog with certificate-priority search and start your first quest.
              </p>
              <Link
                href="/courses"
                className="mt-6 inline-block rounded-xl bg-indigo-600 px-6 py-3 text-xs font-bold text-white hover:bg-indigo-500"
              >
                Browse Course Catalog →
              </Link>
            </div>
          )}

          {!loading && courses.length > 0 && (
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {courses.map((c) => (
                <div
                  key={c.id}
                  className="flex flex-col justify-between rounded-3xl border border-slate-800 bg-[#0D1428] p-6 shadow-xl transition hover:-translate-y-1 hover:border-indigo-500/50"
                >
                  <div>
                    <div className="flex items-center justify-between">
                      <span className="rounded-full bg-slate-800 px-2.5 py-0.5 text-[10px] font-bold text-indigo-400">
                        {c.provider}
                      </span>
                      {c.certificateInfo && (
                        <span className="rounded-full bg-amber-500/10 px-2.5 py-0.5 text-[10px] font-black uppercase text-amber-400">
                          Certificate
                        </span>
                      )}
                    </div>

                    <h3 className="mt-4 text-lg font-bold text-white leading-snug">
                      {c.title}
                    </h3>

                    {c.description && (
                      <p className="mt-2 text-xs text-slate-400 line-clamp-3">
                        {c.description}
                      </p>
                    )}
                  </div>

                  <div className="mt-6 flex items-center justify-between border-t border-slate-800 pt-4">
                    <a
                      href={c.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-xs font-bold text-indigo-400 hover:underline"
                    >
                      Open Course ↗
                    </a>

                    <Link
                      href="/roadmap"
                      onClick={() => {
                        sessionStorage.setItem("selectedCourse", JSON.stringify(c));
                      }}
                      className="rounded-xl bg-indigo-600/20 px-3.5 py-2 text-xs font-bold text-indigo-300 hover:bg-indigo-600/30"
                    >
                      Build Roadmap →
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </main>
  );
}