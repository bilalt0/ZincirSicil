import type { TrustScore } from "@/lib/ai-pricing";
import { ShieldCheck, ShieldAlert } from "lucide-react";

const GRADE_COLOR: Record<TrustScore["grade"], string> = {
  A: "#22c55e",
  B: "#84cc16",
  C: "#eab308",
  D: "#f97316",
  F: "#ef4444",
};

const GRADE_TEXT: Record<TrustScore["grade"], string> = {
  A: "text-success",
  B: "text-[#84cc16]",
  C: "text-warning",
  D: "text-[#f97316]",
  F: "text-destructive",
};

const CIRCUMFERENCE = 2 * Math.PI * 54;

export function TrustScoreCard({ trustScore }: { trustScore: TrustScore }) {
  const { score, grade, label, factors } = trustScore;
  const isRisky = score < 60;
  const strokeColor = GRADE_COLOR[grade];
  const dashOffset = CIRCUMFERENCE - (score / 100) * CIRCUMFERENCE;

  return (
    <div
      className={`gradient-card rounded-2xl shadow-card p-6 flex flex-col gap-5 ${
        isRisky ? "ring-2 ring-orange-500/60" : "ring-1 ring-border/50"
      }`}
    >
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          {isRisky ? (
            <ShieldAlert className="h-5 w-5 text-destructive" />
          ) : (
            <ShieldCheck className="h-5 w-5 text-success" />
          )}
          <h3 className="font-display text-base font-semibold gradient-text">
            AI Güven Skoru
          </h3>
        </div>
        <span
          className={`text-xs font-semibold px-2.5 py-0.5 rounded-full ring-1 ${GRADE_TEXT[grade]} bg-surface/60 ring-border/50`}
        >
          {label}
        </span>
      </div>

      {isRisky && (
        <div className="flex items-center gap-2 rounded-lg bg-orange-500/10 ring-1 ring-orange-500/40 px-3 py-2.5 text-xs text-orange-400">
          <ShieldAlert className="h-4 w-4 shrink-0" />
          Bu araç düşük güven skoruna sahip. Satın almadan önce dikkatli inceleyin.
        </div>
      )}

      <div className="flex items-center gap-6">
        <div className="relative flex-shrink-0">
          <svg width="128" height="128" viewBox="0 0 128 128">
            <circle
              cx="64"
              cy="64"
              r="54"
              fill="none"
              stroke="hsl(var(--border) / 0.3)"
              strokeWidth="10"
            />
            <circle
              cx="64"
              cy="64"
              r="54"
              fill="none"
              stroke={strokeColor}
              strokeWidth="10"
              strokeLinecap="round"
              strokeDasharray={CIRCUMFERENCE}
              strokeDashoffset={dashOffset}
              transform="rotate(-90 64 64)"
              style={{ transition: "stroke-dashoffset 0.8s ease" }}
            />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <span className="font-display text-3xl font-bold tabular-nums leading-none">
              {score}
            </span>
            <span
              className={`text-xs font-bold mt-1 px-1.5 py-0.5 rounded ${GRADE_TEXT[grade]}`}
            >
              {grade}
            </span>
          </div>
        </div>

        <div className="flex flex-col gap-2 flex-1 min-w-0">
          <p className="text-xs text-muted-foreground uppercase tracking-wider">
            Etkileyen Faktörler
          </p>
          {factors.map((f, i) => (
            <div key={i} className="flex items-center justify-between gap-2">
              <span className="text-xs text-foreground/80 truncate">{f.label}</span>
              <span
                className={`text-xs font-semibold tabular-nums flex-shrink-0 ${
                  f.delta >= 0 ? "text-success" : "text-destructive"
                }`}
              >
                {f.delta >= 0 ? "+" : ""}
                {f.delta}
              </span>
            </div>
          ))}
          {factors.length === 0 && (
            <p className="text-xs text-muted-foreground italic">
              Faktör bulunamadı
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
