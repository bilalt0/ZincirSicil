import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useCarStore } from "@/lib/store";
import { useWallet } from "@/lib/wallet-store";
import { useWallets } from "@privy-io/react-auth";
import { useAccount } from "wagmi";
import { Car, Sparkles, ArrowRight, Package, ShieldCheck } from "lucide-react";
import { shortAddr } from "@/lib/mock-chain";
import type { CarWithHistory } from "@/lib/types";

export const Route = createFileRoute("/mycars")({
  head: () => ({
    meta: [{ title: "Araçlarım — CarChain" }],
  }),
  component: MyCarsPage,
});

function MyCarsPage() {
  const navigate = useNavigate();
  const { address: wagmiAddress } = useAccount();
  const { wallets } = useWallets();
  const { wallet: mockWallet } = useWallet();

  // Demo mock wallet address takes priority over wagmi/Privy
  const embeddedWallet = wallets.find((w) => w.walletClientType === "privy") ?? wallets[0];
  const currentAddress =
    mockWallet?.address ?? wagmiAddress ?? embeddedWallet?.address ?? null;

  const listByOwner = useCarStore((s) => s.listByOwner);
  const myCars = currentAddress ? listByOwner(currentAddress) : [];

  // Check if any car was transferred (has OWNER_CHANGE event)
  const hasTransferredCar = myCars.some((c) =>
    c.history.some((e) => e.eventType === "OWNER_CHANGE")
  );

  if (!currentAddress) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-24 text-center">
        <Car className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
        <h1 className="font-display text-3xl font-bold">Araçlarım</h1>
        <p className="mt-3 text-muted-foreground text-sm">
          Araçlarınızı görmek için giriş yapın.
        </p>
        <Link
          to="/"
          className="mt-6 inline-flex items-center gap-2 rounded-lg bg-gradient-to-r from-primary to-primary-glow px-5 py-2.5 text-sm font-semibold text-primary-foreground hover:opacity-90 transition"
        >
          Ana sayfaya dön
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-5xl px-4 sm:px-6 py-12">
      <div className="mb-8">
        <p className="text-[11px] uppercase tracking-[0.25em] text-primary-glow mb-1">
          Cüzdan · {shortAddr(currentAddress)}
        </p>
        <h1 className="font-display text-4xl font-bold">
          Araçlarım
        </h1>
      </div>

      {/* Welcome banner for transferred cars */}
      {hasTransferredCar && (
        <div className="mb-8 rounded-2xl bg-gradient-to-r from-primary/20 to-primary-glow/10 ring-1 ring-primary/30 p-5 flex items-start gap-4">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary/20 ring-1 ring-primary/30">
            <Package className="h-5 w-5 text-primary-glow" />
          </div>
          <div>
            <p className="font-semibold text-sm">Aracınız size ulaştı!</p>
            <p className="mt-1 text-xs text-muted-foreground leading-relaxed">
              Bu araç fabrika tarafından NFT olarak mintlendi ve blockchain üzerinde doğrudan size devredildi.
              Geçmişin tamamı — fabrikadan çıkıştan bu ana kadar — değiştirilemez şekilde kayıtlıdır.
            </p>
          </div>
        </div>
      )}

      {myCars.length === 0 ? (
        <div className="gradient-card rounded-2xl p-10 text-center shadow-card">
          <Car className="h-10 w-10 text-muted-foreground mx-auto mb-4" />
          <p className="font-display text-lg font-semibold">Henüz araç yok</p>
          <p className="mt-2 text-sm text-muted-foreground">
            Size devredilen veya satın aldığınız araçlar burada görünecek.
          </p>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          {myCars.map((car) => (
            <CarCard key={car.tokenId} car={car} onView={() => navigate({ to: "/car/$id", params: { id: String(car.tokenId) } })} />
          ))}
        </div>
      )}
    </div>
  );
}

function CarCard({ car, onView }: { car: CarWithHistory; onView: () => void }) {
  const transferEvent = car.history.find((e) => e.eventType === "OWNER_CHANGE");
  const isFromFactory = car.history.some(
    (e) => e.eventType === "MINT" && e.recordedByLabel?.toLowerCase().includes("fabrika")
  );

  return (
    <div className="gradient-card rounded-2xl p-5 shadow-card hover:shadow-elevated hover:-translate-y-0.5 transition-all">
      {/* badges */}
      <div className="flex items-center gap-2 mb-3 flex-wrap">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-success/15 px-2.5 py-1 text-[10px] font-medium text-success ring-1 ring-success/30">
          <span className="h-1.5 w-1.5 rounded-full bg-success" />
          Blockchain'de doğrulandı
        </span>
        {isFromFactory && (
          <span className="inline-flex items-center gap-1 rounded-full bg-primary/10 px-2.5 py-1 text-[10px] font-medium text-primary-glow ring-1 ring-primary/30">
            <ShieldCheck className="h-3 w-3" /> Fabrikadan teslim
          </span>
        )}
      </div>

      <h2 className="font-display text-xl font-bold">
        {car.brand} <span className="gradient-text">{car.model}</span>
      </h2>
      <p className="text-xs text-muted-foreground mt-0.5 font-mono">
        {car.plateNumber} · {car.year} · Token #{car.tokenId}
      </p>

      <div className="mt-4 grid grid-cols-2 gap-2 text-xs">
        <Stat label="Güncel Km" value={car.currentMileage.toLocaleString("tr-TR")} />
        <Stat label="Olay Sayısı" value={String(car.history.length)} />
      </div>

      {transferEvent && (
        <p className="mt-3 text-[11px] text-muted-foreground bg-surface/50 rounded-lg px-3 py-2">
          {transferEvent.description}
        </p>
      )}

      <button
        onClick={onView}
        className="mt-4 w-full inline-flex items-center justify-center gap-2 rounded-lg bg-gradient-to-r from-primary to-primary-glow px-4 py-2.5 text-sm font-semibold text-primary-foreground hover:opacity-90 transition"
      >
        <Sparkles className="h-4 w-4" />
        Geçmişi Gör
        <ArrowRight className="h-4 w-4" />
      </button>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg bg-surface/50 ring-1 ring-border/40 px-3 py-2">
      <div className="text-[10px] uppercase tracking-wider text-muted-foreground">{label}</div>
      <div className="mt-0.5 font-display font-semibold tabular-nums">{value}</div>
    </div>
  );
}
