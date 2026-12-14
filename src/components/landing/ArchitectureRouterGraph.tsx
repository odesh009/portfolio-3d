'use client';

import React, { useMemo } from 'react';
import {
  DAY_EDGES,
  DAY_NODES,
  NIGHT_EDGES,
  NIGHT_NODES,
  type RouterNode,
  type WorldSide,
} from './routerData';

interface ArchitectureRouterGraphProps {
  side: WorldSide;
  activeNodeId: string | null;
  highlightedEdges: Set<string>;
  pulseKey: number;
  isExpanded: boolean;
  onSelectNode: (node: RouterNode) => void;
}

export default function ArchitectureRouterGraph({
  side,
  activeNodeId,
  highlightedEdges,
  pulseKey,
  isExpanded,
  onSelectNode,
}: ArchitectureRouterGraphProps) {
  const nodes = side === 'day' ? DAY_NODES : NIGHT_NODES;
  const edges = side === 'day' ? DAY_EDGES : NIGHT_EDGES;

  const accent = side === 'day' ? '#6B8CFF' : '#C97A46';
  const secondary = side === 'day' ? '#93B4FF' : '#43D98B';

  const filterId = `glow-${side}`;

  const nodeCards = useMemo(() => nodes, [nodes]);

  return (
    <div className="relative h-full w-full select-none">
      <svg
        viewBox="0 0 560 360"
        preserveAspectRatio="xMidYMid meet"
        className="h-full w-full overflow-visible"
        role="img"
        aria-label={
          side === 'day'
            ? 'Interactive Enterprise Cloud & Salesforce architecture graph'
            : 'Interactive Agentic AI & MCP orchestration graph'
        }
      >
        <defs>
          <filter id={filterId} x="-40%" y="-40%" width="180%" height="180%">
            <feGaussianBlur stdDeviation="3.5" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>

        {/* Edges + live animated signal packets */}
        {edges.map((edge, idx) => {
          const isHot = highlightedEdges.has(edge.id);
          const packetColor = idx % 2 === 0 ? accent : secondary;
          const duration = isHot ? '1.35s' : '3.2s';

          return (
            <g key={edge.id}>
              {/* Base conduit */}
              <path
                d={edge.d}
                fill="none"
                stroke={isHot ? accent : 'rgba(255,255,255,0.12)'}
                strokeWidth={isHot ? 2.2 : 1.2}
                strokeOpacity={isHot ? 0.85 : 0.7}
                className="transition-all duration-300"
              />

              {/* Subtle dashed flow track */}
              <path
                d={edge.d}
                fill="none"
                stroke={packetColor}
                strokeWidth={1}
                strokeDasharray="3 8"
                strokeOpacity={isHot ? 0.6 : 0.22}
              />

              {/* Primary travelling light packet */}
              <circle
                key={`${edge.id}-p1-${pulseKey}`}
                r={isHot ? 4.2 : 2.6}
                fill={packetColor}
                filter={isHot ? `url(#${filterId})` : undefined}
                opacity={isHot ? 1 : 0.65}
              >
                <animateMotion
                  dur={duration}
                  repeatCount="indefinite"
                  begin={`${idx * 0.22}s`}
                  path={edge.d}
                />
              </circle>

              {/* Secondary burst packet when active */}
              {isHot && (
                <circle
                  key={`${edge.id}-p2-${pulseKey}`}
                  r={2.8}
                  fill="#F3F2EE"
                  filter={`url(#${filterId})`}
                  opacity={0.9}
                >
                  <animateMotion
                    dur={duration}
                    repeatCount="indefinite"
                    begin={`${0.68 + idx * 0.16}s`}
                    path={edge.d}
                  />
                </circle>
              )}
            </g>
          );
        })}

        {/* Interactive Hardware Nodes */}
        {nodeCards.map((node) => {
          const isSelected = activeNodeId === node.id;
          const isHub = node.kind === 'hub';
          const boxW = isHub ? 132 : 126;
          const boxH = isHub ? 58 : 52;
          const rx = node.x - boxW / 2;
          const ry = node.y - boxH / 2;

          return (
            <g
              key={node.id}
              onClick={(e) => {
                e.stopPropagation();
                onSelectNode(node);
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  onSelectNode(node);
                }
              }}
              role="button"
              tabIndex={0}
              aria-label={`${node.label}: ${node.sublabel}`}
              className="cursor-pointer outline-none group"
            >
              {/* Outer selection halo */}
              {isSelected && (
                <rect
                  x={rx - 4}
                  y={ry - 4}
                  width={boxW + 8}
                  height={boxH + 8}
                  rx={6}
                  fill="none"
                  stroke={accent}
                  strokeWidth={1.2}
                  strokeOpacity={0.6}
                />
              )}

              {/* Card chassis */}
              <rect
                x={rx}
                y={ry}
                width={boxW}
                height={boxH}
                rx={4}
                fill={
                  isSelected
                    ? side === 'day'
                      ? 'rgba(20, 29, 48, 0.94)'
                      : 'rgba(34, 24, 18, 0.94)'
                    : 'rgba(13, 15, 19, 0.88)'
                }
                stroke={
                  isSelected
                    ? accent
                    : isHub
                      ? side === 'day'
                        ? 'rgba(107,140,255,0.48)'
                        : 'rgba(201,122,70,0.52)'
                      : 'rgba(255,255,255,0.14)'
                }
                strokeWidth={isSelected ? 1.5 : 1}
                className="transition-all duration-200 group-hover:stroke-white/45"
              />

              {/* Top accent bar */}
              <rect
                x={rx + 1}
                y={ry + 1}
                width={boxW - 2}
                height={2.2}
                rx={1}
                fill={isSelected || isHub ? accent : 'rgba(255,255,255,0.12)'}
              />

              {/* Live status dot */}
              <circle
                cx={rx + 12}
                cy={ry + 17}
                r={2.6}
                fill={isSelected ? secondary : accent}
                opacity={isSelected || isExpanded ? 1 : 0.7}
              />

              {/* Metric chip */}
              <text
                x={rx + boxW - 10}
                y={ry + 19}
                textAnchor="end"
                fill={isSelected ? secondary : 'rgba(235,235,230,0.45)'}
                fontSize="7.5"
                fontFamily="var(--font-mono), ui-monospace, monospace"
                letterSpacing="0.12em"
              >
                {node.metric}
              </text>

              {/* Node title */}
              <text
                x={rx + 12}
                y={ry + (isHub ? 36 : 33)}
                fill="#F3F2EE"
                fontSize={isHub ? '11' : '10.4'}
                fontWeight="600"
                fontFamily="var(--font-sans), system-ui, sans-serif"
              >
                {node.label}
              </text>

              {/* Node sublabel */}
              <text
                x={rx + 12}
                y={ry + (isHub ? 49 : 45)}
                fill="rgba(235,235,230,0.55)"
                fontSize="7.2"
                fontFamily="var(--font-mono), ui-monospace, monospace"
                letterSpacing="0.1em"
              >
                {node.sublabel}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}
