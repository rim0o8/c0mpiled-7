import {
  getTodayEpisodes,
  getTodayPeople,
  getPendingActions,
  getCompletedActions,
  getRecentEpisodes,
  getGraphStats,
} from "@/lib/graphiti";
import { seedDatabase } from "@/lib/seed";
import Link from "next/link";
import ActionToggle from "@/components/ActionToggle";
import { todayJST } from "@/lib/date";

export const dynamic = "force-dynamic";

const COLORS = ["bg-violet-600", "bg-blue-600", "bg-emerald-600", "bg-amber-600", "bg-rose-600", "bg-cyan-600"];
function colorFor(name: string) {
  let h = 0;
  for (let i = 0; i < name.length; i++) h = name.charCodeAt(i) + ((h << 5) - h);
  return COLORS[Math.abs(h) % COLORS.length];
}

export default async function Home() {
  await seedDatabase();

  const today = todayJST();

  const [todayEpisodes, todayPeople, pendingActions, completedActions, recentEpisodes, stats] =
    await Promise.all([
      getTodayEpisodes(today),
      getTodayPeople(today),
      getPendingActions(),
      getCompletedActions(),
      getRecentEpisodes(),
      getGraphStats(),
    ]);

  return (
    <div className="space-y-8">
      {/* Stats */}
      <section>
        <div className="mb-5">
          <h1 className="text-xl font-semibold tracking-tight">Today&apos;s Recap</h1>
          <p className="text-xs text-muted mt-1 font-mono">{today}</p>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          {[
            { label: "Today's Conversations", value: todayEpisodes.length, color: "text-accent-light" },
            { label: "People Met Today", value: todayPeople.length, color: "text-blue-400" },
            { label: "Total People", value: stats.personCount, color: "text-emerald-400" },
            { label: "Total Episodes", value: stats.episodeCount, color: "text-amber-400" },
          ].map((s) => (
            <div key={s.label} className="rounded-lg border border-border bg-card p-3">
              <div className={`text-xl font-bold ${s.color}`}>{s.value}</div>
              <div className="text-[11px] text-muted mt-0.5">{s.label}</div>
            </div>
          ))}
        </div>
      </section>

      {/* Today's People */}
      {todayPeople.length > 0 && (
        <section>
          <h2 className="text-sm font-medium text-muted mb-2">People Met Today</h2>
          <div className="flex gap-2 overflow-x-auto pb-2 no-scrollbar">
            {todayPeople.map((p) => (
              <Link
                key={p.person_id}
                href={`/people/${p.person_id}`}
                className="shrink-0 rounded-lg border border-border bg-card p-3 w-32 hover:bg-card-hover transition-colors"
              >
                <div className={`w-8 h-8 rounded-full ${colorFor(p.full_name)} flex items-center justify-center text-white text-xs font-medium mb-2`}>
                  {p.full_name[0]}
                </div>
                <div className="text-sm font-medium truncate">{p.full_name}</div>
                <div className="text-xs text-muted truncate mt-0.5">
                  {p.company || p.title || ""}
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* Today's Timeline */}
      {todayEpisodes.length > 0 && (
        <section>
          <h2 className="text-sm font-medium text-muted mb-2">Today&apos;s Timeline</h2>
          <div className="rounded-lg border border-border divide-y divide-border overflow-hidden">
            {todayEpisodes.map((ep) => (
              <Link
                key={ep.episode_id}
                href={`/episodes/${ep.episode_id}`}
                className="block bg-card px-3.5 py-3 hover:bg-card-hover transition-colors"
              >
                <div className="flex justify-between items-start mb-1">
                  <span className="text-xs font-mono text-accent-light">{ep.timestamp?.slice(11, 16)}</span>
                  {ep.location && (
                    <span className="text-xs text-muted truncate max-w-[45%]">{ep.location}</span>
                  )}
                </div>
                <div className="text-sm font-medium mb-0.5">{ep.person_names}</div>
                <p className="text-[13px] text-muted leading-relaxed line-clamp-2">{ep.summary}</p>
                {ep.action_text && ep.action_status === "pending" && (
                  <div className="mt-2 text-xs text-warning bg-warning/10 px-2 py-1 rounded-md inline-block">
                    {ep.action_text}
                  </div>
                )}
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* Pending Actions */}
      <section>
        <h2 className="text-sm font-medium text-muted mb-2">
          To Do{pendingActions.length > 0 && <span className="text-warning ml-1">{pendingActions.length}</span>}
        </h2>
        {pendingActions.length === 0 ? (
          <div className="rounded-lg border border-border bg-card p-6 text-center">
            <div className="text-success font-medium text-sm">All done!</div>
            <p className="text-xs text-muted mt-1">No pending actions</p>
          </div>
        ) : (
          <div className="rounded-lg border border-border divide-y divide-border overflow-hidden">
            {pendingActions.map((action) => (
              <div key={action.action_id} className="bg-card px-3.5 py-3 flex items-start gap-3">
                <ActionToggle actionId={action.action_id} initialDone={false} />
                <Link href={`/episodes/${action.episode_id}`} className="flex-1 min-w-0">
                  <p className="text-[13px] leading-relaxed">{action.text}</p>
                  <div className="flex gap-2 mt-1 text-xs text-muted">
                    <span className="truncate">{action.person_names}</span>
                    <span>·</span>
                    <span className="shrink-0 font-mono">{action.episode_timestamp?.slice(0, 10)}</span>
                  </div>
                </Link>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Completed Actions */}
      {completedActions.length > 0 && (
        <section>
          <h2 className="text-sm font-medium text-muted mb-2">Completed</h2>
          <div className="rounded-lg border border-border divide-y divide-border overflow-hidden opacity-50">
            {completedActions.map((action) => (
              <div key={action.action_id} className="bg-card px-3.5 py-3 flex items-start gap-3">
                <ActionToggle actionId={action.action_id} initialDone={true} />
                <div className="flex-1 min-w-0">
                  <p className="text-[13px] line-through text-muted">{action.text}</p>
                  <div className="text-xs text-muted mt-1 truncate">{action.person_names}</div>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Recent Episodes */}
      <section>
        <div className="flex items-center justify-between mb-2">
          <h2 className="text-sm font-medium text-muted">Recent Episodes</h2>
          <Link href="/people" className="text-xs text-accent-light hover:text-accent transition-colors">
            All People →
          </Link>
        </div>
        <div className="rounded-lg border border-border divide-y divide-border overflow-hidden">
          {recentEpisodes.map((ep) => (
            <Link key={ep.episode_id} href={`/episodes/${ep.episode_id}`}
              className="block bg-card px-3.5 py-3 hover:bg-card-hover transition-colors">
              <div className="flex justify-between items-baseline mb-1">
                <span className="text-sm font-medium">{ep.person_names}</span>
                <span className="text-xs text-muted font-mono ml-2 shrink-0">{ep.timestamp?.slice(0, 10)}</span>
              </div>
              <p className="text-[13px] text-muted leading-relaxed line-clamp-2">{ep.summary}</p>
              {ep.location && (
                <div className="mt-1.5 text-xs text-muted">{ep.location}</div>
              )}
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
