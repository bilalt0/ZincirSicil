import { useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  FileSearch,
  Sparkles,
  UserCheck,
  Wrench,
  Cog,
  Lock,
  Copy,
  Check,
  ExternalLink,
  ShieldAlert,
  UserCircle,
  Eye,
  EyeOff,
} from "lucide-react";
import type { CarEvent, EventType } from "@/lib/types";
import { EVENT_LABELS, EVENT_TONES, PANEL_LABELS } from "@/lib/types";
import { format } from "date-fns";
import { tr } from "date-fns/locale";
import { shortAddr, shortHash } from "@/lib/mock-chain";
import { useWallet } from "@/lib/wallet-store";
import { canViewEmployeeInfo, maskEmployeeName } from "@/lib/auth";

const ICON_MAP: Record<EventType, React.ComponentType<{ className?: string }>> = {
  MINT: Sparkles,
  INSPECTION: CheckCircle2,
  ACCIDENT: AlertTriangle,
  PART_CHANGE: Wrench,
  SERVICE: Cog,
  OWNER_CHANGE: UserCheck,
  EXPERTISE: FileSearch,
};

const TONE_CLASSES: Record<string, { bg: string; ring: string; text: string }> = {
  primary: { bg: "bg-primary/15", ring: "ring-primary/40", text: "text-primary-glow" },
  success: { bg: "bg-success/15", ring: "ring-success/40", text: "text-success" },
  warning: { bg: "bg-warning/15", ring: "ring-warning/40", text: "text-warning" },
  destructive: { bg: "bg-destructive/15", ring: "ring-destructive/40", text: "text-destructive" },
  accent: { bg: "bg-accent/15", ring: "ring-accent/40", text: "text-accent" },
};

const SEVERITY_LABELS = { low: "Düşük", medium: "Orta", high: "Yüksek" } as const;
const SEVERITY_COLORS = {
  low: "text-warning bg-warning/10 ring-warning/30",
  medium: "text-orange-400 bg-orange-400/10 ring-orange-400/30",
  high: "text-destructive bg-destructive/10 ring-destructive/30",
} as const;

interface TimelineProps {
  events: CarEvent[];
  compact?: boolean;
}

export function Timeline({ events, compact = false }: TimelineProps) {
  const { wallet } = useWallet();
  const role = wallet?.role ?? "citizen";
  const showEmployeeInfo = canViewEmployeeInfo(role);

  if (events.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-border p-8 text-center text-muted-foreground">
        Henüz kayıtlı olay yok.
      </div>
    );
  }

  // Newest first for display
  const sorted = [...events].sort((a, b) => b.timestamp - a.timestamp);

  return (
    <div className="relative">
      <div className="absolute left-[19px] top-3 bottom-3 w-px timeline-line" />
      <ul className="space-y-4">
        {sorted.map((evt, idx) => (
          <TimelineItem key={evt.id} evt={evt} idx={idx} compact={compact} showEmployeeInfo={showEmployeeInfo} />
        ))}
      </ul>
    </div>
  );
}

function CopyButton({ text, label }: { text: string; label: string }) {
  const [copied, setCopied] = useState(false);
  const handleCopy = () => {
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };
  return (
    <button
      onClick={handleCopy}
      className="inline-flex items-center gap-1 font-mono hover:text-foreground transition group"
      title={`${label} kopyala: ${text}`}
    >
      {copied ? (
        <Check className="h-3 w-3 text-success" />
      ) : (
        <Copy className="h-3 w-3 opacity-0 group-hover:opacity-100 transition-opacity" />
      )}
      <span>{shortHash(text)}</span>
    </button>
  );
}

function TimelineItem({
  evt,
  idx,
  compact,
  showEmployeeInfo,
}: {
  evt: CarEvent;
  idx: number;
  compact: boolean;
  showEmployeeInfo: boolean;
}) {
  const [expanded, setExpanded] = useState(false);
  const [employeeExpanded, setEmployeeExpanded] = useState(false);
  const Icon = ICON_MAP[evt.eventType];
  const tone = TONE_CLASSES[EVENT_TONES[evt.eventType]];
  const hasUnrecorded = evt.unrecordedParts && evt.unrecordedParts.length > 0;

  // Generate a deterministic mock block number from timestamp
  const mockBlockNumber = Math.floor(evt.timestamp / 1000) - 1700000000 + 50000000;

  // Employee name display: full for authorized, masked for citizen
  const employeeDisplayName = evt.employeeInfo
    ? showEmployeeInfo
      ? evt.employeeInfo.fullName
      : maskEmployeeName(evt.employeeInfo.fullName)
    : null;

  return (
    <li
      className="relative pl-12 animate-fade-up"
      style={{ animationDelay: `${idx * 70}ms` }}
    >
      <div
        className={`absolute left-0 top-1 flex h-10 w-10 items-center justify-center rounded-full ${tone.bg} ring-2 ${tone.ring} backdrop-blur`}
      >
        <Icon className={`h-5 w-5 ${tone.text}`} />
      </div>

      <div
        className={`gradient-card rounded-xl p-4 shadow-card transition hover:shadow-elevated ${
          evt.eventType === "ACCIDENT" ? "ring-1 ring-destructive/30" : ""
        } ${hasUnrecorded ? "ring-1 ring-orange-500/40" : ""}`}
      >
        {/* Header row */}
        <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
          <div className="flex items-center gap-2">
            <span className="font-display text-sm font-semibold">
              {EVENT_LABELS[evt.eventType]}
            </span>
            <span className="text-xs text-muted-foreground">
              • {evt.mileage.toLocaleString("tr-TR")} km
            </span>
          </div>
          <div className="flex items-center gap-2 flex-wrap">
            {/* Kayıt dışı parça uyarı rozeti */}
            {hasUnrecorded && (
              <span className="inline-flex items-center gap-1 rounded-full bg-orange-500/10 px-2 py-0.5 text-[10px] font-medium text-orange-400 ring-1 ring-orange-500/30">
                <ShieldAlert className="h-2.5 w-2.5" />
                Kayıt Dışı Tespit
              </span>
            )}
            {/* Immutable badge */}
            <span className="inline-flex items-center gap-1 rounded-full bg-success/10 px-2 py-0.5 text-[10px] font-medium text-success ring-1 ring-success/30">
              <Lock className="h-2.5 w-2.5" />
              Değiştirilemez
            </span>
            <time className="text-xs text-muted-foreground tabular-nums">
              {format(new Date(evt.timestamp), "d MMM yyyy", { locale: tr })}
            </time>
          </div>
        </div>

        {/* Description */}
        {!compact && (
          <p className="text-sm text-foreground/85 leading-relaxed">{evt.description}</p>
        )}

        {/* Kayıt dışı parçalar uyarı paneli */}
        {!compact && hasUnrecorded && (
          <div className="mt-3 rounded-lg bg-orange-500/8 ring-1 ring-orange-500/25 p-3 space-y-2">
            <div className="flex items-center gap-1.5 text-[11px] font-semibold text-orange-400">
              <ShieldAlert className="h-3.5 w-3.5" />
              Ekspertizci Tarafından Tespit: Kayıt Dışı İşlem Şüphesi
            </div>
            {evt.unrecordedParts!.map((part, i) => (
              <div key={i} className="flex items-start gap-2 text-[11px]">
                <span className={`shrink-0 mt-0.5 inline-flex items-center rounded-full px-1.5 py-0.5 text-[9px] font-semibold ring-1 ${SEVERITY_COLORS[part.severity]}`}>
                  {SEVERITY_LABELS[part.severity]}
                </span>
                <div>
                  <span className="font-medium text-foreground/90">{PANEL_LABELS[part.partId]}</span>
                  {" — "}
                  <span className="text-muted-foreground">{part.note}</span>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* On-chain proof summary (always visible) */}
        <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-muted-foreground">
          <span className="inline-flex items-center gap-1">
            <span className="h-1.5 w-1.5 rounded-full bg-primary" />
            {evt.recordedByLabel}
          </span>
          <span className="font-mono">{shortAddr(evt.recordedBy)}</span>
          <CopyButton text={evt.txHash} label="TX Hash" />
        </div>

        {/* Çalışan bilgisi satırı */}
        {employeeDisplayName && (
          <div className="mt-2 flex items-center gap-2 text-[11px]">
            <UserCircle className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
            {showEmployeeInfo ? (
              <button
                onClick={() => setEmployeeExpanded(!employeeExpanded)}
                className="inline-flex items-center gap-1 text-muted-foreground hover:text-foreground transition"
                title="Çalışan bilgisini göster/gizle"
              >
                {employeeExpanded ? <EyeOff className="h-3 w-3" /> : <Eye className="h-3 w-3" />}
                <span className="font-medium">{employeeDisplayName}</span>
                {evt.employeeInfo?.badgeNumber && employeeExpanded && (
                  <span className="font-mono text-[10px] text-muted-foreground/70 ml-1">
                    • {evt.employeeInfo.badgeNumber}
                  </span>
                )}
              </button>
            ) : (
              <span className="text-muted-foreground/70 font-mono" title="Gizli — yetkili personel bilgisi">
                {employeeDisplayName}
              </span>
            )}
          </div>
        )}

        {/* Expandable blockchain proof detail */}
        <button
          onClick={() => setExpanded(!expanded)}
          className="mt-2 inline-flex items-center gap-1 text-[10px] font-medium text-primary-glow hover:text-primary-glow/80 transition"
        >
          <ExternalLink className="h-3 w-3" />
          {expanded ? "Blockchain kanıtını gizle" : "Blockchain kanıtını göster"}
        </button>

        {expanded && (
          <div className="mt-2 rounded-lg bg-surface/60 ring-1 ring-border/50 p-3 space-y-2 text-[11px] animate-fade-up">
            <div className="flex items-center justify-between">
              <span className="text-muted-foreground">TX Hash</span>
              <CopyButton text={evt.txHash} label="TX Hash" />
            </div>
            <div className="flex items-center justify-between">
              <span className="text-muted-foreground">IPFS Hash</span>
              <CopyButton text={evt.ipfsHash} label="IPFS Hash" />
            </div>
            <div className="flex items-center justify-between">
              <span className="text-muted-foreground">Blok Numarası</span>
              <span className="font-mono">#{mockBlockNumber.toLocaleString("tr-TR")}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-muted-foreground">Kaydeden</span>
              <CopyButton text={evt.recordedBy} label="Adres" />
            </div>
            {showEmployeeInfo && evt.employeeInfo && (
              <>
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground">Yetkili Ad Soyad</span>
                  <span className="font-medium">{evt.employeeInfo.fullName}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground">Sicil / Lisans No</span>
                  <span className="font-mono">{evt.employeeInfo.badgeNumber}</span>
                </div>
              </>
            )}
            <div className="flex items-center justify-between">
              <span className="text-muted-foreground">Ağ</span>
              <span className="font-mono text-primary-glow">Polygon Amoy</span>
            </div>
            <a
              href={`https://amoy.polygonscan.com/tx/${evt.txHash}`}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-1 inline-flex items-center gap-1 text-primary-glow hover:underline"
            >
              <ExternalLink className="h-3 w-3" />
              Polygonscan'de doğrula →
            </a>
          </div>
        )}
      </div>
    </li>
  );
}
