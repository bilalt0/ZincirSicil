import type { MarketComparison } from "@/lib/ai-pricing";
import { formatTRY } from "@/lib/ai-pricing";
import { TrendingUp } from "lucide-react";

export function MarketComparisonCard({
  comparison,
  loading = false,
}: {
  comparison: MarketComparison;
  loading?: boolean;
}) {
  if (loading) {
    return (
      <div className="gradient-card rounded-2xl shadow-card p-6 flex flex-col gap-4 ring-1 ring-border/50">
        <div className="flex items-center gap-2">
          <div className="h-5 w-5 rounded bg-surface/60 animate-pulse" />
          <div className="h-4 w-40 rounded bg-surface/60 animate-pulse" />
          <div className="ml-auto h-5 w-20 rounded-full bg-surface/60 animate-pulse" />
        </div>
        {[...Array(3)].map((_, i) => (
          <div key={i} className="flex items-center gap-3">
            <div className="h-9 w-9 rounded-lg bg-surface/60 animate-pulse flex-shrink-0" />
            <div className="flex-1 space-y-2">
              <div className="h-3 w-24 rounded bg-surface/60 animate-pulse" />
              <div className="h-3 w-32 rounded bg-surface/60 animate-pulse" />
            </div>
            <div className="h-4 w-20 rounded bg-surface/60 animate-pulse" />
          </div>
        ))}
        <div className="h-px bg-border/40 my-1" />
        <div className="h-12 w-full rounded-lg bg-surface/60 animate-pulse" />
      </div>
    );
  }

  const { listings, avgMarketPrice, ourPrice, deltaPercent, verdict } = comparison;
  const isCheaper = deltaPercent <= 0;

  return (
    <div className="gradient-card rounded-2xl shadow-card p-6 flex flex-col gap-4 ring-1 ring-border/50">
      <div className="flex items-center gap-2 flex-wrap">
        <TrendingUp className="h-5 w-5 text-accent flex-shrink-0" />
        <h3 className="font-display text-base font-semibold gradient-text">
          Piyasa Karşılaştırması
        </h3>
        <span className="ml-auto text-[10px] font-medium px-2.5 py-1 rounded-full bg-surface/60 ring-1 ring-border/50 text-muted-foreground">
          Güncel veriler
        </span>
      </div>

      <div className="flex flex-col gap-2">
        {listings.map((item, i) => (
          <div
            key={i}
            className="flex items-center gap-3 rounded-xl px-3 py-2.5 bg-surface/40 ring-1 ring-border/40 hover:bg-surface/60 transition"
          >
            <div
              className={`h-9 w-9 flex-shrink-0 rounded-lg flex items-center justify-center text-[11px] font-bold text-white ${item.accentColor}`}
            >
              {item.siteShort}
            </div>

            <div className="flex-1 min-w-0">
              <p className="text-xs font-medium truncate">{item.site}</p>
              <p className="text-[10px] text-muted-foreground">
                {item.year} · {item.mileage.toLocaleString("tr-TR")} km ·{" "}
                {item.condition} · {item.daysAgo}g önce
              </p>
            </div>

            <span className="text-xs font-semibold tabular-nums text-foreground flex-shrink-0">
              {formatTRY(item.price)}
            </span>
          </div>
        ))}

        <div className="flex items-center gap-3 rounded-xl px-3 py-2.5 ring-2 ring-primary/50 bg-primary/5">
          <div className="h-9 w-9 flex-shrink-0 rounded-lg flex items-center justify-center text-[11px] font-bold bg-primary/20 text-primary-glow">
            BİZ
          </div>

          <div className="flex-1 min-w-0">
            <p className="text-xs font-semibold text-primary-glow">Bizim Fiyatımız</p>
            <p className="text-[10px] text-muted-foreground">AI tahmin · güncel</p>
          </div>

          <span className="text-xs font-bold tabular-nums text-primary-glow flex-shrink-0">
            {formatTRY(ourPrice)}
          </span>
        </div>
      </div>

      <div className="h-px bg-border/40" />

      <div className="rounded-xl bg-surface/60 ring-1 ring-border/50 px-4 py-3 flex flex-col gap-3">
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <div className="text-xs text-muted-foreground space-y-0.5">
            <p>
              Ortalama piyasa:{" "}
              <span className="font-semibold text-foreground">
                {formatTRY(avgMarketPrice)}
              </span>
            </p>
            <p>
              Bizim fiyatımız:{" "}
              <span className="font-semibold text-primary-glow">
                {formatTRY(ourPrice)}
              </span>
            </p>
          </div>

          <span
            className={`text-sm font-bold px-3 py-1 rounded-full ring-1 flex-shrink-0 ${
              isCheaper
                ? "text-destructive bg-destructive/10 ring-destructive/40"
                : "text-success bg-success/10 ring-success/40"
            }`}
          >
            {isCheaper ? "" : "+"}
            {deltaPercent.toFixed(1)}%
          </span>
        </div>

        <p className="text-[11px] text-muted-foreground leading-relaxed">{verdict}</p>
      </div>
    </div>
  );
}
