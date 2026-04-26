import { useState, useEffect } from "react";
import {
  X, AlertTriangle, CheckCircle2, Info, Shield, Fingerprint,
  Loader2, Lock, UserCircle, Wrench, ShieldAlert, FileText, Send,
  PenLine,
} from "lucide-react";
import type { CarWithHistory, EventType, PanelId, PanelCondition, UnrecordedPartFlag } from "@/lib/types";
import { EVENT_LABELS, PANEL_LABELS, PANEL_CONDITION_LABELS } from "@/lib/types";
import { format } from "date-fns";
import { tr } from "date-fns/locale";

export interface EventPreviewData {
  eventType: EventType;
  mileage: number;
  description: string;
  panelUpdates: Partial<Record<PanelId, PanelCondition>>;
  employeeName: string;
  employeeBadge: string;
  showEmployeeForm: boolean;
  unrecordedParts: UnrecordedPartFlag[];
  isExpertiz: boolean;
  fileName: string | null;
  recorderLabel: string;
  recorderAddress: string;
  car: CarWithHistory;
}

interface ValidationIssue {
  type: "error" | "warning" | "info";
  message: string;
}

function validateEvent(data: EventPreviewData): ValidationIssue[] {
  const issues: ValidationIssue[] = [];
  const { car, eventType, mileage, description, employeeName, employeeBadge, showEmployeeForm } = data;

  if (description.trim().length < 20) {
    issues.push({ type: "warning", message: "Açıklama 20 karakterden kısa; daha detaylı bir açıklama eklenmesi önerilir." });
  }

  const kmJump = mileage - car.currentMileage;
  if (kmJump > 50000) {
    issues.push({ type: "warning", message: `Kilometre artışı olağandışı yüksek (${kmJump.toLocaleString("tr-TR")} km). Değeri doğrulayın.` });
  }

  const thirtyDaysAgo = Date.now() - 30 * 24 * 60 * 60 * 1000;
  const recentSame = car.history.filter((e) => e.eventType === eventType && e.timestamp > thirtyDaysAgo);
  if (recentSame.length > 0) {
    issues.push({ type: "warning", message: `Son 30 gün içinde aynı türde olay zaten kayıtlı. Tekrar girilmesinin nedeni olduğundan emin olun.` });
  }

  if (eventType === "INSPECTION") {
    const halfYearAgo = Date.now() - 180 * 24 * 60 * 60 * 1000;
    const recentInspection = car.history.find((e) => e.eventType === "INSPECTION" && e.timestamp > halfYearAgo);
    if (recentInspection) {
      issues.push({ type: "info", message: "Bu araç son 6 ay içinde fenni muayeneden geçmiş. Erken muayene nedeni olduğundan emin olun." });
    }
  }

  if (showEmployeeForm && !employeeName.trim()) {
    issues.push({ type: "error", message: "TÜVtürk ve ekspertiz kayıtları için yetkili personel adı zorunludur." });
  }

  if (showEmployeeForm && !employeeBadge.trim()) {
    issues.push({ type: "error", message: "Sicil / lisans numarası zorunludur; bu alan denetim kaydına işlenir." });
  }

  if (showEmployeeForm && employeeName.trim().split(" ").length < 2) {
    issues.push({ type: "warning", message: "Ad ve soyad tam olarak girilmeli (örn: Ahmet Yılmaz)." });
  }

  return issues;
}

function mockDataHash(data: EventPreviewData): string {
  const payload = `${data.eventType}|${data.mileage}|${data.description}|${data.employeeBadge}|${data.car.tokenId}`;
  let h = 5381;
  for (let i = 0; i < payload.length; i++) {
    h = ((h << 5) + h + payload.charCodeAt(i)) >>> 0;
  }
  const seed = h.toString(16).padStart(8, "0");
  const chars = "0123456789abcdef";
  let hash = "0x";
  for (let i = 0; i < 64; i++) {
    hash += chars[(parseInt(seed[i % 8], 16) + i * 7 + payload.charCodeAt(i % payload.length)) % 16];
  }
  return hash;
}

const SIGNING_STEPS = [
  "Veri bütünlüğü doğrulanıyor…",
  "Dijital imza oluşturuluyor…",
  "Blockchain'e gönderiliyor…",
] as const;

interface Props {
  open: boolean;
  data: EventPreviewData | null;
  onEdit: () => void;
  onConfirm: () => Promise<void>;
}

export function EventPreviewModal({ open, data, onEdit, onConfirm }: Props) {
  const [signingStep, setSigningStep] = useState<number | null>(null);

  useEffect(() => {
    if (!open) setSigningStep(null);
  }, [open]);

  if (!open || !data) return null;

  const issues = validateEvent(data);
  const errors = issues.filter((i) => i.type === "error");
  const warnings = issues.filter((i) => i.type === "warning");
  const infos = issues.filter((i) => i.type === "info");
  const hasBlocker = errors.length > 0;
  const isSigning = signingStep !== null;
  const dataHash = mockDataHash(data);
  const panelEntries = Object.entries(data.panelUpdates) as [PanelId, PanelCondition][];

  const handleConfirm = async () => {
    if (hasBlocker || isSigning) return;
    for (let step = 0; step < SIGNING_STEPS.length; step++) {
      setSigningStep(step);
      await new Promise((r) => setTimeout(r, step === 1 ? 1000 : 700));
    }
    await onConfirm();
    setSigningStep(null);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm"
      onClick={isSigning ? undefined : onEdit}
    >
      <div
        className="relative w-full max-w-xl max-h-[92vh] overflow-y-auto rounded-2xl border border-border/60 bg-background/97 backdrop-blur-xl shadow-elevated animate-fade-up"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="sticky top-0 z-10 flex items-center justify-between gap-3 rounded-t-2xl border-b border-border/50 bg-background/95 backdrop-blur-xl px-6 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary/15 ring-1 ring-primary/30">
              <Shield className="h-4 w-4 text-primary-glow" />
            </div>
            <div>
              <h2 className="font-display text-base font-bold">Ön İzleme & Doğrulama</h2>
              <p className="text-[10px] text-muted-foreground">Blockchain'e gönderilmeden önce inceleyin</p>
            </div>
          </div>
          {!isSigning && (
            <button onClick={onEdit} className="rounded-lg p-1.5 text-muted-foreground hover:text-foreground hover:bg-secondary/50 transition">
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        <div className="px-6 py-5 space-y-5">

          {/* Doğrulama Sonuçları */}
          {issues.length > 0 && (
            <div className="space-y-2">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                <Fingerprint className="h-3.5 w-3.5" />
                Otomatik Doğrulama
                {errors.length > 0 && (
                  <span className="ml-auto text-destructive font-bold">{errors.length} hata</span>
                )}
                {warnings.length > 0 && (
                  <span className={`${errors.length ? "" : "ml-auto"} text-warning font-bold`}>{warnings.length} uyarı</span>
                )}
              </p>

              {errors.map((issue, i) => (
                <div key={i} className="flex items-start gap-2.5 rounded-lg bg-destructive/10 ring-1 ring-destructive/30 px-3 py-2.5">
                  <AlertTriangle className="h-4 w-4 text-destructive shrink-0 mt-0.5" />
                  <p className="text-xs text-destructive">{issue.message}</p>
                </div>
              ))}
              {warnings.map((issue, i) => (
                <div key={i} className="flex items-start gap-2.5 rounded-lg bg-warning/10 ring-1 ring-warning/30 px-3 py-2.5">
                  <AlertTriangle className="h-4 w-4 text-warning shrink-0 mt-0.5" />
                  <p className="text-xs text-warning">{issue.message}</p>
                </div>
              ))}
              {infos.map((issue, i) => (
                <div key={i} className="flex items-start gap-2.5 rounded-lg bg-primary/8 ring-1 ring-primary/20 px-3 py-2.5">
                  <Info className="h-4 w-4 text-primary-glow shrink-0 mt-0.5" />
                  <p className="text-xs text-foreground/70">{issue.message}</p>
                </div>
              ))}
            </div>
          )}

          {issues.length === 0 && (
            <div className="flex items-center gap-2.5 rounded-lg bg-success/10 ring-1 ring-success/30 px-3 py-2.5">
              <CheckCircle2 className="h-4 w-4 text-success shrink-0" />
              <p className="text-xs text-success font-medium">Tüm doğrulama kontrolleri başarıyla geçildi.</p>
            </div>
          )}

          <div className="h-px bg-border/40" />

          {/* Araç & Olay Özeti */}
          <div className="space-y-3">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">Olay Özeti</p>

            <div className="rounded-xl bg-surface/50 ring-1 ring-border/50 divide-y divide-border/30">
              <Row label="Araç" value={`${data.car.brand} ${data.car.model} (${data.car.year}) · #${data.car.tokenId}`} />
              <Row label="Plaka" value={data.car.plateNumber} mono />
              <Row label="Olay Türü" value={EVENT_LABELS[data.eventType]} highlight />
              <Row label="Kilometre" value={`${data.mileage.toLocaleString("tr-TR")} km`} />
              <Row label="Tarih / Saat" value={format(new Date(), "d MMM yyyy HH:mm", { locale: tr })} />
              <Row label="Kaydeden Kurum" value={data.recorderLabel} />
              <Row label="Cüzdan" value={`${data.recorderAddress.slice(0, 10)}…${data.recorderAddress.slice(-6)}`} mono />
              {data.fileName && <Row label="Belge" value={data.fileName} />}
            </div>

            <div className="rounded-xl bg-surface/50 ring-1 ring-border/50 p-3">
              <p className="text-[10px] text-muted-foreground uppercase tracking-wider mb-1">Açıklama</p>
              <p className="text-sm text-foreground/90 leading-relaxed">{data.description.trim() || <span className="italic text-muted-foreground">—</span>}</p>
            </div>
          </div>

          {/* Panel Değişiklikleri */}
          {panelEntries.length > 0 && (
            <div className="space-y-2">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                <Wrench className="h-3.5 w-3.5" />
                Panel Değişiklikleri ({panelEntries.length})
              </p>
              <div className="rounded-xl bg-surface/50 ring-1 ring-border/50 divide-y divide-border/30">
                {panelEntries.map(([pid, cond]) => (
                  <Row key={pid} label={PANEL_LABELS[pid]} value={PANEL_CONDITION_LABELS[cond]} />
                ))}
              </div>
            </div>
          )}

          {/* Yetkili Personel */}
          {data.showEmployeeForm && (
            <div className="space-y-2">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                <UserCircle className="h-3.5 w-3.5" />
                Yetkili Personel
                <span className="ml-1 text-[9px] font-normal text-muted-foreground/60 normal-case tracking-normal">(denetim kaydı — vatandaştan gizli)</span>
              </p>
              <div className="rounded-xl bg-surface/50 ring-1 ring-border/50 divide-y divide-border/30">
                <Row
                  label="Ad Soyad"
                  value={data.employeeName.trim() || "—"}
                  missing={!data.employeeName.trim()}
                />
                <Row
                  label={data.isExpertiz ? "Lisans No" : "Sicil No"}
                  value={data.employeeBadge.trim() || "—"}
                  mono
                  missing={!data.employeeBadge.trim()}
                />
              </div>
            </div>
          )}

          {/* Kayıt Dışı Tespitler */}
          {data.unrecordedParts.length > 0 && (
            <div className="space-y-2">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-orange-400 flex items-center gap-1.5">
                <ShieldAlert className="h-3.5 w-3.5" />
                Kayıt Dışı İşlem Tespitleri ({data.unrecordedParts.length})
              </p>
              <div className="space-y-1.5">
                {data.unrecordedParts.map((part, i) => (
                  <div key={i} className="rounded-lg bg-orange-500/8 ring-1 ring-orange-500/25 px-3 py-2.5 text-xs">
                    <span className="font-semibold text-orange-300">{PANEL_LABELS[part.partId]}</span>
                    <span className={`ml-2 inline-flex items-center rounded-full px-1.5 py-0.5 text-[9px] font-bold ring-1 ${
                      part.severity === "high" ? "text-destructive bg-destructive/10 ring-destructive/30"
                      : part.severity === "medium" ? "text-orange-400 bg-orange-400/10 ring-orange-400/30"
                      : "text-warning bg-warning/10 ring-warning/30"
                    }`}>
                      {part.severity === "high" ? "Yüksek" : part.severity === "medium" ? "Orta" : "Düşük"}
                    </span>
                    <p className="mt-1 text-muted-foreground">{part.note}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Veri Hash */}
          <div className="rounded-xl bg-surface/40 ring-1 ring-border/40 p-4 space-y-2">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
              <Lock className="h-3.5 w-3.5 text-success" />
              Veri Bütünlük Hash'i
            </p>
            <p className="font-mono text-[10px] text-success/80 break-all leading-relaxed">{dataHash}</p>
            <p className="text-[10px] text-muted-foreground/60">
              Bu hash, girilen tüm verilerin bir özetidir. Onaylandıktan sonra değişirse blockchain tarafından reddedilir.
            </p>
          </div>

          {/* İmzalama Animasyonu */}
          {isSigning && (
            <div className="rounded-xl bg-primary/8 ring-1 ring-primary/25 p-4 space-y-3 animate-fade-up">
              {SIGNING_STEPS.map((step, i) => (
                <div key={i} className="flex items-center gap-3 text-sm">
                  {i < signingStep! ? (
                    <CheckCircle2 className="h-4 w-4 text-success shrink-0" />
                  ) : i === signingStep ? (
                    <Loader2 className="h-4 w-4 text-primary-glow shrink-0 animate-spin" />
                  ) : (
                    <div className="h-4 w-4 rounded-full border border-border/50 shrink-0" />
                  )}
                  <span className={i <= signingStep! ? "text-foreground" : "text-muted-foreground/50"}>{step}</span>
                </div>
              ))}
            </div>
          )}

          {/* Action Buttons */}
          <div className="flex gap-3 pt-1">
            <button
              type="button"
              onClick={onEdit}
              disabled={isSigning}
              className="flex-1 inline-flex items-center justify-center gap-2 rounded-xl border border-border/60 bg-secondary/40 hover:bg-secondary/70 px-4 py-3 text-sm font-semibold transition disabled:opacity-40"
            >
              <PenLine className="h-4 w-4" />
              Düzenle
            </button>

            <button
              type="button"
              onClick={handleConfirm}
              disabled={hasBlocker || isSigning}
              className="flex-[2] inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-primary to-primary-glow px-4 py-3 text-sm font-semibold text-primary-foreground hover:opacity-90 transition glow-primary disabled:opacity-40 disabled:cursor-not-allowed"
            >
              {isSigning ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  İşleniyor…
                </>
              ) : hasBlocker ? (
                <>
                  <AlertTriangle className="h-4 w-4" />
                  Hataları Düzeltin
                </>
              ) : (
                <>
                  <Send className="h-4 w-4" />
                  Onayla & Yayınla
                </>
              )}
            </button>
          </div>

          {hasBlocker && !isSigning && (
            <p className="text-center text-xs text-destructive">
              Kırmızı hatalar giderilmeden kayıt onaylanamaz.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}

function Row({
  label,
  value,
  mono,
  highlight,
  missing,
}: {
  label: string;
  value: string;
  mono?: boolean;
  highlight?: boolean;
  missing?: boolean;
}) {
  return (
    <div className="flex items-center justify-between gap-4 px-3 py-2.5">
      <span className="text-[11px] text-muted-foreground shrink-0">{label}</span>
      <span
        className={`text-xs text-right truncate max-w-[60%] ${
          missing
            ? "text-destructive font-semibold"
            : highlight
            ? "text-primary-glow font-semibold"
            : mono
            ? "font-mono text-[11px] text-foreground/80"
            : "text-foreground/90"
        }`}
      >
        {value}
      </span>
    </div>
  );
}
