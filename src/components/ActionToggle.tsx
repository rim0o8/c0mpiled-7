"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function ActionToggle({
  actionId,
  initialDone,
}: {
  actionId: string;
  initialDone: boolean;
}) {
  const [done, setDone] = useState(initialDone);
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  async function toggle(e: React.MouseEvent) {
    e.preventDefault();
    e.stopPropagation();
    setLoading(true);
    const newDone = !done;
    setDone(newDone);
    await fetch("/api/actions", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ actionId, done: newDone }),
    });
    setLoading(false);
    router.refresh();
  }

  return (
    <button
      onClick={toggle}
      disabled={loading}
      className={`shrink-0 w-[18px] h-[18px] rounded border flex items-center justify-center transition-colors mt-px ${
        done
          ? "bg-success border-success text-white"
          : "border-zinc-600 hover:border-zinc-400 active:border-accent"
      } ${loading ? "opacity-40" : ""}`}
      title={done ? "Mark as incomplete" : "Mark as complete"}
    >
      {done && (
        <svg width="10" height="10" viewBox="0 0 12 12" fill="none">
          <path d="M2 6L5 9L10 3" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      )}
    </button>
  );
}
