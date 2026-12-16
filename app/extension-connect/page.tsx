"use client";

import { useState } from "react";

export default function ExtensionConnectPage() {
  const [message, setMessage] = useState("");
  const [extensionToken, setExtensionToken] = useState("");
  const [loading, setLoading] = useState(false);

  async function connectExtension() {
    setLoading(true);
    setMessage("");
    setExtensionToken("");

    try {
      const response = await fetch("/api/extension/connect", {
        method: "POST",
        credentials: "include",
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Connection failed.");
      }

      setExtensionToken(data.extensionToken);
      setMessage("Extension connection created successfully!");
    } catch (error) {
      setMessage(
        error instanceof Error
          ? error.message
          : "Something went wrong."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-50 p-6">
      <div className="extension-connect-card w-full max-w-lg rounded-2xl bg-white p-8 shadow-lg">
        <h1 className="text-3xl font-bold text-slate-900">
          Connect Quest Learn
        </h1>

        <p className="mt-3 text-slate-600">
          Connect your Chrome extension to your Quest Learn
          account to track your learning activity.
        </p>

        <button
          onClick={connectExtension}
          disabled={loading}
          className="mt-7 w-full rounded-xl bg-indigo-600 px-5 py-3 font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
        >
          {loading ? "Connecting..." : "Connect Extension"}
        </button>

        {message && (
          <p className="mt-5 text-sm text-slate-700">
            {message}
          </p>
        )}

        {extensionToken && (
          <div className="mt-5">
            <label className="mb-2 block font-medium">
              Your extension access token
            </label>

            <textarea
              readOnly
              value={extensionToken}
              className="w-full rounded-lg border bg-slate-50 p-3 text-sm"
              rows={4}
            />

            <p className="mt-2 text-sm text-amber-700">
              Keep this token private. Anyone with it could
              connect activity to your account.
            </p>
          </div>
        )}
      </div>
    </main>
  );
}