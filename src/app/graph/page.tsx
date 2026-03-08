import { getFullGraph, getGraphStats } from "@/lib/graphiti";
import { seedDatabase } from "@/lib/seed";
import GraphCanvas from "@/components/GraphCanvas";

export const dynamic = "force-dynamic";

export default async function GraphPage() {
  await seedDatabase();

  const [graphData, stats] = await Promise.all([getFullGraph(), getGraphStats()]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-semibold tracking-tight">Knowledge Graph</h1>
        <p className="text-sm text-muted mt-0.5">Visualize relationships between people, episodes, and topics</p>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
        {[
          { label: "People", value: stats.personCount, color: "text-violet-400" },
          { label: "Episodes", value: stats.episodeCount, color: "text-blue-400" },
          { label: "Topics", value: stats.topicCount, color: "text-green-400" },
          { label: "Relations", value: stats.relationCount, color: "text-amber-400" },
        ].map((s) => (
          <div key={s.label} className="rounded-lg border border-border bg-card p-3">
            <div className={`text-xl font-bold ${s.color}`}>{s.value}</div>
            <div className="text-[11px] text-muted mt-0.5">{s.label}</div>
          </div>
        ))}
      </div>

      <GraphCanvas graphData={graphData} />
    </div>
  );
}
