import neo4j, { Driver, Session } from "neo4j-driver";

const NEO4J_URI = process.env.NEO4J_URI || "bolt://localhost:7687";
const NEO4J_USER = process.env.NEO4J_USER || "neo4j";
const NEO4J_PASSWORD = process.env.NEO4J_PASSWORD || "password";

let _driver: Driver | null = null;

export function getDriver(): Driver {
  if (_driver) return _driver;
  _driver = neo4j.driver(NEO4J_URI, neo4j.auth.basic(NEO4J_USER, NEO4J_PASSWORD));
  return _driver;
}

export function getSession(): Session {
  return getDriver().session();
}

export async function runQuery<T = Record<string, unknown>>(
  cypher: string,
  params: Record<string, unknown> = {}
): Promise<T[]> {
  const session = getSession();
  try {
    const result = await session.run(cypher, params);
    return result.records.map((record) => {
      const obj: Record<string, unknown> = {};
      for (const key of record.keys as string[]) {
        const val = record.get(key);
        obj[key as string] = convertNeo4jValue(val);
      }
      return obj as T;
    });
  } finally {
    await session.close();
  }
}

function convertNeo4jValue(val: unknown): unknown {
  if (val === null || val === undefined) return null;
  if (neo4j.isInt(val)) return val.toNumber();
  if (typeof val === "object" && val !== null) {
    // Neo4j Node
    if ("properties" in val && "labels" in val) {
      const node = val as { properties: Record<string, unknown> };
      const props: Record<string, unknown> = {};
      for (const [k, v] of Object.entries(node.properties)) {
        props[k] = convertNeo4jValue(v);
      }
      return props;
    }
    // Array
    if (Array.isArray(val)) {
      return val.map(convertNeo4jValue);
    }
  }
  return val;
}
