"use client";

import { useEffect, useState } from "react";

export type ToastEvent = {
  id: string;
  type: "xp" | "badge";
  amount?: number;
  title?: string;
  icon?: string;
};

export default function XPPopup({
  event,
  onDismiss,
}: {
  event: ToastEvent | null;
  onDismiss: () => void;
}) {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (event) {
      setVisible(true);
      const timer = setTimeout(() => {
        setVisible(false);
        setTimeout(onDismiss, 300);
      }, 2500);
      return () => clearTimeout(timer);
    }
  }, [event, onDismiss]);

  if (!event || !visible) return null;

  return (
    <div className="fixed bottom-8 right-8 z-50 animate-bounce duration-300">
      {event.type === "xp" ? (
        <div className="flex items-center gap-3 rounded-2xl border border-amber-400/40 bg-gradient-to-r from-amber-500 to-amber-600 px-5 py-3.5 text-white shadow-xl shadow-amber-500/20">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-amber-100">
              XP Earned
            </p>
            <p className="text-lg font-black leading-tight">
              +{event.amount || 20} XP
            </p>
          </div>
        </div>
      ) : (
        <div className="flex items-center gap-3.5 rounded-2xl border border-purple-400/40 bg-gradient-to-r from-purple-600 via-indigo-600 to-violet-700 px-5 py-4 text-white shadow-xl shadow-purple-500/30">
          <span className="text-3xl">{event.icon || "🏆"}</span>
          <div>
            <p className="text-xs font-bold uppercase tracking-widest text-purple-200">
              Achievement Unlocked!
            </p>
            <p className="text-base font-extrabold leading-tight">
              {event.title}
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
