import Link from "next/link";

const courses = [
  {
    title: "CS50: Introduction to Computer Science",
    provider: "Harvard University",
    level: "Beginner",
    length: "12 weeks",
  },
  {
    title: "Google Data Analytics",
    provider: "Google",
    level: "Beginner",
    length: "6 months",
  },
  {
    title: "Responsive Web Design",
    provider: "freeCodeCamp",
    level: "Beginner",
    length: "300 hours",
  },
];

function ArrowIcon({ className = "h-4 w-4" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
      <path d="M5 12h14M13 6l6 6-6 6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export default function Home() {
  return (
    <main className="min-h-screen bg-[#f7f7f5] text-zinc-900">
      <header className="border-b border-zinc-200 bg-white">
        <nav className="mx-auto flex h-16 max-w-6xl items-center justify-between px-6">
          <Link href="/" className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-zinc-900 text-sm font-semibold text-white">Q</span>
            <span className="text-sm font-semibold tracking-[-0.02em]">QuestLearn</span>
          </Link>
          <div className="flex items-center gap-2">
            <Link href="/courses" className="hidden px-3 py-2 text-sm text-zinc-600 transition hover:text-zinc-950 sm:block">Catalog</Link>
            <Link href="/login" className="px-3 py-2 text-sm font-medium text-zinc-700 transition hover:text-zinc-950">Sign in</Link>
            <Link href="/sign-up" className="inline-flex h-9 items-center rounded-lg bg-indigo-600 px-4 text-sm font-medium text-white transition hover:bg-indigo-700">
              Get started
            </Link>
          </div>
        </nav>
      </header>

      <section className="mx-auto max-w-6xl px-6 py-20 lg:py-28">
        <div className="grid items-center gap-16 lg:grid-cols-[1fr_440px]">
          <div>
            <p className="mb-5 text-xs font-semibold uppercase tracking-[0.14em] text-indigo-600">Learning workspace</p>
            <h1 className="max-w-2xl text-5xl font-semibold leading-[1.05] tracking-[-0.045em] text-zinc-950 sm:text-6xl">
              A clear path from study to skill.
            </h1>
            <p className="mt-6 max-w-xl text-base leading-7 text-zinc-600">
              Build structured learning roadmaps, log focused study time, and keep every course and milestone in one place.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href="/sign-up" className="inline-flex h-11 items-center gap-2 rounded-lg bg-indigo-600 px-5 text-sm font-medium text-white transition hover:bg-indigo-700">
                Start learning <ArrowIcon />
              </Link>
              <Link href="/courses" className="inline-flex h-11 items-center rounded-lg border border-zinc-300 bg-white px-5 text-sm font-medium text-zinc-700 transition hover:border-zinc-400 hover:text-zinc-950">
                Browse courses
              </Link>
            </div>
          </div>

          <div className="rounded-xl border border-zinc-200 bg-white p-6">
            <div className="flex items-center justify-between border-b border-zinc-200 pb-4">
              <div>
                <p className="text-xs font-medium text-zinc-500">Active roadmap</p>
                <p className="mt-1 text-sm font-semibold text-zinc-900">Frontend development</p>
              </div>
              <span className="rounded-md border border-zinc-200 bg-zinc-50 px-2.5 py-1 text-xs font-medium tabular-nums text-zinc-600">68%</span>
            </div>
            <div className="mt-6 space-y-5">
              {[
                ["HTML and semantic structure", "Complete", "100"],
                ["CSS layout systems", "In progress", "72"],
                ["React fundamentals", "Next", "0"],
              ].map(([title, status, percent]) => (
                <div key={title}>
                  <div className="flex items-center justify-between gap-4 text-sm">
                    <span className="font-medium text-zinc-800">{title}</span>
                    <span className="text-xs text-zinc-500">{status}</span>
                  </div>
                  <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-zinc-100">
                    <div className="h-full rounded-full bg-indigo-600" style={{ width: `${percent}%` }} />
                  </div>
                </div>
              ))}
            </div>
            <div className="mt-6 grid grid-cols-3 gap-3 border-t border-zinc-200 pt-5">
              {[["12.5h", "Studied"], ["18", "Tasks"], ["7 days", "Streak"]].map(([value, label]) => (
                <div key={label}>
                  <p className="text-sm font-semibold tabular-nums text-zinc-900">{value}</p>
                  <p className="mt-1 text-xs text-zinc-500">{label}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section className="border-y border-zinc-200 bg-white">
        <div className="mx-auto grid max-w-6xl gap-px bg-zinc-200 px-6 md:grid-cols-3">
          {[
            ["01", "Plan the work", "Turn a skill or course into an ordered roadmap with measurable milestones."],
            ["02", "Track the time", "Record study sessions and monitor consistency without adding process."],
            ["03", "Finish with evidence", "Keep course certificates and completed work organized in one account."],
          ].map(([number, title, copy]) => (
            <div key={number} className="bg-white py-8 md:px-6 md:first:pl-0 md:last:pr-0">
              <p className="text-xs font-semibold tabular-nums text-indigo-600">{number}</p>
              <h2 className="mt-3 text-base font-semibold tracking-[-0.02em] text-zinc-950">{title}</h2>
              <p className="mt-2 max-w-sm text-sm leading-6 text-zinc-600">{copy}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-6 py-20">
        <div className="flex items-end justify-between gap-6">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-zinc-500">Catalog</p>
            <h2 className="mt-2 text-2xl font-semibold tracking-[-0.03em] text-zinc-950">Featured courses</h2>
          </div>
          <Link href="/courses" className="hidden items-center gap-1 text-sm font-medium text-zinc-600 transition hover:text-zinc-950 sm:flex">
            View all <ArrowIcon />
          </Link>
        </div>
        <div className="mt-8 grid gap-6 md:grid-cols-3">
          {courses.map((course) => (
            <article key={course.title} className="rounded-xl border border-zinc-200 bg-white p-6 transition hover:border-zinc-300">
              <p className="text-xs font-medium text-zinc-500">{course.provider}</p>
              <h3 className="mt-3 min-h-12 text-base font-semibold leading-6 tracking-[-0.02em] text-zinc-950">{course.title}</h3>
              <div className="mt-6 flex items-center justify-between border-t border-zinc-200 pt-4 text-xs text-zinc-500">
                <span>{course.level}</span>
                <span className="tabular-nums">{course.length}</span>
              </div>
            </article>
          ))}
        </div>
      </section>

      <footer className="border-t border-zinc-200 bg-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-6 text-xs text-zinc-500">
          <span>QuestLearn</span>
          <span className="tabular-nums">© 2026</span>
        </div>
      </footer>
    </main>
  );
}
