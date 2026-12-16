"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";

export default function SignUp() {
  const router = useRouter();
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage("");
    setLoading(true);
    try {
      const response = await fetch("/api/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ fullName, email, password }),
      });
      const data = await response.json();
      if (!response.ok) {
        setMessage(data.message || "Registration failed.");
      } else {
        router.push("/login");
      }
    } catch {
      setMessage("Unable to connect to the server. Try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-[#f7f7f5] px-6 py-12 text-zinc-900">
      <div className="w-full max-w-[400px]">
        <Link href="/" className="mb-10 flex items-center justify-center gap-2.5">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-zinc-900 text-sm font-semibold text-white">Q</span>
          <span className="text-sm font-semibold tracking-[-0.02em]">QuestLearn</span>
        </Link>
        <div className="auth-form-card rounded-xl border border-zinc-200 bg-white p-6 sm:p-8">
          <h1 className="text-2xl font-semibold tracking-[-0.03em]">Create account</h1>
          <p className="mt-2 text-sm text-zinc-500">Set up your learning workspace.</p>
          {message && <div className="mt-6 rounded-lg border border-red-200 bg-red-50 px-3 py-2.5 text-sm text-red-700">{message}</div>}
          <form onSubmit={handleSubmit} className="mt-6 space-y-5">
            <div>
              <label className="text-sm font-medium text-zinc-700" htmlFor="name">Full name</label>
              <input id="name" type="text" value={fullName} onChange={(event) => setFullName(event.target.value)} required placeholder="Alex Morgan"
                className="mt-2 h-10 w-full rounded-lg border border-zinc-300 bg-white px-3 text-sm outline-none transition placeholder:text-zinc-400 focus:border-zinc-500" />
            </div>
            <div>
              <label className="text-sm font-medium text-zinc-700" htmlFor="email">Email</label>
              <input id="email" type="email" value={email} onChange={(event) => setEmail(event.target.value)} required placeholder="name@example.com"
                className="mt-2 h-10 w-full rounded-lg border border-zinc-300 bg-white px-3 text-sm outline-none transition placeholder:text-zinc-400 focus:border-zinc-500" />
            </div>
            <div>
              <label className="text-sm font-medium text-zinc-700" htmlFor="password">Password</label>
              <input id="password" type="password" value={password} onChange={(event) => setPassword(event.target.value)} required minLength={8} placeholder="At least 8 characters"
                className="mt-2 h-10 w-full rounded-lg border border-zinc-300 bg-white px-3 text-sm outline-none transition placeholder:text-zinc-400 focus:border-zinc-500" />
            </div>
            <button type="submit" disabled={loading} className="h-10 w-full rounded-lg bg-indigo-600 text-sm font-medium text-white transition hover:bg-indigo-700 disabled:opacity-50">
              {loading ? "Creating account..." : "Create account"}
            </button>
          </form>
        </div>
        <p className="mt-6 text-center text-sm text-zinc-500">
          Already have an account?{" "}
          <Link href="/login" className="font-medium text-zinc-900 hover:underline">Sign in</Link>
        </p>
      </div>
    </main>
  );
}
