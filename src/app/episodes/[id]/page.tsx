import {
  getEpisodeById,
  getEpisodePersons,
  getEpisodeTopics,
  getEpisodeAction,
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

export default async function EpisodeDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await seedDatabase();
  const { id } = await params;

  const episode = await getEpisodeById(id);
  if (!episode) notFound();

  const [persons, topicRows, action] = await Promise.all([
    getEpisodePersons(id),
    getEpisodeTopics(id),
    getEpisodeAction(id),
  ]);

  const topics = topicRows.map((t) => t.label);

  return (
    <div className="space-y-8">
      <Link href="/" className="inline-flex items-center gap-1 text-sm text-muted hover:text-foreground transition-colors">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><polyline points="15 18 9 12 15 6"/></svg>
        Home
      </Link>

      {/* Meta */}
      <div className="flex items-center gap-3 text-sm text-muted flex-wrap">
        <span className="font-mono">{episode.timestamp?.slice(0, 10)}</span>
        <span className="font-mono">{episode.timestamp?.slice(11, 16)}</span>
        {episode.location && (
          <>
            <span>·</span>
            <span className="inline-flex items-center gap-1">
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/>
                <circle cx="12" cy="10" r="3"/>
              </svg>
              {episode.latitude && episode.longitude ? (
                <a href={`https://www.google.com/maps?q=${episode.latitude},${episode.longitude}`}
                   target="_blank" rel="noopener noreferrer"
                   className="hover:text-accent transition-colors underline underline-offset-2">
                  {episode.location}
                </a>
              ) : (
                episode.location
              )}
            </span>
          </>
        )}
      </div>

      {/* Summary */}
      <div>
        <h1 className="text-sm font-medium text-muted mb-2">Summary</h1>
        <p className="text-[15px] leading-relaxed">{episode.summary}</p>
      </div>

      {/* People */}
      {persons.length > 0 && (
        <section>
          <h2 className="text-sm font-medium text-muted mb-2">Related People</h2>
          <div className="rounded-lg border border-border divide-y divide-border overflow-hidden">
            {persons.map((p) => (
              <Link key={p.person_id} href={`/people/${p.person_id}`}
                className="flex items-center gap-3 bg-card px-3.5 py-2.5 hover:bg-card-hover transition-colors">
                <div className={`w-7 h-7 rounded-full ${colorFor(p.full_name)} flex items-center justify-center text-[11px] font-medium text-white`}>
                  {p.full_name[0]}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="text-sm font-medium">{p.full_name}</div>
                  <div className="text-xs text-muted truncate">{[p.company, p.title].filter(Boolean).join(" · ")}</div>
                </div>
              </Link>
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
              <span key={t} className="text-xs text-muted bg-card border border-border rounded-md px-2 py-0.5">{t}</span>
            ))}
          </div>
        </section>
      )}

      {/* Action */}
      {action && (
        <section>
          <h2 className="text-sm font-medium text-muted mb-2">Next Action</h2>
          <div className={`rounded-lg border px-3.5 py-3 flex items-start gap-3 ${
            action.status === "done" ? "border-success/30 bg-success/5" : "border-warning/30 bg-warning/5"
          }`}>
            <ActionToggle actionId={action.action_id} initialDone={action.status === "done"} />
            <p className={`text-[13px] ${action.status === "done" ? "line-through text-muted" : ""}`}>
              {action.text}
            </p>
          </div>
        </section>
      )}

      {/* Raw */}
      <section>
        <h2 className="text-sm font-medium text-muted mb-2">Original Note</h2>
        <div className="rounded-lg border border-border bg-card p-4">
          <p className="text-[13px] text-muted whitespace-pre-wrap leading-relaxed">{episode.raw_text}</p>
        </div>
      </section>
    </div>
  );
}
