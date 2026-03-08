import { runQuery } from "./neo4j";
import { nowISOJST } from "./date";
import type { ExtractionResult } from "./types";

function genId(): string {
  return crypto.randomUUID();
}

// Initialize graph schema (constraints + indexes)
export async function initSchema() {
  const constraints = [
    "CREATE CONSTRAINT IF NOT EXISTS FOR (p:Person) REQUIRE p.person_id IS UNIQUE",
    "CREATE CONSTRAINT IF NOT EXISTS FOR (e:Episode) REQUIRE e.episode_id IS UNIQUE",
    "CREATE CONSTRAINT IF NOT EXISTS FOR (t:Topic) REQUIRE t.topic_id IS UNIQUE",
    "CREATE CONSTRAINT IF NOT EXISTS FOR (a:FollowUpAction) REQUIRE a.action_id IS UNIQUE",
    "CREATE CONSTRAINT IF NOT EXISTS FOR (o:Organization) REQUIRE o.org_id IS UNIQUE",
  ];
  for (const c of constraints) {
    await runQuery(c);
  }
}

// Ingest a raw memo: create Episode, link Persons, Topics, FollowUpAction
export async function ingestMemo(params: {
  rawText: string;
  timestamp: string;
  location: string | null;
  latitude: number | null;
  longitude: number | null;
  extraction: ExtractionResult;
}): Promise<string> {
  const { rawText, timestamp, location, latitude, longitude, extraction } = params;
  const episodeId = genId();
  const now = nowISOJST();

  // 1. Create Episode node
  await runQuery(
    `CREATE (e:Episode {
      episode_id: $episodeId,
      timestamp: $timestamp,
      location: $location,
      latitude: $latitude,
      longitude: $longitude,
      raw_text: $rawText,
      summary: $summary,
      created_at: $now
    })`,
    { episodeId, timestamp, location, latitude, longitude, rawText, summary: extraction.summary, now }
  );

  // 2. For each extracted person, find or create Person + link
  for (const ep of extraction.persons) {
    // Try to find existing person by name (case-insensitive contains)
    const existing = await runQuery<{ person_id: string }>(
      `MATCH (p:Person)
       WHERE toLower(p.full_name) CONTAINS toLower($name)
       RETURN p.person_id AS person_id
       LIMIT 1`,
      { name: ep.name }
    );

    let personId: string;
    if (existing.length > 0) {
      personId = existing[0].person_id;
    } else {
      personId = genId();
      await runQuery(
        `CREATE (p:Person {
          person_id: $personId,
          full_name: $name,
          company: $company,
          title: $title,
          notes: null,
          created_at: $now
        })`,
        { personId, name: ep.name, company: ep.company || null, title: ep.title || null, now }
      );

      // If company is provided, create/merge Organization + WORKS_FOR
      if (ep.company) {
        await runQuery(
          `MERGE (o:Organization {name: $company})
           ON CREATE SET o.org_id = $orgId
           WITH o
           MATCH (p:Person {person_id: $personId})
           MERGE (p)-[:WORKS_FOR]->(o)`,
          { company: ep.company, orgId: genId(), personId }
        );
      }
    }

    // Link Person -> Episode (PARTICIPATED_IN)
    await runQuery(
      `MATCH (p:Person {person_id: $personId})
       MATCH (e:Episode {episode_id: $episodeId})
       MERGE (p)-[:PARTICIPATED_IN]->(e)`,
      { personId, episodeId }
    );
  }

  // 3. Topics: merge + link to Episode + link INTERESTED_IN for persons
  for (const topicLabel of extraction.topics) {
    await runQuery(
      `MERGE (t:Topic {label: $label})
       ON CREATE SET t.topic_id = $topicId
       WITH t
       MATCH (e:Episode {episode_id: $episodeId})
       MERGE (e)-[:ABOUT]->(t)`,
      { label: topicLabel, topicId: genId(), episodeId }
    );
  }

  // 4. Interests: merge as Topic + link INTERESTED_IN from persons
  for (const interest of extraction.interests) {
    for (const ep of extraction.persons) {
      await runQuery(
        `MERGE (t:Topic {label: $label})
         ON CREATE SET t.topic_id = $topicId
         WITH t
         MATCH (p:Person)
         WHERE toLower(p.full_name) CONTAINS toLower($name)
         MERGE (p)-[:INTERESTED_IN]->(t)`,
        { label: interest, topicId: genId(), name: ep.name }
      );
    }
  }

  // 5. FollowUpAction
  if (extraction.nextAction && extraction.nextAction.trim()) {
    const actionId = genId();
    await runQuery(
      `CREATE (a:FollowUpAction {
        action_id: $actionId,
        text: $text,
        status: 'pending',
        created_at: $now
      })
      WITH a
      MATCH (e:Episode {episode_id: $episodeId})
      MERGE (e)-[:HAS_ACTION]->(a)`,
      { actionId, text: extraction.nextAction, now, episodeId }
    );

    // Link each person to the follow-up action
    for (const ep of extraction.persons) {
      await runQuery(
        `MATCH (p:Person)
         WHERE toLower(p.full_name) CONTAINS toLower($name)
         MATCH (a:FollowUpAction {action_id: $actionId})
         MERGE (p)-[:FOLLOW_UP]->(a)`,
        { name: ep.name, actionId }
      );
    }
  }

  return episodeId;
}

// Query helpers

export async function getAllPeople(): Promise<Array<{
  person_id: string;
  full_name: string;
  company: string | null;
  title: string | null;
  notes: string | null;
  created_at: string;
  last_episode_date: string | null;
  episode_count: number;
}>> {
  return runQuery(`
    MATCH (p:Person)
    OPTIONAL MATCH (p)-[:PARTICIPATED_IN]->(e:Episode)
    WITH p, MAX(e.timestamp) AS last_episode_date, COUNT(DISTINCT e) AS episode_count
    RETURN p.person_id AS person_id,
           p.full_name AS full_name,
           p.company AS company,
           p.title AS title,
           p.notes AS notes,
           p.created_at AS created_at,
           last_episode_date,
           episode_count
    ORDER BY last_episode_date DESC
  `);
}

export async function getPersonById(personId: string) {
  const rows = await runQuery<{
    person_id: string;
    full_name: string;
    company: string | null;
    title: string | null;
    notes: string | null;
    created_at: string;
  }>(
    `MATCH (p:Person {person_id: $personId})
     RETURN p.person_id AS person_id,
            p.full_name AS full_name,
            p.company AS company,
            p.title AS title,
            p.notes AS notes,
            p.created_at AS created_at`,
    { personId }
  );
  return rows[0] || null;
}

export async function getPersonEpisodes(personId: string) {
  return runQuery<{
    episode_id: string;
    timestamp: string;
    location: string | null;
    latitude: number | null;
    longitude: number | null;
    raw_text: string;
    summary: string | null;
    created_at: string;
  }>(
    `MATCH (p:Person {person_id: $personId})-[:PARTICIPATED_IN]->(e:Episode)
     RETURN e.episode_id AS episode_id,
            e.timestamp AS timestamp,
            e.location AS location,
            e.latitude AS latitude,
            e.longitude AS longitude,
            e.raw_text AS raw_text,
            e.summary AS summary,
            e.created_at AS created_at
     ORDER BY e.timestamp DESC`,
    { personId }
  );
}

export async function getPersonTopics(personId: string) {
  return runQuery<{ label: string }>(
    `MATCH (p:Person {person_id: $personId})-[:PARTICIPATED_IN]->(e:Episode)-[:ABOUT]->(t:Topic)
     RETURN DISTINCT t.label AS label`,
    { personId }
  );
}

export async function getPersonInterests(personId: string) {
  return runQuery<{ label: string }>(
    `MATCH (p:Person {person_id: $personId})-[:INTERESTED_IN]->(t:Topic)
     RETURN DISTINCT t.label AS label`,
    { personId }
  );
}

export async function getPersonActions(personId: string) {
  return runQuery<{
    action_id: string;
    text: string;
    status: string;
    episode_id: string;
    episode_timestamp: string;
    episode_location: string | null;
  }>(
    `MATCH (p:Person {person_id: $personId})-[:FOLLOW_UP]->(a:FollowUpAction)
     OPTIONAL MATCH (e:Episode)-[:HAS_ACTION]->(a)
     RETURN a.action_id AS action_id,
            a.text AS text,
            a.status AS status,
            e.episode_id AS episode_id,
            e.timestamp AS episode_timestamp,
            e.location AS episode_location
     ORDER BY e.timestamp DESC`,
    { personId }
  );
}

export async function getEpisodeById(episodeId: string) {
  const rows = await runQuery<{
    episode_id: string;
    timestamp: string;
    location: string | null;
    latitude: number | null;
    longitude: number | null;
    raw_text: string;
    summary: string | null;
    created_at: string;
  }>(
    `MATCH (e:Episode {episode_id: $episodeId})
     RETURN e.episode_id AS episode_id,
            e.timestamp AS timestamp,
            e.location AS location,
            e.latitude AS latitude,
            e.longitude AS longitude,
            e.raw_text AS raw_text,
            e.summary AS summary,
            e.created_at AS created_at`,
    { episodeId }
  );
  return rows[0] || null;
}

export async function getEpisodePersons(episodeId: string) {
  return runQuery<{
    person_id: string;
    full_name: string;
    company: string | null;
    title: string | null;
  }>(
    `MATCH (p:Person)-[:PARTICIPATED_IN]->(e:Episode {episode_id: $episodeId})
     RETURN p.person_id AS person_id,
            p.full_name AS full_name,
            p.company AS company,
            p.title AS title`,
    { episodeId }
  );
}

export async function getEpisodeTopics(episodeId: string) {
  return runQuery<{ label: string }>(
    `MATCH (e:Episode {episode_id: $episodeId})-[:ABOUT]->(t:Topic)
     RETURN t.label AS label`,
    { episodeId }
  );
}

export async function getEpisodeAction(episodeId: string) {
  const rows = await runQuery<{
    action_id: string;
    text: string;
    status: string;
  }>(
    `MATCH (e:Episode {episode_id: $episodeId})-[:HAS_ACTION]->(a:FollowUpAction)
     RETURN a.action_id AS action_id,
            a.text AS text,
            a.status AS status`,
    { episodeId }
  );
  return rows[0] || null;
}

export async function toggleActionStatus(actionId: string, done: boolean) {
  await runQuery(
    `MATCH (a:FollowUpAction {action_id: $actionId})
     SET a.status = $status`,
    { actionId, status: done ? "done" : "pending" }
  );
}

export async function getTodayEpisodes(today: string) {
  return runQuery<{
    episode_id: string;
    timestamp: string;
    location: string | null;
    summary: string | null;
    person_names: string;
    action_text: string | null;
    action_status: string | null;
    action_id: string | null;
  }>(
    `MATCH (e:Episode)
     WHERE e.timestamp STARTS WITH $today
     OPTIONAL MATCH (p:Person)-[:PARTICIPATED_IN]->(e)
     OPTIONAL MATCH (e)-[:HAS_ACTION]->(a:FollowUpAction)
     WITH e, COLLECT(DISTINCT p.full_name) AS names, a
     RETURN e.episode_id AS episode_id,
            e.timestamp AS timestamp,
            e.location AS location,
            e.summary AS summary,
            REDUCE(s = '', n IN names | CASE WHEN s = '' THEN n ELSE s + ', ' + n END) AS person_names,
            a.text AS action_text,
            a.status AS action_status,
            a.action_id AS action_id
     ORDER BY e.timestamp DESC`,
    { today }
  );
}

export async function getTodayPeople(today: string) {
  return runQuery<{
    person_id: string;
    full_name: string;
    company: string | null;
    title: string | null;
  }>(
    `MATCH (p:Person)-[:PARTICIPATED_IN]->(e:Episode)
     WHERE e.timestamp STARTS WITH $today
     RETURN DISTINCT p.person_id AS person_id,
            p.full_name AS full_name,
            p.company AS company,
            p.title AS title`,
    { today }
  );
}

export async function getPendingActions() {
  return runQuery<{
    action_id: string;
    text: string;
    status: string;
    episode_id: string;
    episode_timestamp: string;
    episode_location: string | null;
    person_names: string;
  }>(
    `MATCH (e:Episode)-[:HAS_ACTION]->(a:FollowUpAction)
     WHERE a.status = 'pending'
     OPTIONAL MATCH (p:Person)-[:PARTICIPATED_IN]->(e)
     WITH a, e, COLLECT(DISTINCT p.full_name) AS names
     RETURN a.action_id AS action_id,
            a.text AS text,
            a.status AS status,
            e.episode_id AS episode_id,
            e.timestamp AS episode_timestamp,
            e.location AS episode_location,
            REDUCE(s = '', n IN names | CASE WHEN s = '' THEN n ELSE s + ', ' + n END) AS person_names
     ORDER BY e.timestamp DESC
     LIMIT 10`
  );
}

export async function getCompletedActions() {
  return runQuery<{
    action_id: string;
    text: string;
    status: string;
    episode_id: string;
    person_names: string;
  }>(
    `MATCH (e:Episode)-[:HAS_ACTION]->(a:FollowUpAction)
     WHERE a.status = 'done'
     OPTIONAL MATCH (p:Person)-[:PARTICIPATED_IN]->(e)
     WITH a, e, COLLECT(DISTINCT p.full_name) AS names
     RETURN a.action_id AS action_id,
            a.text AS text,
            a.status AS status,
            e.episode_id AS episode_id,
            REDUCE(s = '', n IN names | CASE WHEN s = '' THEN n ELSE s + ', ' + n END) AS person_names
     ORDER BY e.timestamp DESC
     LIMIT 5`
  );
}

export async function getRecentEpisodes() {
  return runQuery<{
    episode_id: string;
    timestamp: string;
    location: string | null;
    summary: string | null;
    person_names: string;
  }>(
    `MATCH (e:Episode)
     OPTIONAL MATCH (p:Person)-[:PARTICIPATED_IN]->(e)
     WITH e, COLLECT(DISTINCT p.full_name) AS names
     RETURN e.episode_id AS episode_id,
            e.timestamp AS timestamp,
            e.location AS location,
            e.summary AS summary,
            REDUCE(s = '', n IN names | CASE WHEN s = '' THEN n ELSE s + ', ' + n END) AS person_names
     ORDER BY e.timestamp DESC
     LIMIT 5`
  );
}

export async function getFullGraph(): Promise<{
  nodes: Array<{ id: string; label: string; type: string }>;
  links: Array<{ source: string; target: string; type: string }>;
}> {
  const [personNodes, episodeNodes, topicNodes, orgNodes, actionNodes] = await Promise.all([
    runQuery<{ id: string; label: string }>(`
      MATCH (p:Person)
      RETURN 'person::' + p.person_id AS id, p.full_name AS label
      LIMIT 50
    `),
    runQuery<{ id: string; label: string }>(`
      MATCH (e:Episode)
      RETURN 'episode::' + e.episode_id AS id,
             CASE WHEN e.summary IS NOT NULL THEN LEFT(e.summary, 30) ELSE LEFT(e.raw_text, 30) END AS label
      LIMIT 50
    `),
    runQuery<{ id: string; label: string }>(`
      MATCH (t:Topic)
      RETURN 'topic::' + t.topic_id AS id, t.label AS label
      LIMIT 30
    `),
    runQuery<{ id: string; label: string }>(`
      MATCH (o:Organization)
      RETURN 'org::' + o.org_id AS id, o.name AS label
      LIMIT 20
    `),
    runQuery<{ id: string; label: string }>(`
      MATCH (a:FollowUpAction)
      RETURN 'action::' + a.action_id AS id, LEFT(a.text, 30) AS label
      LIMIT 30
    `),
  ]);

  const nodes = [
    ...personNodes.map((n) => ({ ...n, type: "Person" })),
    ...episodeNodes.map((n) => ({ ...n, type: "Episode" })),
    ...topicNodes.map((n) => ({ ...n, type: "Topic" })),
    ...orgNodes.map((n) => ({ ...n, type: "Organization" })),
    ...actionNodes.map((n) => ({ ...n, type: "FollowUpAction" })),
  ];

  const links = await runQuery<{ source: string; target: string; type: string }>(`
    MATCH (a)-[r]->(b)
    WHERE (a:Person OR a:Episode OR a:Topic OR a:Organization OR a:FollowUpAction)
      AND (b:Person OR b:Episode OR b:Topic OR b:Organization OR b:FollowUpAction)
    WITH a, b, TYPE(r) AS relType, labels(a)[0] AS aLabel, labels(b)[0] AS bLabel
    RETURN
      (CASE aLabel
        WHEN 'Person' THEN 'person::' + a.person_id
        WHEN 'Episode' THEN 'episode::' + a.episode_id
        WHEN 'Topic' THEN 'topic::' + a.topic_id
        WHEN 'Organization' THEN 'org::' + a.org_id
        WHEN 'FollowUpAction' THEN 'action::' + a.action_id
      END) AS source,
      (CASE bLabel
        WHEN 'Person' THEN 'person::' + b.person_id
        WHEN 'Episode' THEN 'episode::' + b.episode_id
        WHEN 'Topic' THEN 'topic::' + b.topic_id
        WHEN 'Organization' THEN 'org::' + b.org_id
        WHEN 'FollowUpAction' THEN 'action::' + b.action_id
      END) AS target,
      relType AS type
    LIMIT 300
  `);

  // Filter out links referencing nodes not in our set
  const nodeIds = new Set(nodes.map((n) => n.id));
  const validLinks = links.filter((l) => nodeIds.has(l.source) && nodeIds.has(l.target));

  return { nodes, links: validLinks };
}

export async function getGraphStats() {
  const stats = await runQuery<{
    personCount: number;
    episodeCount: number;
    topicCount: number;
    relationCount: number;
  }>(`
    MATCH (p:Person) WITH COUNT(p) AS pc
    MATCH (e:Episode) WITH pc, COUNT(e) AS ec
    MATCH (t:Topic) WITH pc, ec, COUNT(t) AS tc
    OPTIONAL MATCH ()-[r]->() WITH pc, ec, tc, COUNT(r) AS rc
    RETURN pc AS personCount, ec AS episodeCount, tc AS topicCount, rc AS relationCount
  `);
  return stats[0] || { personCount: 0, episodeCount: 0, topicCount: 0, relationCount: 0 };
}
