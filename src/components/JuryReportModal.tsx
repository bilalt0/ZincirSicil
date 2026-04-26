import type { JuryReport } from "@/lib/ai-pricing";
import { formatTRY } from "@/lib/ai-pricing";
import { X, Shield, TrendingUp, AlertTriangle, CheckCircle2, FileText, Sparkles, ShieldAlert, BarChart3 } from "lucide-react";

interface JuryReportModalProps {
  open: boolean;
  onClose: () => void;
  report: JuryReport | null;
  loading?: boolean;
}

function gradeColor(grade: "A" | "B" | "C" | "D" | "F"): string {
  switch (grade) {
    case "A": return "text-success bg-success/15 ring-success/40";
    case "B": return "text-success/80 bg-success/10 ring-success/30";
    case "C": return "text-warning bg-warning/15 ring-warning/40";
    case "D": return "text-orange-400 bg-orange-500/15 ring-orange-500/40";
    case "F": return "text-destructive bg-destructive/15 ring-destructive/40";
  }
}

function scoreBarColor(score: number): string {
  if (score >= 80) return "bg-success";
  if (score >= 60) return "bg-warning";
  if (score >= 40) return "bg-orange-400";
  return "bg-destructive";
}

function deltaColor(delta: number): string {
  return delta >= 0 ? "text-success" : "text-destructive";
}

export function JuryReportModal({ open, onClose, report, loading }: JuryReportModalProps) {
  if (!open) return null;

  const formattedDate = report
    ? new Date(report.generatedAt).toLocaleString("tr-TR", {
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      })
    : "";

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-2xl border border-border/60 bg-background/95 backdrop-blur-xl shadow-elevated animate-fade-up"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sticky top-0 z-10 flex items-start justify-between gap-4 rounded-t-2xl border-b border-border/50 bg-background/95 backdrop-blur-xl px-6 py-4">
          <div>
            <div className="flex items-center gap-2">
              <Sparkles className="h-5 w-5 text-primary-glow" />
              <h2 className="font-display text-xl font-bold gradient-text">AI Jüri Raporu</h2>
            </div>
            {formattedDate && (
              <p className="mt-0.5 text-[11px] text-muted-foreground">Oluşturulma: {formattedDate}</p>
            )}
          </div>
          <button
            onClick={onClose}
            className="shrink-0 rounded-lg p-1.5 text-muted-foreground hover:text-foreground hover:bg-secondary/50 transition"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {loading || !report ? (
          <div className="flex flex-col items-center justify-center gap-4 py-24">
            <div className="h-10 w-10 rounded-full border-2 border-primary/30 border-t-primary animate-spin" />
            <p className="text-sm text-muted-foreground font-medium">Rapor hazırlanıyor...</p>
          </div>
        ) : (
          <div className="px-6 py-5 space-y-5">
            {report.recommendation === "GÜVENLI" && (
              <div className="flex items-center gap-3 rounded-xl bg-success/15 ring-1 ring-success/40 px-5 py-3.5">
                <CheckCircle2 className="h-6 w-6 text-success shrink-0" />
                <span className="font-display text-lg font-bold text-success">Satın Alınabilir</span>
              </div>
            )}
            {report.recommendation === "DİKKATLİ" && (
              <div className="flex items-center gap-3 rounded-xl bg-warning/15 ring-1 ring-warning/40 px-5 py-3.5">
                <AlertTriangle className="h-6 w-6 text-warning shrink-0" />
                <span className="font-display text-lg font-bold text-warning">Dikkatli Değerlendirin</span>
              </div>
            )}
            {report.recommendation === "RİSKLİ" && (
              <div className="flex items-center gap-3 rounded-xl bg-destructive/15 ring-1 ring-destructive/40 px-5 py-3.5">
                <ShieldAlert className="h-6 w-6 text-destructive shrink-0" />
                <span className="font-display text-lg font-bold text-destructive">Yüksek Risk</span>
              </div>
            )}

            <div className="gradient-card rounded-2xl shadow-elevated p-5 space-y-3">
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                <Shield className="h-4 w-4" />
                Güven Skoru
              </div>
              <div className="flex items-end gap-4">
                <span className="font-display text-5xl font-bold gradient-text tabular-nums">
                  {report.trustScore.score}
                </span>
                <div className="mb-1 flex flex-col items-start gap-1">
                  <span className={`inline-flex items-center rounded-md px-2.5 py-0.5 text-sm font-bold ring-1 ${gradeColor(report.trustScore.grade)}`}>
                    {report.trustScore.grade}
                  </span>
                  <span className="text-xs text-muted-foreground">{report.trustScore.label}</span>
                </div>
              </div>
              <div className="h-2.5 w-full overflow-hidden rounded-full bg-secondary/60">
                <div
                  className={`h-full rounded-full transition-all ${scoreBarColor(report.trustScore.score)}`}
                  style={{ width: `${report.trustScore.score}%` }}
                />
              </div>
              {report.trustScore.factors.length > 0 && (
                <div className="mt-1 space-y-1.5">
                  {report.trustScore.factors.map((f, i) => (
                    <div key={i} className="flex items-center justify-between text-xs">
                      <span className="text-muted-foreground">{f.label}</span>
                      <span className={`font-semibold tabular-nums ${deltaColor(f.delta)}`}>
                        {f.delta >= 0 ? "+" : ""}{f.delta}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="gradient-card rounded-2xl shadow-elevated p-5 space-y-3">
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                <TrendingUp className="h-4 w-4" />
                Fiyat Analizi
              </div>
              <div>
                <p className="text-[10px] text-muted-foreground uppercase tracking-wider mb-0.5">Tahmini Değer</p>
                <p className="font-display text-3xl font-bold gradient-text tabular-nums">
                  {formatTRY(report.priceEstimate.estimatedPrice)}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-3 text-sm">
                <span className="text-muted-foreground">
                  Baz fiyat:{" "}
                  <span className="text-foreground font-medium tabular-nums">
                    {formatTRY(report.priceEstimate.basePrice)}
                  </span>
                </span>
                {report.marketComparison && (
                  <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ${
                    report.marketComparison.deltaPercent <= 0
                      ? "bg-success/15 ring-success/40 text-success"
                      : "bg-destructive/15 ring-destructive/40 text-destructive"
                  }`}>
                    {report.marketComparison.deltaPercent <= 0
                      ? `Piyasanın %${Math.abs(report.marketComparison.deltaPercent)} altında`
                      : `Piyasanın %${report.marketComparison.deltaPercent} üstünde`}
                  </span>
                )}
              </div>
              {report.marketComparison && (
                <div className="rounded-lg bg-surface/50 ring-1 ring-border/40 px-3 py-2 flex items-center justify-between text-xs">
                  <div className="flex items-center gap-1.5 text-muted-foreground">
                    <BarChart3 className="h-3.5 w-3.5" />
                    Ortalama piyasa fiyatı
                  </div>
                  <span className="font-medium tabular-nums">{formatTRY(report.marketComparison.avgMarketPrice)}</span>
                </div>
              )}
              {report.priceEstimate.adjustments.length > 0 && (
                <div className="space-y-1.5 pt-1">
                  {report.priceEstimate.adjustments.map((adj, i) => (
                    <div key={i} className="flex items-center justify-between text-xs">
                      <span className="text-muted-foreground">{adj.label}</span>
                      <span className={`font-semibold tabular-nums ${deltaColor(adj.amount)}`}>
                        {adj.amount >= 0 ? "+" : ""}{formatTRY(adj.amount)}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {report.unrecordedCount > 0 && (
              <div className="flex items-start gap-3 rounded-xl bg-destructive/10 ring-1 ring-destructive/40 px-5 py-4">
                <ShieldAlert className="h-5 w-5 text-destructive shrink-0 mt-0.5" />
                <div>
                  <p className="text-sm font-semibold text-destructive">Kayıt Dışı İşlem Şüphesi</p>
                  <p className="mt-0.5 text-xs text-destructive/80">
                    {report.unrecordedCount} adet kayıt dışı işlem şüphesi tespit edildi. Bu işlemler blockchain üzerinde doğrulanamadı.
                  </p>
                </div>
              </div>
            )}

            <div className="gradient-card rounded-2xl shadow-elevated p-5 space-y-3">
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                <FileText className="h-4 w-4" />
                Yönetici Özeti
              </div>
              <ul className="space-y-2">
                {report.executiveSummary.map((item, i) => (
                  <li key={i} className="flex items-start gap-2.5 text-sm">
                    <CheckCircle2 className="h-4 w-4 text-primary-glow shrink-0 mt-0.5" />
                    <span className="text-foreground/90">{item}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="rounded-xl bg-surface/40 ring-1 ring-border/30 px-5 py-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
              <p className="text-[11px] text-muted-foreground leading-relaxed max-w-sm">
                Bu rapor <span className="text-primary-glow font-medium">CarChain AI Analiz Motoru</span> tarafından otomatik oluşturulmuştur. Blockchain verileri esas alınmıştır.
              </p>
              <button
                onClick={() => window.print()}
                className="shrink-0 inline-flex items-center gap-1.5 rounded-lg bg-secondary/60 hover:bg-secondary/80 border border-border/60 px-4 py-2 text-xs font-semibold transition"
              >
                <FileText className="h-3.5 w-3.5" />
                Yazdır
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
