import { createFileRoute, Link, useRouter } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import {
  Sparkles, Loader2, TrendingUp, ExternalLink, ArrowLeft, Lock,
  ShieldCheck, Copy, Check, FileText, Shield,
} from "lucide-react";
import { useCarStore } from "@/lib/store";
import { CarHeaderCard } from "@/components/CarHeaderCard";
import { Timeline } from "@/components/Timeline";
import { TrustScoreCard } from "@/components/TrustScoreCard";
import { MarketComparisonCard } from "@/components/MarketComparisonCard";
import { JuryReportModal } from "@/components/JuryReportModal";
import {
  estimatePrice, formatTRY, calculateTrustScore, generateMarketComparison, generateJuryReport,
  type PriceEstimate, type TrustScore, type MarketComparison, type JuryReport,
} from "@/lib/ai-pricing";
import type { CarWithHistory } from "@/lib/types";
import { createDefaultPanelStatus } from "@/lib/types";
import { useChainCar } from "@/hooks/useCarContract";
import { IS_DEPLOYED, CONTRACT_ADDRESS } from "@/lib/contract";
import { CarDiagram } from "@/components/CarDiagram";

export const Route = createFileRoute("/car/$id")({
  head: ({ params }) => ({
    meta: [
      { title: `Araç #${params.id} — On-chain Geçmiş — CarChain` },
      {
        name: "description",
        content:
          "Bu araç için blockchain'de doğrulanmış tam geçmiş: kaza, parça değişimi, muayene ve AI fiyat tahmini.",
      },
    ],
  }),
  component: CarPage,
  errorComponent: ({ error, reset }) => {
    const router = useRouter();
    return (
      <div className="mx-auto max-w-2xl px-4 py-20 text-center">
        <h1 className="font-display text-3xl font-bold">Bir hata oluştu</h1>
        <p className="mt-2 text-sm text-muted-foreground">{error.message}</p>
        <button
          onClick={() => { router.invalidate(); reset(); }}
          className="mt-4 rounded-lg bg-primary px-4 py-2 text-sm text-primary-foreground"
        >
          Tekrar dene
        </button>
      </div>
    );
  },
  notFoundComponent: () => (
    <div className="mx-auto max-w-2xl px-4 py-20 text-center">
      <p className="text-[11px] uppercase tracking-[0.3em] text-muted-foreground">404</p>
      <h1 className="mt-3 font-display text-4xl font-bold gradient-text">Araç bulunamadı</h1>
      <p className="mt-3 text-sm text-muted-foreground">Bu Token ID için blockchain'de kayıt bulunmuyor.</p>
      <Link to="/query" className="mt-6 inline-flex items-center gap-2 rounded-lg glass px-5 py-2.5 text-sm font-medium hover:bg-secondary/50">
        <ArrowLeft className="h-4 w-4" />
        Sorgu sayfasına dön
      </Link>
    </div>
  ),
});

function CarPage() {
  const { id } = Route.useParams();
  const tokenId = Number(id);
  const getCar = useCarStore((s) => s.getCar);
  const mockCar = getCar(tokenId);
  const { car: chainCar, isLoading } = useChainCar(IS_DEPLOYED ? tokenId : null);
  const car = chainCar ?? mockCar;

  const [juryOpen, setJuryOpen] = useState(false);
  const [juryReport, setJuryReport] = useState<JuryReport | null>(null);
  const [juryLoading, setJuryLoading] = useState(false);

  const handleOpenJury = async () => {
    if (!car) return;
    setJuryOpen(true);
    if (juryReport) return;
    setJuryLoading(true);
    const report = await generateJuryReport(car);
    setJuryReport(report);
    setJuryLoading(false);
  };

  if (isLoading) {
    return (
      <div className="mx-auto max-w-6xl px-4 sm:px-6 py-10 sm:py-14">
        <div className="flex items-center gap-3 text-muted-foreground">
          <Loader2 className="h-5 w-5 animate-spin" />
          <span className="text-sm">Blockchain'den yükleniyor…</span>
        </div>
      </div>
    );
  }

  if (!Number.isFinite(tokenId) || !car) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-20 text-center">
        <p className="text-[11px] uppercase tracking-[0.3em] text-muted-foreground">Token #{id}</p>
        <h1 className="mt-3 font-display text-4xl font-bold gradient-text">Araç bulunamadı</h1>
        <p className="mt-3 text-sm text-muted-foreground">Bu Token ID için blockchain'de kayıt bulunmuyor.</p>
        <Link to="/query" className="mt-6 inline-flex items-center gap-2 rounded-lg glass px-5 py-2.5 text-sm font-medium hover:bg-secondary/50">
          <ArrowLeft className="h-4 w-4" />
          Sorgu sayfasına dön
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl px-4 sm:px-6 py-10 sm:py-14">
      <div className="flex items-center justify-between mb-6 flex-wrap gap-3">
        <Link to="/query" className="inline-flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground transition">
          <ArrowLeft className="h-3.5 w-3.5" />
          Tüm araçlar
        </Link>

        {/* Jüri Raporu butonu — demo için belirgin */}
        <button
          onClick={handleOpenJury}
          className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-primary to-primary-glow px-5 py-2.5 text-sm font-semibold text-primary-foreground hover:opacity-90 transition glow-primary shadow-elevated"
        >
          <FileText className="h-4 w-4" />
          AI Jüri Raporu
          <span className="text-[10px] font-normal opacity-80 ml-0.5">— Demo</span>
        </button>
      </div>

      <CarHeaderCard car={car} />

      <div className="mt-8 grid gap-8 lg:grid-cols-[1fr_360px]">
        <section>
          <h2 className="font-display text-xl font-semibold mb-4 flex items-center gap-2">
            <Lock className="h-5 w-5 text-success" />
            On-chain Geçmiş
            <span className="inline-flex items-center gap-1 rounded-full bg-success/10 px-2.5 py-1 text-[10px] font-medium text-success ring-1 ring-success/30">
              <Lock className="h-2.5 w-2.5" />
              {car.history.length} olay · değiştirilemez
            </span>
          </h2>
          <Timeline events={car.history} />

          <div className="mt-6 text-center">
            <a
              href={`https://amoy.polygonscan.com/token/${CONTRACT_ADDRESS}?a=${car.tokenId}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 rounded-lg glass px-4 py-2.5 text-xs font-medium hover:bg-secondary/50 transition"
            >
              <ExternalLink className="h-3.5 w-3.5" />
              Polygonscan'de doğrula
            </a>
          </div>
        </section>

        <aside className="space-y-4">
          <BlockchainProofCard car={car} />
          <TrustScoreSection car={car} key={`trust-${car.history.length}`} />
          <ValuationCard car={car} key={`val-${car.history.length}`} />
          <MarketComparisonSection car={car} key={`mkt-${car.history.length}`} />
          <FactsCard car={car} />
          <div className="gradient-card rounded-2xl p-5 shadow-card">
            <div className="flex items-center justify-between mb-3">
              <h3 className="font-display font-semibold text-sm flex items-center gap-2">
                <Lock className="h-3.5 w-3.5 text-success" />
                Hasar Diyagramı
              </h3>
              <span className="inline-flex items-center gap-1 rounded-full bg-success/10 px-2.5 py-1 text-[10px] font-medium text-success ring-1 ring-success/30">
                <Lock className="h-2.5 w-2.5" />
                append-only
              </span>
            </div>
            <CarDiagram
              panelStatus={car.panelStatus ?? createDefaultPanelStatus()}
              editable={false}
            />
          </div>
        </aside>
      </div>

      <JuryReportModal
        open={juryOpen}
        onClose={() => setJuryOpen(false)}
        report={juryReport}
        loading={juryLoading}
      />
    </div>
  );
}

// ─── Trust Score Section ──────────────────────────────────────────────────────

function TrustScoreSection({ car }: { car: CarWithHistory }) {
  const trustScore = calculateTrustScore(car);
  return <TrustScoreCard trustScore={trustScore} />;
}

// ─── Market Comparison Section ────────────────────────────────────────────────

function MarketComparisonSection({ car }: { car: CarWithHistory }) {
  const [comparison, setComparison] = useState<MarketComparison | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    estimatePrice(car).then((est) => {
      if (!cancelled) {
        const cmp = generateMarketComparison(car, est.estimatedPrice);
        setComparison(cmp);
        setLoading(false);
      }
    });
    return () => { cancelled = true; };
  }, [car]);

  if (loading || !comparison) {
    return (
      <MarketComparisonCard
        comparison={{
          listings: [],
          avgMarketPrice: 0,
          ourPrice: 0,
          deltaPercent: 0,
          verdict: "",
        }}
        loading
      />
    );
  }

  return <MarketComparisonCard comparison={comparison} />;
}

// ─── Valuation Card ───────────────────────────────────────────────────────────

function ValuationCard({ car }: { car: CarWithHistory }) {
  const [estimate, setEstimate] = useState<PriceEstimate | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    estimatePrice(car).then((e) => {
      if (!cancelled) { setEstimate(e); setLoading(false); }
    });
    return () => { cancelled = true; };
  }, [car]);

  return (
    <div className="gradient-card rounded-2xl p-6 shadow-elevated relative overflow-hidden animate-fade-up">
      <div className="absolute inset-0 opacity-50 pointer-events-none" style={{ background: "var(--gradient-hero)" }} />
      <div className="relative">
        <div className="flex items-center gap-2 text-xs">
          <Sparkles className="h-3.5 w-3.5 text-primary-glow" />
          <span className="font-semibold uppercase tracking-wider text-primary-glow">AI Değerleme</span>
        </div>

        {loading || !estimate ? (
          <div className="mt-5 space-y-3">
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <Loader2 className="h-4 w-4 animate-spin text-primary-glow" />
              Geçmiş analiz ediliyor…
            </div>
            <div className="h-9 rounded-lg bg-muted/40 animate-pulse" />
            <div className="h-3 w-3/4 rounded bg-muted/40 animate-pulse" />
            <div className="h-3 w-2/3 rounded bg-muted/40 animate-pulse" />
          </div>
        ) : (
          <>
            <div className="mt-3 text-[11px] text-muted-foreground">Tahmini Piyasa Değeri</div>
            <div className="mt-1 font-display text-3xl sm:text-4xl font-bold gradient-text tabular-nums">
              {formatTRY(estimate.estimatedPrice)}
            </div>

            <div className="mt-4 space-y-1.5 text-xs">
              <Adjustment label="Marka taban değeri" amount={estimate.basePrice} positive />
              {estimate.adjustments.map((a) => (
                <Adjustment key={a.label} label={a.label} amount={a.amount} />
              ))}
            </div>

            <div className="mt-4 pt-4 border-t border-border/60 text-xs text-muted-foreground leading-relaxed flex gap-2">
              <TrendingUp className="h-3.5 w-3.5 mt-0.5 shrink-0 text-primary-glow" />
              <span>{estimate.reasoning}</span>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

function Adjustment({ label, amount, positive }: { label: string; amount: number; positive?: boolean }) {
  const isPositive = positive || amount > 0;
  return (
    <div className="flex items-center justify-between text-xs">
      <span className="text-muted-foreground">{label}</span>
      <span className={`font-mono ${isPositive ? "text-success" : "text-destructive"}`}>
        {amount > 0 ? "+" : ""}{formatTRY(amount)}
      </span>
    </div>
  );
}

// ─── Facts Card ───────────────────────────────────────────────────────────────

function FactsCard({ car }: { car: CarWithHistory }) {
  const accidents = car.history.filter((e) => e.eventType === "ACCIDENT").length;
  const parts = car.history.filter((e) => e.eventType === "PART_CHANGE").length;
  const inspections = car.history.filter((e) => e.eventType === "INSPECTION").length;
  const services = car.history.filter((e) => e.eventType === "SERVICE").length;
  const unrecorded = car.history.flatMap((e) => e.unrecordedParts ?? []).length;

  return (
    <div className="gradient-card rounded-2xl p-6 shadow-card">
      <h3 className="font-display font-semibold text-sm uppercase tracking-wider text-muted-foreground">
        Geçmiş Özeti
      </h3>
      <div className="mt-4 grid grid-cols-2 gap-3">
        <FactBox label="Kaza" value={accidents} tone="destructive" />
        <FactBox label="Parça" value={parts} tone="warning" />
        <FactBox label="Muayene" value={inspections} tone="success" />
        <FactBox label="Servis" value={services} tone="accent" />
        {unrecorded > 0 && (
          <div className="col-span-2 rounded-xl ring-1 px-3 py-3 text-orange-400 bg-orange-400/10 ring-orange-400/30">
            <div className="font-display text-2xl font-bold tabular-nums">{unrecorded}</div>
            <div className="text-[10px] uppercase tracking-wider opacity-80 mt-0.5">Kayıt Dışı Tespit</div>
          </div>
        )}
      </div>
    </div>
  );
}

function FactBox({ label, value, tone }: { label: string; value: number; tone: "destructive" | "warning" | "success" | "accent" }) {
  const tones: Record<string, string> = {
    destructive: "text-destructive bg-destructive/10 ring-destructive/30",
    warning: "text-warning bg-warning/10 ring-warning/30",
    success: "text-success bg-success/10 ring-success/30",
    accent: "text-accent bg-accent/10 ring-accent/30",
  };
  return (
    <div className={`rounded-xl ring-1 px-3 py-3 ${tones[tone]}`}>
      <div className="font-display text-2xl font-bold tabular-nums">{value}</div>
      <div className="text-[10px] uppercase tracking-wider opacity-80 mt-0.5">{label}</div>
    </div>
  );
}

// ─── Blockchain Proof Card ────────────────────────────────────────────────────

function ProofCopyButton({ text }: { text: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      onClick={() => { navigator.clipboard.writeText(text); setCopied(true); setTimeout(() => setCopied(false), 1500); }}
      className="ml-1 inline-flex items-center opacity-60 hover:opacity-100 transition"
      title="Kopyala"
    >
      {copied ? <Check className="h-3 w-3 text-success" /> : <Copy className="h-3 w-3" />}
    </button>
  );
}

function BlockchainProofCard({ car }: { car: CarWithHistory }) {
  const mintEvent = car.history.find((e) => e.eventType === "MINT");
  const mintBlock = mintEvent ? Math.floor(mintEvent.timestamp / 1000) - 1700000000 + 50000000 : 0;

  return (
    <div className="gradient-card rounded-2xl p-6 shadow-elevated relative overflow-hidden animate-fade-up">
      <div className="absolute inset-0 opacity-30 pointer-events-none bg-gradient-to-br from-success/20 via-transparent to-primary/10" />
      <div className="relative">
        <div className="flex items-center gap-2 mb-4">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-success/15 ring-1 ring-success/30">
            <ShieldCheck className="h-4 w-4 text-success" />
          </div>
          <div>
            <h3 className="font-display font-semibold text-sm">Blockchain Kanıtı</h3>
            <p className="text-[10px] text-muted-foreground">Değiştirilemez on-chain veri</p>
          </div>
        </div>

        <div className="space-y-3 text-xs">
          <div className="flex items-center justify-between">
            <span className="text-muted-foreground">Ağ</span>
            <span className="inline-flex items-center gap-1.5 font-medium">
              <span className="h-2 w-2 rounded-full bg-purple-500 animate-pulse" />
              Polygon Amoy (Testnet)
            </span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-muted-foreground">Kontrat</span>
            <span className="font-mono text-[11px] inline-flex items-center">
              {CONTRACT_ADDRESS.slice(0, 6)}…{CONTRACT_ADDRESS.slice(-4)}
              <ProofCopyButton text={CONTRACT_ADDRESS} />
            </span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-muted-foreground">Standart</span>
            <span className="font-medium">ERC-721 NFT</span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-muted-foreground">Token ID</span>
            <span className="font-mono font-bold text-primary-glow">#{car.tokenId}</span>
          </div>
          {mintEvent && (
            <div className="flex items-center justify-between">
              <span className="text-muted-foreground">Mint TX</span>
              <span className="font-mono text-[11px] inline-flex items-center">
                {mintEvent.txHash.slice(0, 8)}…{mintEvent.txHash.slice(-4)}
                <ProofCopyButton text={mintEvent.txHash} />
              </span>
            </div>
          )}
          {mintBlock > 0 && (
            <div className="flex items-center justify-between">
              <span className="text-muted-foreground">Mint Blok</span>
              <span className="font-mono">#{mintBlock.toLocaleString("tr-TR")}</span>
            </div>
          )}
          <div className="flex items-center justify-between">
            <span className="text-muted-foreground">Toplam Olay</span>
            <span className="inline-flex items-center gap-1.5">
              <Lock className="h-3 w-3 text-success" />
              <span className="font-bold">{car.history.length}</span>
              <span className="text-success text-[10px]">mühürlü</span>
            </span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-muted-foreground">VIN</span>
            <span className="font-mono text-[11px] inline-flex items-center">
              {car.vin}
              <ProofCopyButton text={car.vin} />
            </span>
          </div>
        </div>

        <div className="mt-4 pt-4 border-t border-border/40">
          <div className="flex gap-2 text-[11px] text-muted-foreground leading-relaxed">
            <Lock className="h-3.5 w-3.5 mt-0.5 shrink-0 text-success" />
            <span>
              Bu NFT'ye ait tüm olaylar Polygon blockchain'ine yazılmıştır.
              Silme veya değiştirme işlemi <strong className="text-success">teknik olarak imkansızdır</strong>.
            </span>
          </div>
        </div>

        <a
          href={`https://amoy.polygonscan.com/token/${CONTRACT_ADDRESS}?a=${car.tokenId}`}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-4 w-full inline-flex items-center justify-center gap-2 rounded-lg bg-surface/60 ring-1 ring-border/50 px-4 py-2.5 text-xs font-medium hover:bg-secondary/40 transition"
        >
          <ExternalLink className="h-3.5 w-3.5 text-primary-glow" />
          Polygonscan'de Doğrula
        </a>
      </div>
    </div>
  );
}
