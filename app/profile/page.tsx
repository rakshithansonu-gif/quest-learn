"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

const AVATARS = ["AM", "JL", "RK", "SM", "TC", "LW", "DM", "PK"];

export default function ProfilePage() {
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [bio, setBio] = useState("");
  const [targetSkill, setTargetSkill] = useState("");
  const [avatarUrl, setAvatarUrl] = useState("AM");
  const [xp, setXp] = useState(0);
  const [levelInfo, setLevelInfo] = useState<any>(null);
  const [streakDays, setStreakDays] = useState(0);
  const [totalHours, setTotalHours] = useState(0);
  const [badges, setBadges] = useState<any[]>([]);

  // Password update
  const [oldPassword, setOldPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [passwordMessage, setPasswordMessage] = useState("");

  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const [loadingProfile, setLoadingProfile] = useState(true);

  useEffect(() => {
    async function loadProfile() {
      try {
        const response = await fetch("/api/profile");
        if (!response.ok) return;

        const data = await response.json();
        setFullName(data.fullName || "");
        setEmail(data.email || "");
        setBio(data.bio || "");
        setTargetSkill(data.targetSkill || "");
        setAvatarUrl(data.avatarUrl || "AM");
        setXp(data.xp || 0);
        setLevelInfo(data.levelInfo || null);
        setStreakDays(data.streakDays || 0);
        setTotalHours(data.totalHours || 0);
        setBadges(data.badges || []);
      } catch (err) {
        console.error("Unable to load profile:", err);
      } finally {
        setLoadingProfile(false);
      }
    }

    loadProfile();
  }, []);

  async function handleSaveProfile(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setMessage("");

    try {
      const response = await fetch("/api/profile", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ fullName, bio, targetSkill, avatarUrl }),
      });

      const data = await response.json();
      setMessage(data.message || (response.ok ? "Profile saved successfully!" : "Failed to save profile."));
    } catch {
      setMessage("Unable to save profile. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  async function handleChangePassword(e: React.FormEvent) {
    e.preventDefault();
    if (!oldPassword || !newPassword) return;
    setPasswordMessage("");

    try {
      const response = await fetch("/api/profile", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ oldPassword, newPassword }),
      });

      const data = await response.json();
      setPasswordMessage(data.message || (response.ok ? "Password updated successfully!" : "Failed to update password."));
      if (response.ok) {
        setOldPassword("");
        setNewPassword("");
      }
    } catch {
      setPasswordMessage("Unable to update password.");
    }
  }

  if (loadingProfile) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#0A0F1E] text-white">
        <div className="text-center">
          <p className="mt-4 text-sm text-slate-400">Loading your profile...</p>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[#0A0F1E] px-4 py-10 text-slate-100 sm:px-8 lg:px-12">
      <div className="mx-auto max-w-6xl space-y-8">
        {/* Header / Nav */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <Link
              href="/dashboard"
              className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-indigo-400 hover:text-indigo-300"
            >
              ← Back to Dashboard
            </Link>
            <h1 className="mt-2 text-3xl font-black text-white sm:text-4xl">
              User Profile &amp; Stats
            </h1>
          </div>

          <Link
            href="/progress"
            className="rounded-xl border border-indigo-500/30 bg-indigo-500/10 px-5 py-2.5 text-xs font-bold text-indigo-300 transition hover:bg-indigo-500/20"
          >
            View Activity
          </Link>
        </div>

        {/* Top Gamer Stats Banner */}
        <section className="relative overflow-hidden rounded-3xl border border-indigo-500/20 bg-[#0D1428] p-6 shadow-2xl sm:p-8">
          <div className="flex flex-col items-start justify-between gap-6 md:flex-row md:items-center">
            {/* Avatar & User Info */}
            <div className="flex items-center gap-5">
              <div className="flex h-20 w-20 items-center justify-center rounded-2xl border-2 border-indigo-400 bg-gradient-to-br from-indigo-900 to-purple-950 text-4xl shadow-xl shadow-indigo-500/20">
                {avatarUrl}
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="text-2xl font-black text-white">{fullName || "Learner"}</h2>
                  <span className="rounded-full border border-amber-400/30 bg-amber-400/10 px-2.5 py-0.5 text-xs font-bold text-amber-300">
                    Lv {levelInfo?.level || 1} {levelInfo?.name || "Apprentice"}
                  </span>
                </div>
                <p className="mt-1 text-xs text-slate-400">{email}</p>
                <p className="mt-1 text-xs font-medium text-indigo-300">
                  Target Skill: {targetSkill || "General Tech & Code"}
                </p>
              </div>
            </div>

            {/* Quick Stats Grid */}
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <div className="rounded-2xl border border-slate-800 bg-slate-900/80 p-3.5 text-center">
                <p className="text-xs font-semibold text-slate-400">Total XP</p>
                <p className="mt-1 font-display text-lg font-black tabular-nums text-zinc-900">{xp.toLocaleString()} XP</p>
              </div>
              <div className="rounded-2xl border border-slate-800 bg-slate-900/80 p-3.5 text-center">
                <p className="text-xs font-semibold text-slate-400">Streak</p>
                <p className="mt-1 font-display text-lg font-black tabular-nums text-zinc-900">{streakDays} days</p>
              </div>
              <div className="rounded-2xl border border-slate-800 bg-slate-900/80 p-3.5 text-center">
                <p className="text-xs font-semibold text-slate-400">Hours</p>
                <p className="mt-1 font-display text-lg font-black tabular-nums text-zinc-900">{totalHours}h</p>
              </div>
              <div className="rounded-2xl border border-slate-800 bg-slate-900/80 p-3.5 text-center">
                <p className="text-xs font-semibold text-slate-400">Badges</p>
                <p className="mt-1 font-display text-lg font-black text-purple-400">🏆 {badges.length}</p>
              </div>
            </div>
          </div>

          {/* Level Progress Bar */}
          <div className="mt-6 border-t border-slate-800 pt-5">
            <div className="flex items-center justify-between text-xs font-bold">
              <span className="text-slate-400">
                Level {levelInfo?.level || 1} Progress
              </span>
              <span className="text-indigo-400">
                {levelInfo?.xpToNext > 0
                  ? `${levelInfo.xpToNext} XP to Level ${(levelInfo?.level || 1) + 1}`
                  : "Maximum level reached"}
              </span>
            </div>
            <div className="mt-2 h-2.5 w-full overflow-hidden rounded-full bg-slate-800">
              <div
                className="h-full bg-gradient-to-r from-indigo-500 via-purple-500 to-amber-400 transition-all duration-500"
                style={{ width: `${levelInfo?.progressToNext || 0}%` }}
              />
            </div>
          </div>
        </section>

        {/* Edit Profile & Password Sections */}
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-3">
          {/* Main Edit Form */}
          <section className="rounded-3xl border border-slate-800 bg-[#0D1428] p-6 shadow-xl sm:p-8 lg:col-span-2">
            <h2 className="text-xl font-bold text-white">Edit Profile Details</h2>
            <p className="mt-1 text-xs text-slate-400">Update your avatar, name, and goals</p>

            {message && (
              <div className="mt-4 rounded-xl border border-indigo-500/30 bg-indigo-500/10 p-3 text-xs font-semibold text-indigo-300">
                {message}
              </div>
            )}

            <form onSubmit={handleSaveProfile} className="mt-6 space-y-6">
              {/* Avatar Picker */}
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-300">
                  Select Game Avatar
                </label>
                <div className="mt-3 flex flex-wrap gap-2.5">
                  {AVATARS.map((av) => (
                    <button
                      key={av}
                      type="button"
                      onClick={() => setAvatarUrl(av)}
                      className={`flex h-11 w-11 items-center justify-center rounded-xl text-2xl transition hover:scale-110 ${
                        avatarUrl === av
                          ? "border-2 border-indigo-400 bg-indigo-600/30 shadow-md shadow-indigo-500/30"
                          : "border border-slate-700 bg-slate-900/60"
                      }`}
                    >
                      {av}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-300">
                  Full Name
                </label>
                <input
                  type="text"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="mt-2 w-full rounded-xl border border-slate-700 bg-slate-900/80 px-4 py-3 text-sm text-white transition focus:border-indigo-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-300">
                  Target Skill / Learning Focus
                </label>
                <input
                  type="text"
                  value={targetSkill}
                  onChange={(e) => setTargetSkill(e.target.value)}
                  placeholder="e.g. Full-Stack Web Development, Machine Learning, Cybersecurity"
                  className="mt-2 w-full rounded-xl border border-slate-700 bg-slate-900/80 px-4 py-3 text-sm text-white transition focus:border-indigo-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-300">
                  Bio
                </label>
                <textarea
                  rows={3}
                  value={bio}
                  onChange={(e) => setBio(e.target.value)}
                  placeholder="Tell us about your learning goals and tech journey..."
                  className="mt-2 w-full rounded-xl border border-slate-700 bg-slate-900/80 px-4 py-3 text-sm text-white transition focus:border-indigo-500 focus:outline-none"
                />
              </div>

              <button
                type="submit"
                disabled={loading}
                className="rounded-xl bg-gradient-to-r from-indigo-500 to-purple-600 px-6 py-3 text-sm font-bold text-white shadow-lg shadow-indigo-500/20 hover:brightness-110 disabled:opacity-50"
              >
                {loading ? "Saving Changes..." : "Save Profile"}
              </button>
            </form>
          </section>

          {/* Side Column: Password Change & Badges */}
          <div className="space-y-6">
            {/* Change Password Card */}
            <section className="rounded-3xl border border-slate-800 bg-[#0D1428] p-6 shadow-xl">
              <h3 className="text-lg font-bold text-white">Change Password</h3>
              <p className="mt-1 text-xs text-slate-400">Keep your account secure</p>

              {passwordMessage && (
                <div className="mt-3 rounded-xl border border-slate-700 bg-slate-900 p-2.5 text-xs text-slate-300">
                  {passwordMessage}
                </div>
              )}

              <form onSubmit={handleChangePassword} className="mt-4 space-y-4">
                <div>
                  <label className="block text-xs text-slate-400">Current Password</label>
                  <input
                    type="password"
                    value={oldPassword}
                    onChange={(e) => setOldPassword(e.target.value)}
                    required
                    className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-400">New Password (8+ chars)</label>
                  <input
                    type="password"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    required
                    className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-white"
                  />
                </div>
                <button
                  type="submit"
                  className="w-full rounded-xl border border-slate-700 bg-slate-800 py-2.5 text-xs font-bold text-white hover:bg-slate-700"
                >
                  Update Password
                </button>
              </form>
            </section>

            {/* Badges Quick Shelf */}
            <section className="rounded-3xl border border-slate-800 bg-[#0D1428] p-6 shadow-xl">
              <div className="flex items-center justify-between">
                <h3 className="text-lg font-bold text-white">Earned Badges</h3>
                <Link href="/progress" className="text-xs font-bold text-indigo-400 hover:underline">
                  View All ({badges.length}) →
                </Link>
              </div>

              {badges.length === 0 ? (
                <p className="mt-4 text-xs text-slate-400">
                  No badges earned yet. Complete your first lesson to unlock the 🌱 First Step badge!
                </p>
              ) : (
                <div className="mt-4 grid grid-cols-2 gap-2.5">
                  {badges.slice(0, 6).map((b) => (
                    <div
                      key={b.id}
                      className="flex items-center gap-2.5 rounded-xl border border-slate-800 bg-slate-900/60 p-2.5"
                    >
                      <span className="text-2xl">{b.icon}</span>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-xs font-bold text-white">{b.name}</p>
                        <p className="text-[10px] text-slate-400">Earned</p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>
        </div>
      </div>
    </main>
  );
}