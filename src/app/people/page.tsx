import { getAllPeople } from "@/lib/graphiti";
import { seedDatabase } from "@/lib/seed";
import Link from "next/link";

export const dynamic = "force-dynamic";

const COLORS = ["bg-violet-600", "bg-blue-600", "bg-emerald-600", "bg-amber-600", "bg-rose-600", "bg-cyan-600"];
function colorFor(name: string) {
  let h = 0;
  for (let i = 0; i < name.length; i++) h = name.charCodeAt(i) + ((h << 5) - h);
  return COLORS[Math.abs(h) % COLORS.length];
}

export default async function PeoplePage() {
  await seedDatabase();
  const people = await getAllPeople();

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-xl font-semibold tracking-tight">People</h1>
        <p className="text-sm text-muted mt-0.5">{people.length} people</p>
      </div>

      <div className="rounded-lg border border-border divide-y divide-border overflow-hidden">
        {people.map((person) => (
          <Link
            key={person.person_id}
            href={`/people/${person.person_id}`}
            className="flex items-center gap-3 bg-card px-3.5 py-3 hover:bg-card-hover transition-colors"
          >
            <div className={`shrink-0 w-8 h-8 rounded-full ${colorFor(person.full_name)} flex items-center justify-center text-xs font-medium text-white`}>
              {person.full_name[0]}
            </div>
            <div className="flex-1 min-w-0">
              <div className="text-sm font-medium truncate">{person.full_name}</div>
              <div className="text-xs text-muted truncate">
                {[person.company, person.title].filter(Boolean).join(" · ")}
              </div>
            </div>
            <div className="shrink-0 text-right">
              <div className="text-xs text-muted font-mono">{person.last_episode_date?.slice(0, 10) || "—"}</div>
              <div className="text-[11px] text-muted">{person.episode_count} ep.</div>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
