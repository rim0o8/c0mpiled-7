import Anthropic from "@anthropic-ai/sdk";
import { runQuery } from "@/lib/neo4j";

const client = new Anthropic();

const TOOLS: Anthropic.Tool[] = [
  {
    name: "search_people",
    description:
      "Search people by name or keyword. Supports partial matching.",
    input_schema: {
      type: "object" as const,
      properties: {
        query: {
          type: "string",
          description: "Search keyword (person name, company name, etc.)",
        },
      },
      required: ["query"],
    },
  },
  {
    name: "get_person_details",
    description:
      "Get detailed information about a person (affiliation, interests, episode history, follow-up actions).",
    input_schema: {
      type: "object" as const,
      properties: {
        person_name: {
          type: "string",
          description: "Person's full name",
        },
      },
      required: ["person_name"],
    },
  },
  {
    name: "search_episodes",
    description:
      "Search episodes (conversation notes) by keyword, date, location, etc.",
    input_schema: {
      type: "object" as const,
      properties: {
        query: {
          type: "string",
          description: "Search keyword (topic, location, content, etc.)",
        },
      },
      required: ["query"],
    },
  },
  {
    name: "search_topics",
    description:
      "Search by topic and return related people and episodes.",
    input_schema: {
      type: "object" as const,
      properties: {
        topic: {
          type: "string",
          description: "Topic name (partial matching supported)",
        },
      },
      required: ["topic"],
    },
  },
  {
    name: "get_pending_actions",
    description: "Get a list of pending follow-up actions.",
    input_schema: {
      type: "object" as const,
      properties: {},
      required: [],
    },
  },
  {
    name: "get_graph_overview",
    description:
      "Get an overview of the knowledge graph (registered people, episodes, topics, recent episodes).",
    input_schema: {
      type: "object" as const,
      properties: {},
      required: [],
    },
  },
  {
    name: "find_connections",
    description:
      "Find connections between two people (shared episodes, common topics).",
    input_schema: {
      type: "object" as const,
      properties: {
        person1: { type: "string", description: "First person's name" },
        person2: { type: "string", description: "Second person's name" },
      },
      required: ["person1", "person2"],
    },
  },
];

async function executeTool(
  name: string,
  input: Record<string, string>
): Promise<string> {
  switch (name) {
    case "search_people": {
      const rows = await runQuery<{
        full_name: string;
        company: string | null;
        title: string | null;
        episode_count: number;
        last_episode: string | null;
      }>(
        `MATCH (p:Person)
         WHERE toLower(p.full_name) CONTAINS toLower($q)
            OR toLower(COALESCE(p.company, '')) CONTAINS toLower($q)
            OR toLower(COALESCE(p.title, '')) CONTAINS toLower($q)
         OPTIONAL MATCH (p)-[:PARTICIPATED_IN]->(e:Episode)
         WITH p, COUNT(DISTINCT e) AS ec, MAX(e.timestamp) AS le
         RETURN p.full_name AS full_name, p.company AS company,
                p.title AS title, ec AS episode_count, le AS last_episode
         ORDER BY ec DESC LIMIT 10`,
        { q: input.query }
      );
      if (rows.length === 0) return "No matching people found.";
      return JSON.stringify(rows, null, 2);
    }

    case "get_person_details": {
      const person = await runQuery<{
        full_name: string;
        company: string | null;
        title: string | null;
        notes: string | null;
      }>(
        `MATCH (p:Person)
         WHERE toLower(p.full_name) CONTAINS toLower($name)
         RETURN p.full_name AS full_name, p.company AS company,
                p.title AS title, p.notes AS notes
         LIMIT 1`,
        { name: input.person_name }
      );
      if (person.length === 0)
        return "No matching people found.";

      const episodes = await runQuery<{
        timestamp: string;
        location: string | null;
        summary: string | null;
        raw_text: string;
      }>(
        `MATCH (p:Person)-[:PARTICIPATED_IN]->(e:Episode)
         WHERE toLower(p.full_name) CONTAINS toLower($name)
         RETURN e.timestamp AS timestamp, e.location AS location,
                e.summary AS summary, e.raw_text AS raw_text
         ORDER BY e.timestamp DESC LIMIT 10`,
        { name: input.person_name }
      );

      const topics = await runQuery<{ label: string }>(
        `MATCH (p:Person)-[:INTERESTED_IN]->(t:Topic)
         WHERE toLower(p.full_name) CONTAINS toLower($name)
         RETURN DISTINCT t.label AS label`,
        { name: input.person_name }
      );

      const actions = await runQuery<{
        text: string;
        status: string;
      }>(
        `MATCH (p:Person)-[:FOLLOW_UP]->(a:FollowUpAction)
         WHERE toLower(p.full_name) CONTAINS toLower($name)
         RETURN a.text AS text, a.status AS status`,
        { name: input.person_name }
      );

      return JSON.stringify(
        {
          person: person[0],
          episodes,
          interests: topics.map((t) => t.label),
          follow_up_actions: actions,
        },
        null,
        2
      );
    }

    case "search_episodes": {
      const rows = await runQuery<{
        timestamp: string;
        location: string | null;
        summary: string | null;
        raw_text: string;
        person_names: string;
      }>(
        `MATCH (e:Episode)
         WHERE toLower(e.raw_text) CONTAINS toLower($q)
            OR toLower(COALESCE(e.summary, '')) CONTAINS toLower($q)
            OR toLower(COALESCE(e.location, '')) CONTAINS toLower($q)
         OPTIONAL MATCH (p:Person)-[:PARTICIPATED_IN]->(e)
         WITH e, COLLECT(DISTINCT p.full_name) AS names
         RETURN e.timestamp AS timestamp, e.location AS location,
                e.summary AS summary, e.raw_text AS raw_text,
                REDUCE(s='', n IN names | CASE WHEN s='' THEN n ELSE s+', '+n END) AS person_names
         ORDER BY e.timestamp DESC LIMIT 10`,
        { q: input.query }
      );
      if (rows.length === 0)
        return "No matching episodes found.";
      return JSON.stringify(rows, null, 2);
    }

    case "search_topics": {
      const rows = await runQuery<{
        label: string;
        persons: string[];
        episode_count: number;
      }>(
        `MATCH (t:Topic)
         WHERE toLower(t.label) CONTAINS toLower($topic)
         OPTIONAL MATCH (e:Episode)-[:ABOUT]->(t)
         OPTIONAL MATCH (p:Person)-[:PARTICIPATED_IN]->(e)
         WITH t, COLLECT(DISTINCT p.full_name) AS persons, COUNT(DISTINCT e) AS ec
         RETURN t.label AS label, persons, ec AS episode_count
         ORDER BY ec DESC LIMIT 10`,
        { topic: input.topic }
      );
      if (rows.length === 0)
        return "No matching topics found.";
      return JSON.stringify(rows, null, 2);
    }

    case "get_pending_actions": {
      const rows = await runQuery<{
        text: string;
        person_names: string;
        episode_timestamp: string;
        episode_location: string | null;
      }>(
        `MATCH (e:Episode)-[:HAS_ACTION]->(a:FollowUpAction)
         WHERE a.status = 'pending'
         OPTIONAL MATCH (p:Person)-[:PARTICIPATED_IN]->(e)
         WITH a, e, COLLECT(DISTINCT p.full_name) AS names
         RETURN a.text AS text,
                REDUCE(s='', n IN names | CASE WHEN s='' THEN n ELSE s+', '+n END) AS person_names,
                e.timestamp AS episode_timestamp,
                e.location AS episode_location
         ORDER BY e.timestamp DESC LIMIT 15`
      );
      if (rows.length === 0)
        return "No pending actions.";
      return JSON.stringify(rows, null, 2);
    }

    case "get_graph_overview": {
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
        RETURN pc AS personCount, ec AS episodeCount,
               tc AS topicCount, rc AS relationCount
      `);

      const recentEpisodes = await runQuery<{
        timestamp: string;
        summary: string | null;
        person_names: string;
      }>(
        `MATCH (e:Episode)
         OPTIONAL MATCH (p:Person)-[:PARTICIPATED_IN]->(e)
         WITH e, COLLECT(DISTINCT p.full_name) AS names
         RETURN e.timestamp AS timestamp, e.summary AS summary,
                REDUCE(s='', n IN names | CASE WHEN s='' THEN n ELSE s+', '+n END) AS person_names
         ORDER BY e.timestamp DESC LIMIT 5`
      );

      return JSON.stringify(
        { stats: stats[0], recent_episodes: recentEpisodes },
        null,
        2
      );
    }

    case "find_connections": {
      const shared = await runQuery<{
        episode_timestamp: string;
        episode_summary: string | null;
        episode_location: string | null;
      }>(
        `MATCH (p1:Person)-[:PARTICIPATED_IN]->(e:Episode)<-[:PARTICIPATED_IN]-(p2:Person)
         WHERE toLower(p1.full_name) CONTAINS toLower($n1)
           AND toLower(p2.full_name) CONTAINS toLower($n2)
         RETURN e.timestamp AS episode_timestamp,
                e.summary AS episode_summary,
                e.location AS episode_location
         ORDER BY e.timestamp DESC`,
        { n1: input.person1, n2: input.person2 }
      );

      const commonTopics = await runQuery<{ label: string }>(
        `MATCH (p1:Person)-[:INTERESTED_IN]->(t:Topic)<-[:INTERESTED_IN]-(p2:Person)
         WHERE toLower(p1.full_name) CONTAINS toLower($n1)
           AND toLower(p2.full_name) CONTAINS toLower($n2)
         RETURN DISTINCT t.label AS label`,
        { n1: input.person1, n2: input.person2 }
      );

      return JSON.stringify(
        {
          shared_episodes: shared,
          common_interests: commonTopics.map((t) => t.label),
        },
        null,
        2
      );
    }

    default:
      return "Unknown tool.";
  }
}

const SYSTEM_PROMPT = `You are Engram, a memory copilot for professional relationships.
You answer questions about the user's networking activities (people, conversations, topics, follow-ups).

The knowledge graph contains conversation notes, people information, topics, and follow-up actions that the user has recorded.
Use tools to search the graph and respond based on accurate information.

Response rules:
- Respond in English
- Do not fabricate information that doesn't exist in the graph
- Quote person names and topics accurately
- Keep responses concise and helpful
- Combine multiple tools as needed to gather information`;

export async function POST(req: Request) {
  const { messages } = (await req.json()) as {
    messages: Array<{ role: "user" | "assistant"; content: string }>;
  };

  const encoder = new TextEncoder();
  const stream = new ReadableStream({
    async start(controller) {
      function send(data: string) {
        controller.enqueue(encoder.encode(`data: ${data}\n\n`));
      }

      try {
        let currentMessages: Anthropic.MessageParam[] = messages.map((m) => ({
          role: m.role,
          content: m.content,
        }));

        // Agentic loop: handle tool_use
        while (true) {
          const response = await client.messages.create({
            model: "claude-sonnet-4-20250514",
            max_tokens: 2048,
            system: SYSTEM_PROMPT,
            tools: TOOLS,
            messages: currentMessages,
          });

          // Check if we need to handle tool use
          const toolUseBlocks = response.content.filter(
            (b) => b.type === "tool_use"
          );
          const textBlocks = response.content.filter(
            (b) => b.type === "text"
          );

          // Send any text before tool calls
          for (const block of textBlocks) {
            if (block.type === "text" && block.text) {
              send(JSON.stringify({ type: "text", content: block.text }));
            }
          }

          if (toolUseBlocks.length === 0 || response.stop_reason === "end_turn") {
            // No more tools to call, done
            break;
          }

          // Execute tools and continue
          send(JSON.stringify({ type: "status", content: "searching" }));

          // Add assistant message with tool use
          currentMessages.push({ role: "assistant", content: response.content });

          // Execute each tool and add results
          const toolResults: Anthropic.ToolResultBlockParam[] = [];
          for (const block of toolUseBlocks) {
            if (block.type === "tool_use") {
              const result = await executeTool(
                block.name,
                block.input as Record<string, string>
              );
              toolResults.push({
                type: "tool_result",
                tool_use_id: block.id,
                content: result,
              });
            }
          }

          currentMessages.push({ role: "user", content: toolResults });
        }

        send(JSON.stringify({ type: "done" }));
      } catch (error) {
        send(
          JSON.stringify({
            type: "error",
            content:
              error instanceof Error ? error.message : "An error occurred",
          })
        );
      } finally {
        controller.close();
      }
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache",
      Connection: "keep-alive",
    },
  });
}
