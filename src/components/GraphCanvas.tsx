"use client";

import { useRef, useEffect, useCallback, useState } from "react";
import { useRouter } from "next/navigation";
import dynamic from "next/dynamic";

const ForceGraph2D = dynamic(() => import("react-force-graph-2d"), { ssr: false });

interface GraphNode {
  id: string;
  label: string;
  type: string;
  x?: number;
  y?: number;
}

interface GraphLink {
  source: string | GraphNode;
  target: string | GraphNode;
  type: string;
}

interface GraphData {
  nodes: GraphNode[];
  links: GraphLink[];
}

const TYPE_COLORS: Record<string, string> = {
  Person: "#7c3aed",
  Episode: "#3b82f6",
  Topic: "#22c55e",
  Organization: "#eab308",
  FollowUpAction: "#ef4444",
};

const TYPE_RADIUS: Record<string, number> = {
  Person: 8,
  Episode: 6,
  Topic: 5,
  Organization: 6,
  FollowUpAction: 5,
};

const TYPE_LABELS: Record<string, string> = {
  Person: "Person",
  Episode: "Episode",
  Topic: "Topic",
  Organization: "Organization",
  FollowUpAction: "Action",
};

export default function GraphCanvas({ graphData }: { graphData: GraphData }) {
  const router = useRouter();
  const fgRef = useRef<{ zoomToFit: (ms: number, px: number) => void } | undefined>(undefined);
  const [hoverNode, setHoverNode] = useState<GraphNode | null>(null);
  const [dimensions, setDimensions] = useState({ width: 800, height: 500 });
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function updateSize() {
      if (containerRef.current) {
        setDimensions({
          width: containerRef.current.clientWidth,
          height: Math.max(350, Math.min(window.innerHeight - 200, 600)),
        });
      }
    }
    updateSize();
    window.addEventListener("resize", updateSize);
    return () => window.removeEventListener("resize", updateSize);
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      fgRef.current?.zoomToFit(400, 40);
    }, 500);
    return () => clearTimeout(timer);
  }, []);

  // Build set of connected node IDs for hover highlighting
  const connectedNodes = useCallback(
    (node: GraphNode) => {
      const ids = new Set<string>();
      ids.add(node.id);
      for (const link of graphData.links) {
        const src = typeof link.source === "string" ? link.source : link.source.id;
        const tgt = typeof link.target === "string" ? link.target : link.target.id;
        if (src === node.id) ids.add(tgt);
        if (tgt === node.id) ids.add(src);
      }
      return ids;
    },
    [graphData.links]
  );

  const handleNodeClick = useCallback(
    (node: GraphNode) => {
      const [type, id] = node.id.split("::");
      if (type === "person") router.push(`/people/${id}`);
      else if (type === "episode") router.push(`/episodes/${id}`);
    },
    [router]
  );

  const highlightSet = hoverNode ? connectedNodes(hoverNode) : null;

  const nodeCanvasObject = useCallback(
    (node: GraphNode, ctx: CanvasRenderingContext2D) => {
      const r = TYPE_RADIUS[node.type] || 5;
      const color = TYPE_COLORS[node.type] || "#71717a";
      const isHighlighted = !highlightSet || highlightSet.has(node.id);
      const alpha = highlightSet ? (isHighlighted ? 1 : 0.15) : 0.9;
      const x = node.x ?? 0;
      const y = node.y ?? 0;

      // Glow for highlighted nodes
      if (isHighlighted && highlightSet) {
        ctx.save();
        ctx.beginPath();
        ctx.arc(x, y, r + 3, 0, 2 * Math.PI);
        ctx.fillStyle = color + "40";
        ctx.fill();
        ctx.restore();
      }

      // Node circle
      ctx.beginPath();
      ctx.arc(x, y, r, 0, 2 * Math.PI);
      ctx.fillStyle = color;
      ctx.globalAlpha = alpha;
      ctx.fill();
      ctx.globalAlpha = 1;

      // Label
      const label = node.label.length > 20 ? node.label.slice(0, 18) + "…" : node.label;
      ctx.font = `${node.type === "Person" ? 3.5 : 2.5}px sans-serif`;
      ctx.textAlign = "center";
      ctx.textBaseline = "top";
      ctx.fillStyle = isHighlighted ? "#fafafa" : "#71717a";
      ctx.globalAlpha = highlightSet ? (isHighlighted ? 1 : 0.1) : 0.7;
      ctx.fillText(label, x, y + r + 2);
      ctx.globalAlpha = 1;
    },
    [highlightSet]
  );

  const linkColor = useCallback(
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    (link: any) => {
      if (!highlightSet) return "rgba(113, 113, 122, 0.2)";
      const src = typeof link.source === "string" ? link.source : link.source?.id;
      const tgt = typeof link.target === "string" ? link.target : link.target?.id;
      if (src && tgt && highlightSet.has(src) && highlightSet.has(tgt)) return "rgba(124, 92, 252, 0.5)";
      return "rgba(113, 113, 122, 0.05)";
    },
    [highlightSet]
  );

  const linkWidth = useCallback(
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    (link: any) => {
      if (!highlightSet) return 0.5;
      const src = typeof link.source === "string" ? link.source : link.source?.id;
      const tgt = typeof link.target === "string" ? link.target : link.target?.id;
      if (src && tgt && highlightSet.has(src) && highlightSet.has(tgt)) return 1.5;
      return 0.3;
    },
    [highlightSet]
  );

  return (
    <div ref={containerRef} className="w-full">
      {/* Legend */}
      <div className="flex flex-wrap gap-3 mb-3">
        {Object.entries(TYPE_LABELS).map(([type, label]) => (
          <div key={type} className="flex items-center gap-1.5">
            <div
              className="w-2.5 h-2.5 rounded-full"
              style={{ backgroundColor: TYPE_COLORS[type] }}
            />
            <span className="text-xs text-muted">{label}</span>
          </div>
        ))}
      </div>

      {/* Graph */}
      <div
        className="rounded-lg border border-border overflow-hidden"
        style={{ background: "#09090b" }}
      >
        {typeof window !== "undefined" && (
          <ForceGraph2D
            ref={fgRef as any}
            graphData={graphData as any}
            width={dimensions.width}
            height={dimensions.height}
            backgroundColor="#09090b"
            nodeCanvasObject={nodeCanvasObject as any}
            nodePointerAreaPaint={((node: any, color: string, ctx: CanvasRenderingContext2D) => {
              const r = TYPE_RADIUS[node.type] || 5;
              ctx.beginPath();
              ctx.arc(node.x ?? 0, node.y ?? 0, r + 4, 0, 2 * Math.PI);
              ctx.fillStyle = color;
              ctx.fill();
            }) as any}
            linkColor={linkColor}
            linkWidth={linkWidth}
            onNodeHover={((node: any) => setHoverNode(node)) as any}
            onNodeClick={handleNodeClick as any}
            cooldownTicks={100}
            d3AlphaDecay={0.03}
            d3VelocityDecay={0.3}
          />
        )}
      </div>

      {/* Hover tooltip */}
      {hoverNode && (
        <div className="mt-2 text-xs text-muted">
          <span style={{ color: TYPE_COLORS[hoverNode.type] }}>
            {TYPE_LABELS[hoverNode.type]}
          </span>
          {" · "}
          <span className="text-foreground">{hoverNode.label}</span>
          {(hoverNode.type === "Person" || hoverNode.type === "Episode") && (
            <span className="text-accent-light ml-1">(click for details)</span>
          )}
        </div>
      )}
    </div>
  );
}
