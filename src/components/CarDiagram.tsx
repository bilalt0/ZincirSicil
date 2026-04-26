import { useState, useRef } from "react";
import type { PanelId, PanelStatus, PanelCondition } from "@/lib/types";
import {
  PANEL_LABELS,
  PANEL_CONDITION_LABELS,
  PANEL_CONDITION_COLORS,
  createDefaultPanelStatus,
} from "@/lib/types";

export interface CarDiagramProps {
  panelStatus?: PanelStatus;
  editable?: boolean;
  onPanelClick?: (panelId: PanelId) => void;
  pendingUpdates?: Partial<Record<PanelId, PanelCondition>>;
}

interface TooltipState {
  panelId: PanelId;
  x: number;
  y: number;
}

// ─── SVG Panel Definitions (top-down sedan, 240×520) ─────────────────────────
const PANELS: { id: PanelId; shape: React.ReactElement }[] = [
  // Ön tampon
  {
    id: "on_tampon",
    shape: <rect x="64" y="10" width="112" height="34" rx="10" ry="10" />,
  },
  // Ön kaput
  {
    id: "on_kaput",
    shape: <rect x="48" y="44" width="144" height="125" rx="4" />,
  },
  // Sol ön çamurluk
  {
    id: "sol_on_camurluk",
    shape: (
      <path d="M20,54 Q20,44 30,44 L48,44 L48,169 L20,169 Q20,155 20,140 Q30,130 30,110 Q20,90 20,70 Z" />
    ),
  },
  // Sağ ön çamurluk
  {
    id: "sag_on_camurluk",
    shape: (
      <path d="M220,54 Q220,44 210,44 L192,44 L192,169 L220,169 Q220,155 220,140 Q210,130 210,110 Q220,90 220,70 Z" />
    ),
  },
  // Tavan (cabin center)
  {
    id: "tavan",
    shape: <rect x="48" y="169" width="144" height="162" rx="2" />,
  },
  // Sol ön kapı
  {
    id: "sol_on_kapi",
    shape: <rect x="20" y="172" width="28" height="76" rx="2" />,
  },
  // Sağ ön kapı
  {
    id: "sag_on_kapi",
    shape: <rect x="192" y="172" width="28" height="76" rx="2" />,
  },
  // Sol arka kapı
  {
    id: "sol_arka_kapi",
    shape: <rect x="20" y="252" width="28" height="76" rx="2" />,
  },
  // Sağ arka kapı
  {
    id: "sag_arka_kapi",
    shape: <rect x="192" y="252" width="28" height="76" rx="2" />,
  },
  // Sol arka çamurluk
  {
    id: "sol_arka_camurluk",
    shape: (
      <path d="M20,328 L48,328 L48,445 L30,445 Q20,445 20,435 Q20,415 20,395 Q30,378 30,360 Q20,348 20,340 Z" />
    ),
  },
  // Sağ arka çamurluk
  {
    id: "sag_arka_camurluk",
    shape: (
      <path d="M220,328 L192,328 L192,445 L210,445 Q220,445 220,435 Q220,415 220,395 Q210,378 210,360 Q220,348 220,340 Z" />
    ),
  },
  // Bagaj
  {
    id: "bagaj",
    shape: <rect x="48" y="331" width="144" height="114" rx="4" />,
  },
  // Arka tampon
  {
    id: "arka_tampon",
    shape: <rect x="64" y="445" width="112" height="34" rx="10" ry="10" />,
  },
];

// ─── Condition → fill color ───────────────────────────────────────────────────
function getPanelFill(
  condition: PanelCondition,
  isPending: boolean,
  isHovered: boolean
): string {
  const base = PANEL_CONDITION_COLORS[condition];
  if (isPending) return PANEL_CONDITION_COLORS.replaced;
  return base;
}

function getPanelOpacity(condition: PanelCondition, isHovered: boolean): number {
  if (isHovered) return 0.85;
  return 0.55;
}

// ─── Component ────────────────────────────────────────────────────────────────
export function CarDiagram({
  panelStatus,
  editable = false,
  onPanelClick,
  pendingUpdates = {},
}: CarDiagramProps) {
  const status = panelStatus ?? createDefaultPanelStatus();
  const [tooltip, setTooltip] = useState<TooltipState | null>(null);
  const [hovered, setHovered] = useState<PanelId | null>(null);
  const svgRef = useRef<SVGSVGElement>(null);

  const handleMouseMove = (e: React.MouseEvent<SVGElement>, panelId: PanelId) => {
    const rect = svgRef.current?.getBoundingClientRect();
    if (!rect) return;
    setTooltip({
      panelId,
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
    });
    setHovered(panelId);
  };

  const handleMouseLeave = () => {
    setTooltip(null);
    setHovered(null);
  };

  const handleClick = (panelId: PanelId) => {
    if (editable && onPanelClick) onPanelClick(panelId);
  };

  return (
    <div className="relative select-none">
      {/* Legend */}
      <div className="flex flex-wrap gap-3 mb-3 text-[11px]">
        {(["original", "painted", "replaced", "damaged"] as PanelCondition[]).map((c) => (
          <span key={c} className="flex items-center gap-1.5">
            <span
              className="inline-block h-3 w-3 rounded-sm ring-1 ring-border/50"
              style={{ background: PANEL_CONDITION_COLORS[c] }}
            />
            {PANEL_CONDITION_LABELS[c]}
          </span>
        ))}
        {editable && (
          <span className="ml-auto text-primary-glow text-[10px] flex items-center gap-1">
            ✏️ Panele tıkla → düzenle
          </span>
        )}
      </div>

      {/* SVG Diagram */}
      <div className="relative flex justify-center">
        <svg
          ref={svgRef}
          viewBox="0 0 240 490"
          width="200"
          height="408"
          className="overflow-visible"
          style={{ filter: "drop-shadow(0 2px 8px rgba(0,0,0,0.4))" }}
        >
          {/* Car body outline */}
          <rect
            x="18" y="8" width="204" height="474"
            rx="16" ry="16"
            fill="none"
            stroke="rgba(255,255,255,0.08)"
            strokeWidth="1"
          />

          {/* Windshield areas (decorative) */}
          <rect x="52" y="169" width="136" height="16" rx="2" fill="rgba(120,180,255,0.15)" />
          <rect x="52" y="320" width="136" height="11" rx="2" fill="rgba(120,180,255,0.12)" />

          {/* Door gap lines */}
          <line x1="48" y1="248" x2="192" y2="248" stroke="rgba(255,255,255,0.08)" strokeWidth="1" />
          <line x1="20" y1="248" x2="48" y2="248" stroke="rgba(255,255,255,0.08)" strokeWidth="1" />
          <line x1="192" y1="248" x2="220" y2="248" stroke="rgba(255,255,255,0.08)" strokeWidth="1" />

          {/* Render panels */}
          {PANELS.map(({ id, shape }) => {
            const panelData = status[id];
            const condition: PanelCondition = panelData?.condition ?? "original";
            const isPending = id in pendingUpdates;
            const isHovered = hovered === id;
            const fillColor = isPending
              ? PANEL_CONDITION_COLORS[pendingUpdates[id]!]
              : PANEL_CONDITION_COLORS[condition];
            const opacity = getPanelOpacity(condition, isHovered);

            return (
              <g
                key={id}
                style={{
                  cursor: editable ? "pointer" : "default",
                  transition: "opacity 0.15s",
                }}
                onMouseMove={(e) => handleMouseMove(e, id)}
                onMouseLeave={handleMouseLeave}
                onClick={() => handleClick(id)}
              >
                {/* Filled panel */}
                {React.cloneElement(shape as React.ReactElement<any>, {
                  fill: fillColor,
                  fillOpacity: isHovered ? 0.9 : 0.6,
                  stroke: isPending
                    ? "#fff"
                    : isHovered
                    ? "#fff"
                    : "rgba(255,255,255,0.2)",
                  strokeWidth: isPending ? 2.5 : isHovered ? 1.5 : 0.8,
                  strokeDasharray: isPending ? "4 2" : undefined,
                })}
              </g>
            );
          })}

          {/* Direction indicator */}
          <text x="120" y="6" textAnchor="middle" fontSize="7" fill="rgba(255,255,255,0.4)" fontFamily="system-ui">ÖN</text>
          <text x="120" y="488" textAnchor="middle" fontSize="7" fill="rgba(255,255,255,0.4)" fontFamily="system-ui">ARKA</text>
        </svg>

        {/* Tooltip */}
        {tooltip && (
          <PanelTooltip
            panelId={tooltip.panelId}
            x={tooltip.x}
            y={tooltip.y}
            status={status}
            pendingCondition={pendingUpdates[tooltip.panelId]}
          />
        )}
      </div>

      {/* Pending updates summary */}
      {Object.keys(pendingUpdates).length > 0 && (
        <div className="mt-3 rounded-lg bg-warning/10 ring-1 ring-warning/30 px-3 py-2 text-[11px] text-warning">
          ⚠️ {Object.keys(pendingUpdates).length} panel güncellemesi bu kayıtla birlikte blockchain'e yazılacak
        </div>
      )}
    </div>
  );
}

// ─── Tooltip ──────────────────────────────────────────────────────────────────
function PanelTooltip({
  panelId,
  x,
  y,
  status,
  pendingCondition,
}: {
  panelId: PanelId;
  x: number;
  y: number;
  status: PanelStatus;
  pendingCondition?: PanelCondition;
}) {
  const data = status[panelId];
  const effectiveCondition = pendingCondition ?? data?.condition ?? "original";
  const color = PANEL_CONDITION_COLORS[effectiveCondition];

  // Position tooltip so it doesn't go off-screen
  const offsetX = x > 160 ? -10 : 14;
  const offsetY = y > 300 ? -120 : 10;

  return (
    <div
      className="pointer-events-none absolute z-50 w-48 rounded-xl glass border border-border/60 p-3 shadow-elevated text-[11px] leading-relaxed"
      style={{ left: x + offsetX, top: y + offsetY }}
    >
      <div className="flex items-center gap-2 mb-1.5">
        <span
          className="h-3 w-3 rounded-sm ring-1 ring-white/20 shrink-0"
          style={{ background: color }}
        />
        <span className="font-semibold text-foreground">{PANEL_LABELS[panelId]}</span>
      </div>
      <div className="space-y-0.5 text-muted-foreground">
        <div>
          Durum:{" "}
          <span style={{ color }} className="font-medium">
            {pendingCondition ? "⏳ " : ""}
            {PANEL_CONDITION_LABELS[effectiveCondition]}
            {pendingCondition && " (beklemede)"}
          </span>
        </div>
        {data?.lastEvent && !pendingCondition && (
          <>
            <div>Tarih: {data.lastEvent.date}</div>
            <div>Kaydeden: {data.lastEvent.recordedBy}</div>
            <div className="mt-1 text-foreground/70 italic">{data.lastEvent.description}</div>
          </>
        )}
        {!data?.lastEvent && !pendingCondition && (
          <div className="text-success/80">✓ Fabrikadan orijinal</div>
        )}
      </div>
    </div>
  );
}

// React import for cloneElement
import React from "react";
