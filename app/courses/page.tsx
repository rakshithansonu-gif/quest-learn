"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";

type Course = {
  id: string;
  title: string;
  url: string;
  description: string;
  provider: string;
  type: string;
  certificateInfo: string;
  certificateStatus?: string;
  level?: string;
  skills?: string[];
};

const FEATURED_COURSES: Course[] = [
  {
    id: "cs-50",
    title: "CS50: Introduction to Computer Science",
    provider: "Harvard University / edX",
    url: "https://cs50.harvard.edu/x",
    description: "An introduction to the intellectual enterprises of computer science and the art of programming.",
    type: "Full Course",
    certificateInfo: "Verified Certificate Available",
    certificateStatus: "FREE_CERTIFICATE",
    level: "Beginner",
    skills: ["C", "Python", "SQL", "Algorithms", "Data Structures"],
  },
  {
    id: "fcc-web",
    title: "Responsive Web Design Certification",
    provider: "freeCodeCamp",
    url: "https://www.freecodecamp.org/learn/2022/responsive-web-design/",
    description: "Learn HTML, CSS, Flexbox, CSS Grid, and responsive design by building real projects.",
    type: "Interactive Certification",
    certificateInfo: "100% Free Verified Certificate",
    certificateStatus: "FREE_CERTIFICATE",
    level: "Beginner",
    skills: ["HTML5", "CSS3", "Flexbox", "CSS Grid", "Responsive Design"],
  },
  {
    id: "google-data",
    title: "Google Data Analytics Professional Certificate",
    provider: "Google / Coursera",
    url: "https://www.coursera.org/professional-certificates/google-data-analytics",
    description: "Gain an immersive understanding of the practices and processes used by a junior or associate data analyst.",
    type: "Professional Certificate",
    certificateInfo: "Official Google Career Certificate",
    certificateStatus: "PAID_CERTIFICATE",
    level: "Beginner",
    skills: ["Data Cleaning", "Spreadsheets", "SQL", "Tableau", "R Programming"],
  },
  {
    id: "fullstack-open",
    title: "Full Stack Open: Deep Dive Into Modern Web Development",
    provider: "University of Helsinki",
    url: "https://fullstackopen.com/en/",
    description: "Learn React, Redux, Node.js, MongoDB, GraphQL, and TypeScript in one comprehensive university course.",
    type: "University Course",
    certificateInfo: "Free ECTS Credits & Verified Certificate",
    certificateStatus: "FREE_CERTIFICATE",
    level: "Intermediate",
    skills: ["React", "Node.js", "Express", "TypeScript", "GraphQL", "CI/CD"],
  },
  {
    id: "deeplearning-ai",
    title: "Deep Learning Specialization",
    provider: "DeepLearning.AI / Andrew Ng",
    url: "https://www.coursera.org/specializations/deep-learning",
    description: "Master the fundamentals of deep learning, neural networks, computer vision, and NLP.",
    type: "Specialization",
    certificateInfo: "Specialization Certificate",
    certificateStatus: "PAID_CERTIFICATE",
    level: "Advanced",
    skills: ["Neural Networks", "TensorFlow", "CNN", "RNN", "Transformers"],
  },
  {
    id: "meta-frontend",
    title: "Meta Front-End Developer Professional Certificate",
    provider: "Meta / Coursera",
    url: "https://www.coursera.org/professional-certificates/meta-front-end-developer",
    description: "Learn modern frontend development from Meta engineers and prepare for an entry-level developer role.",
    type: "Professional Certificate",
    certificateInfo: "Meta Professional Certificate",
    certificateStatus: "PAID_CERTIFICATE",
    level: "Beginner",
    skills: ["JavaScript", "React", "UX/UI", "Version Control", "Jest"],
  },
];

const MULTI_SOURCE_RESOURCES = [
  {
    source: "MDN Web Docs",
    title: "MDN Curriculum & Web Standards",
    url: "https://developer.mozilla.org/en-US/curriculum/",
    category: "Official Documentation",
    desc: "Essential structured guides covering HTML, CSS, JavaScript, and accessibility directly from Mozilla.",
    tag: "Free Resource",
  },
  {
    source: "web.dev by Google",
    title: "Learn Modern Web Best Practices",
    url: "https://web.dev/learn",
    category: "Engineering Guides",
    desc: "In-depth courses on CSS, HTML forms, PWA, accessibility, and Core Web Vitals optimization.",
    tag: "Free Resource",
  },
  {
    source: "Real Python",
    title: "Real Python Tutorials & Pathways",
    url: "https://realpython.com/learning-paths/",
    category: "Articles & Tutorials",
    desc: "Curated learning paths covering foundational Python, backend architecture, testing, and concurrency.",
    tag: "Free & Premium",
  },
  {
    source: "Kaggle Learn",
    title: "Hands-on Micro-Courses in Data & AI",
    url: "https://www.kaggle.com/learn",
    category: "Interactive Practice",
    desc: "Quick, practical skill tracks covering Pandas, Machine Learning, Feature Engineering, and Deep Learning.",
    tag: "100% Free",
  },
  {
    source: "PortSwigger Web Security",
    title: "Web Security Academy",
    url: "https://portswigger.net/web-security",
    category: "Cybersecurity Labs",
    desc: "Free interactive training on web security vulnerabilities, SQL injection, XSS, and authentication bypasses.",
    tag: "100% Free Labs",
  },
  {
    source: "Roadmap.sh",
    title: "Community Developer Roadmaps",
    url: "https://roadmap.sh",
    category: "Visual Roadmaps",
    desc: "Step-by-step guides and learning paths for Frontend, Backend, DevOps, AI, and Cybersecurity.",
    tag: "Open Source",
  },
];

export default function CoursesPage() {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [courses, setCourses] = useState<Course[]>(FEATURED_COURSES);
  const [selectedCourse, setSelectedCourse] = useState<Course | null>(null);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [certFilter, setCertFilter] = useState<"ALL" | "CERT_ONLY">("ALL");

  const popularTopics = [
    "Python",
    "Web Development",
    "Machine Learning",
    "Cybersecurity",
    "Data Science",
    "React",
    "Cloud Computing",
  ];

  async function searchCourses(searchTerm = query) {
    if (!searchTerm.trim()) {
      setCourses(FEATURED_COURSES);
      return;
    }

    setLoading(true);
    setMessage("");
    setSelectedCourse(null);

    try {
      const response = await fetch("/api/courses/search", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query: searchTerm.trim() }),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.message || "Unable to search courses.");
      }

      if (data.courses && data.courses.length > 0) {
        setCourses(data.courses);
      } else {
        setMessage("No online courses found matching your query. Showing featured catalog.");
        setCourses(FEATURED_COURSES);
      }
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Something went wrong.");
      setCourses(FEATURED_COURSES);
    } finally {
      setLoading(false);
    }
  }

  async function handleEnroll(course: Course) {
    setSelectedCourse(course);
    setLoading(true);
    setMessage("");

    try {
      const response = await fetch("/api/my-courses", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: course.title,
          provider: course.provider,
          url: course.url,
          description: course.description,
          type: course.type,
          certificateInfo: course.certificateInfo,
        }),
      });

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.message || "Failed to save course.");
      }

      // Store in session and offer to generate roadmap
      sessionStorage.setItem("selectedCourse", JSON.stringify(course));
      setMessage(`Added "${course.title}" to My Courses.`);
      setTimeout(() => {
        router.push("/roadmap");
      }, 1000);
    } catch (err) {
      setMessage(err instanceof Error ? err.message : "Unable to save course.");
    } finally {
      setLoading(false);
    }
  }

  // Certificate priority sorting
  const sortedCourses = [...courses].sort((a, b) => {
    const aHasCert = a.certificateInfo && a.certificateInfo.trim().length > 0;
    const bHasCert = b.certificateInfo && b.certificateInfo.trim().length > 0;
    if (aHasCert && !bHasCert) return -1;
    if (!aHasCert && bHasCert) return 1;
    return 0;
  });

  const displayedCourses = certFilter === "CERT_ONLY"
    ? sortedCourses.filter((c) => c.certificateInfo && c.certificateInfo.trim().length > 0)
    : sortedCourses;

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
              Course Discovery
            </h1>
            <p className="mt-1 text-sm text-slate-400">
              Browse top courses, prioritize certifications, and aggregate multi-source articles &amp; docs
            </p>
          </div>

          <div className="flex items-center gap-3">
            <Link
              href="/my-courses"
              className="rounded-xl border border-slate-700 bg-slate-800/80 px-4 py-2.5 text-xs font-bold text-white transition hover:bg-slate-700"
            >
              My Enrolled Courses →
            </Link>
          </div>
        </div>

        {/* SEARCH & FILTERS SECTION */}
        <div className="rounded-3xl border border-indigo-500/20 bg-[#0D1428] p-6 shadow-2xl sm:p-8">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              searchCourses();
            }}
            className="flex flex-col gap-3 sm:flex-row"
          >
            <div className="relative flex-1">
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search courses or skills (e.g. Python, Full-Stack, Machine Learning, AWS)..."
                className="w-full rounded-2xl border border-slate-700 bg-slate-900/90 py-3.5 pl-11 pr-4 text-sm text-white placeholder-slate-500 transition focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="rounded-2xl bg-gradient-to-r from-indigo-500 to-purple-600 px-7 py-3.5 text-sm font-bold text-white shadow-lg shadow-indigo-500/25 transition hover:brightness-110 disabled:opacity-50"
            >
              {loading ? "Searching..." : "Search Courses"}
            </button>
          </form>

          {/* Quick topic buttons */}
          <div className="mt-4 flex flex-wrap items-center gap-2">
            <span className="text-xs font-semibold text-slate-400">Popular:</span>
            {popularTopics.map((topic) => (
              <button
                key={topic}
                type="button"
                onClick={() => {
                  setQuery(topic);
                  searchCourses(topic);
                }}
                className="rounded-lg border border-slate-700 bg-slate-900/60 px-3 py-1 text-xs text-slate-300 transition hover:border-indigo-400 hover:text-white"
              >
                {topic}
              </button>
            ))}
          </div>

          {/* Filter options */}
          <div className="mt-6 flex flex-wrap items-center justify-between border-t border-slate-800 pt-4 text-xs font-bold">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setCertFilter("ALL")}
                className={`rounded-lg px-3.5 py-1.5 transition ${
                  certFilter === "ALL"
                    ? "bg-indigo-600 text-white"
                    : "bg-slate-900 text-slate-400 hover:text-white"
                }`}
              >
                All Courses ({courses.length})
              </button>
              <button
                type="button"
                onClick={() => setCertFilter("CERT_ONLY")}
                className={`rounded-lg px-3.5 py-1.5 transition flex items-center gap-1.5 ${
                  certFilter === "CERT_ONLY"
                    ? "bg-amber-500 text-slate-950 font-black"
                    : "bg-slate-900 text-amber-400 hover:bg-slate-800"
                }`}
              >
                With Certificates Only
              </button>
            </div>

            <span className="text-slate-400 text-[11px]">
              ⭐ Courses with certificates are prioritized first automatically
            </span>
          </div>
        </div>

        {/* Message Banner */}
        {message && (
          <div
            className={`rounded-2xl p-4 text-sm font-semibold ${
              message.includes("Successfully")
                ? "border border-emerald-500/30 bg-emerald-500/10 text-emerald-400"
                : "border border-indigo-500/30 bg-indigo-500/10 text-indigo-300"
            }`}
          >
            {message}
          </div>
        )}

        {/* COURSE CARDS GRID */}
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-black text-white">
              Course Catalog ({displayedCourses.length} Courses)
            </h2>
            <span className="text-xs text-slate-400">
              Ranked with certificate priority
            </span>
          </div>

          <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {displayedCourses.map((c) => {
              const hasCert = c.certificateInfo && c.certificateInfo.trim().length > 0;
              return (
                <div
                  key={c.id || c.url}
                  className={`flex flex-col justify-between rounded-3xl border p-6 shadow-xl transition hover:-translate-y-1 ${
                    hasCert
                      ? "border-amber-500/30 bg-[#0E152E] hover:border-amber-400/60"
                      : "border-slate-800 bg-[#0D1428] hover:border-slate-700"
                  }`}
                >
                  <div>
                    {/* Tags */}
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs font-bold text-slate-400">{c.provider}</span>
                      {hasCert ? (
                        <span className="rounded-full border border-amber-400/40 bg-amber-400/10 px-2.5 py-0.5 text-[10px] font-black uppercase text-amber-300">
                          Verified Certificate
                        </span>
                      ) : (
                        <span className="rounded-full bg-slate-800 px-2.5 py-0.5 text-[10px] font-semibold text-slate-400">
                          Open Course
                        </span>
                      )}
                    </div>

                    <h3 className="mt-4 text-lg font-bold text-white leading-snug">
                      {c.title}
                    </h3>

                    <p className="mt-2 text-xs text-slate-400 line-clamp-3 leading-relaxed">
                      {c.description}
                    </p>

                    {/* Certificate Details */}
                    {hasCert && (
                      <div className="mt-3 rounded-xl border border-amber-500/20 bg-amber-500/5 p-2.5 text-[11px] font-medium text-amber-300">
                        {c.certificateInfo}
                      </div>
                    )}

                    {/* Skill Tags */}
                    {c.skills && c.skills.length > 0 && (
                      <div className="mt-4 flex flex-wrap gap-1.5">
                        {c.skills.map((s) => (
                          <span
                            key={s}
                            className="rounded-md border border-slate-700/60 bg-slate-800/60 px-2 py-0.5 text-[10px] text-indigo-300 font-medium"
                          >
                            {s}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Actions */}
                  <div className="mt-6 flex items-center justify-between border-t border-slate-800 pt-4">
                    <a
                      href={c.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-xs font-bold text-slate-400 hover:text-white"
                    >
                      Visit Course ↗
                    </a>

                    <button
                      type="button"
                      onClick={() => handleEnroll(c)}
                      className="rounded-xl bg-gradient-to-r from-indigo-500 to-purple-600 px-4 py-2 text-xs font-bold text-white shadow-md shadow-indigo-500/20 hover:brightness-110 active:scale-95"
                    >
                      + Save &amp; Quest Roadmap
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* MULTI-SOURCE EXTERNAL RESOURCES */}
        <section className="space-y-6 rounded-3xl border border-indigo-500/20 bg-[#0D1428] p-6 shadow-2xl sm:p-8">
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-xl font-black text-white">
                Multi-Source Learning Library
              </h2>
            </div>
            <p className="mt-1 text-xs text-slate-400">
              Aggregated knowledge from leading developer documentation, community articles, and interactive labs — not restricted to a single provider
            </p>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {MULTI_SOURCE_RESOURCES.map((r) => (
              <a
                key={r.title}
                href={r.url}
                target="_blank"
                rel="noopener noreferrer"
                className="group flex flex-col justify-between rounded-2xl border border-slate-800 bg-slate-900/60 p-5 transition hover:-translate-y-1 hover:border-indigo-500/50"
              >
                <div>
                  <div className="flex items-center justify-between text-[11px] font-bold">
                    <span className="text-indigo-400">{r.source}</span>
                    <span className="rounded-full bg-slate-800 px-2 py-0.5 text-slate-400">
                      {r.tag}
                    </span>
                  </div>
                  <h4 className="mt-2 text-sm font-bold text-white group-hover:text-indigo-300 transition">
                    {r.title}
                  </h4>
                  <p className="mt-1.5 text-xs text-slate-400 leading-relaxed">
                    {r.desc}
                  </p>
                </div>
                <div className="mt-4 flex items-center justify-between text-[11px] font-bold text-indigo-400 pt-3 border-t border-slate-800/80">
                  <span>{r.category}</span>
                  <span className="transition group-hover:translate-x-1">Read Articles ↗</span>
                </div>
              </a>
            ))}
          </div>
        </section>
      </div>
    </main>
  );
}