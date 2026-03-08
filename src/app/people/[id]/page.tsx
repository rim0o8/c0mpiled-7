import {
  getPersonById,
  getPersonEpisodes,
  getPersonTopics,
  getPersonInterests,
  getPersonActions,
} from "@/lib/graphiti";
import { seedDatabase } from "@/lib/seed";
import Link from "next/link";
import { notFound } from "next/navigation";
import ActionToggle from "@/components/ActionToggle";

export const dynamic = "force-dynamic";

const COLORS = ["bg-violet-600", "bg-blue-600", "bg-emerald-600", "bg-amber-600", "bg-rose-600", "bg-cyan-600"];
function colorFor(name: string) {
  let h = 0;
  for (let i = 0; i < name.length; i++) h = name.charCodeAt(i) + ((h << 5) - h);
  return COLORS[Math.abs(h) % COLORS.length];
}

export default async function PersonDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await seedDatabase();
  const { id } = await params;

  const person = await getPersonById(id);
  if (!person) notFound();

  const [episodes, topics, interests, actions] = await Promise.all([
    getPersonEpisodes(id),
    getPersonTopics(id),
    getPersonInterests(id),
    getPersonActions(id),
  ]);

  const pendingActions = actions.filter((a) => a.status === "pending");
  const completedActions = actions.filter((a) => a.status === "done");

  return (
    <div className="space-y-8">
      <Link href="/people" className="inline-flex items-center gap-1 text-sm text-muted hover:text-foreground transition-colors">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><polyline points="15 18 9 12 15 6"/></svg>
        People
      </Link>

      {/* Profile */}
      <div className="flex items-start gap-3.5">
        <div className={`shrink-0 w-11 h-11 rounded-full ${colorFor(person.full_name)} flex items-center justify-center text-base font-semibold text-white`}>
          {person.full_name[0]}
        </div>
        <div>
          <h1 className="text-lg font-semibold tracking-tight">{person.full_name}</h1>
          <p className="text-sm text-muted">{[person.company, person.title].filter(Boolean).join(" · ")}</p>
          {person.notes && <p className="text-sm text-muted mt-2 leading-relaxed">{person.notes}</p>}
          <div className="flex gap-2 mt-2.5">
            <span className="text-xs text-muted bg-card border border-border rounded-md px-2 py-0.5">{episodes.length} episodes</span>
            {pendingActions.length > 0 && (
              <span className="text-xs text-warning bg-warning/10 border border-warning/20 rounded-md px-2 py-0.5">{pendingActions.length} ToDo</span>
            )}
          </div>
        </div>
      </div>

      {/* Interests */}
      {interests.length > 0 && (
        <section>
          <h2 className="text-sm font-medium text-muted mb-2">Interests</h2>
          <div className="flex flex-wrap gap-1.5">
            {interests.map((i) => (
              <span key={i.label} className="text-xs bg-accent/10 text-accent-light border border-accent/20 rounded-md px-2 py-0.5">{i.label}</span>
            ))}
          </div>
        </section>
      )}

      {/* Topics */}
      {topics.length > 0 && (
        <section>
          <h2 className="text-sm font-medium text-muted mb-2">Topics</h2>
          <div className="flex flex-wrap gap-1.5">
            {topics.map((t) => (
              <span key={t.label} className="text-xs text-muted bg-card border border-border rounded-md px-2 py-0.5">{t.label}</span>
            ))}
          </div>
        </section>
      )}

      {/* Pending actions */}
      {pendingActions.length > 0 && (
        <section>
          <h2 className="text-sm font-medium text-muted mb-2">
            To Do <span className="text-warning">{pendingActions.length}</span>
          </h2>
          <div className="rounded-lg border border-border divide-y divide-border overflow-hidden">
            {pendingActions.map((a) => (
              <div key={a.action_id} className="bg-card px-3.5 py-3 flex items-start gap-3">
                <ActionToggle actionId={a.action_id} initialDone={false} />
                <div>
                  <p className="text-[13px]">{a.text}</p>
                  <p className="text-xs text-muted mt-0.5 font-mono">{a.episode_timestamp?.slice(0, 10)}</p>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Completed */}
      {completedActions.length > 0 && (
        <section>
          <h2 className="text-sm font-medium text-muted mb-2">Completed</h2>
          <div className="rounded-lg border border-border divide-y divide-border overflow-hidden opacity-50">
            {completedActions.map((a) => (
              <div key={a.action_id} className="bg-card px-3.5 py-3 flex items-start gap-3">
                <ActionToggle actionId={a.action_id} initialDone={true} />
                <p className="text-[13px] line-through text-muted">{a.text}</p>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Episodes */}
      <section>
        <h2 className="text-sm font-medium text-muted mb-2">Episode History ({episodes.length})</h2>
        <div className="rounded-lg border border-border divide-y divide-border overflow-hidden">
          {episodes.map((ep) => (
            <Link key={ep.episode_id} href={`/episodes/${ep.episode_id}`}
              className="block bg-card px-3.5 py-3 hover:bg-card-hover transition-colors">
              <div className="flex items-baseline justify-between gap-2 mb-1">
                <span className="text-xs text-muted font-mono">{ep.timestamp?.slice(0, 10)}</span>
                {ep.location && <span className="text-xs text-muted truncate">{ep.location}</span>}
              </div>
              <p className="text-[13px] leading-relaxed line-clamp-2">{ep.summary}</p>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
