import { useState } from "react";
import type { CarWithHistory } from "@/lib/types";
import { shortAddr } from "@/lib/mock-chain";
import { getCarImage, FUEL_TYPE_LABELS, TRANSMISSION_LABELS } from "@/lib/types";
import { Hash, Gauge, Calendar, MapPin, ArrowRightLeft, Loader2, CheckCircle2, AlertCircle, Fuel, Settings2, Palette, AlertTriangle } from "lucide-react";
import { useTransferCar } from "@/hooks/useTransferCar";
import { useWallet } from "@/lib/wallet-store";
import { DEMO_CITIZEN_ADDRESS } from "@/lib/mock-chain";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";

interface CarHeaderCardProps {
  car: CarWithHistory;
  onTransferred?: () => void;
}

export function CarHeaderCard({ car, onTransferred }: CarHeaderCardProps) {
  const [dialogOpen, setDialogOpen] = useState(false);
  const { currentAddress } = useTransferCar();
  const { wallet } = useWallet();

  // Herhangi bir cüzdan bağlıysa butonu göster
  const isOwner = !!(currentAddress || wallet?.address);

  return (
    <div className="relative overflow-hidden gradient-card rounded-2xl shadow-elevated">
      {/* Araç Görseli */}
      <div className="relative h-48 w-full overflow-hidden rounded-t-2xl">
        <img
          src={car.imageUrl ?? getCarImage(car.brand, car.model)}
          alt={`${car.brand} ${car.model}`}
          className="w-full h-full object-cover object-center"
          onError={(e) => { (e.target as HTMLImageElement).style.display = "none"; }}
        />
        <div className="absolute inset-0 bg-gradient-to-b from-transparent via-transparent to-background/80" />
        {/* Blockchain badge üstte */}
        <div className="absolute top-3 left-3 flex items-center gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-success/15 backdrop-blur px-2.5 py-1 text-[11px] font-medium text-success ring-1 ring-success/30">
            <span className="h-1.5 w-1.5 rounded-full bg-success animate-pulse" />
            Blockchain'de doğrulandı
          </span>
          <span className="inline-flex items-center gap-1 rounded-full bg-primary/10 backdrop-blur px-2.5 py-1 text-[11px] font-medium text-primary-glow ring-1 ring-primary/30">
            <Hash className="h-3 w-3" /> Token #{car.tokenId}
          </span>
        </div>
      </div>

      <div
        className="absolute inset-0 opacity-20 pointer-events-none rounded-b-2xl"
        style={{ background: "var(--gradient-hero)", top: "192px" }}
      />
      <div className="relative p-6 sm:p-8">

        <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-tight">
          {car.brand} <span className="gradient-text">{car.model}</span>
        </h2>
        <p className="text-sm text-muted-foreground mt-1 font-mono">VIN {car.vin}</p>

        <div className="mt-6 grid grid-cols-2 sm:grid-cols-4 gap-3">
          <Stat icon={Calendar} label="Üretim Yılı" value={String(car.year)} />
          <Stat icon={MapPin} label="Plaka" value={car.plateNumber} />
          <Stat icon={Gauge} label="Güncel Km" value={car.currentMileage.toLocaleString("tr-TR")} />
          <Stat icon={Hash} label="Olay Sayısı" value={String(car.history.length)} />
          {car.color && <Stat icon={Palette} label="Renk" value={car.color} />}
          {car.fuelType && <Stat icon={Fuel} label="Yakıt" value={FUEL_TYPE_LABELS[car.fuelType]} />}
          {car.transmission && <Stat icon={Settings2} label="Vites" value={TRANSMISSION_LABELS[car.transmission]} />}
          {car.accidentCount !== undefined && (
            <div className={`rounded-lg px-3 py-2.5 ring-1 ${
              car.accidentCount === 0
                ? "bg-success/10 ring-success/30"
                : car.accidentCount < 3
                ? "bg-warning/10 ring-warning/30"
                : "bg-destructive/10 ring-destructive/30"
            }`}>
              <div className={`flex items-center gap-1 text-[10px] uppercase tracking-wider mb-1 ${
                car.accidentCount === 0 ? "text-success" : car.accidentCount < 3 ? "text-warning" : "text-destructive"
              }`}>
                <AlertTriangle className="h-3 w-3" /> Kaza
              </div>
              <div className={`font-display text-base font-semibold ${
                car.accidentCount === 0 ? "text-success" : car.accidentCount < 3 ? "text-warning" : "text-destructive"
              }`}>{car.accidentCount}</div>
            </div>
          )}
        </div>

        <div className="mt-5 pt-5 border-t border-border/60 flex flex-wrap items-center justify-between gap-2">
          <div className="text-xs text-muted-foreground">
            Güncel sahip:{" "}
            <span className="font-mono text-foreground">{shortAddr(car.currentOwner)}</span>
          </div>

          <div className="flex items-center gap-3">
            {isOwner && (
              <button
                onClick={() => setDialogOpen(true)}
                className="inline-flex items-center gap-1.5 rounded-lg bg-primary/15 px-3 py-1.5 text-xs font-semibold text-primary-glow ring-1 ring-primary/30 hover:bg-primary/25 transition"
              >
                <ArrowRightLeft className="h-3.5 w-3.5" />
                Sahip Devret
              </button>
            )}
            <a
              href={`https://amoy.polygonscan.com/tx/${car.mintTxHash}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 text-xs font-medium text-primary-glow hover:text-primary-glow/80 transition"
            >
              Polygonscan'de görüntüle →
            </a>
          </div>
        </div>
      </div>

      <TransferDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        car={car}
        onTransferred={onTransferred}
      />
    </div>
  );
}

function TransferDialog({
  open,
  onOpenChange,
  car,
  onTransferred,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  car: CarWithHistory;
  onTransferred?: () => void;
}) {
  const [toAddress, setToAddress] = useState("");
  const [status, setStatus] = useState<"idle" | "loading" | "success" | "error">("idle");
  const [txHash, setTxHash] = useState("");
  const [errMsg, setErrMsg] = useState("");
  const { transferCar, isPending } = useTransferCar();

  const isValidAddress = toAddress.startsWith("0x") && toAddress.length === 42;
  const busy = status === "loading" || isPending;

  const handleTransfer = async () => {
    setStatus("loading");
    setErrMsg("");
    const result = await transferCar({
      tokenId: car.tokenId,
      toAddress,
      currentMileage: car.currentMileage,
    });

    if (result.success) {
      setTxHash(result.txHash ?? "");
      setStatus("success");
      onTransferred?.();
    } else {
      setErrMsg(result.error ?? "Bilinmeyen hata");
      setStatus("error");
    }
  };

  const handleClose = (v: boolean) => {
    if (!busy) {
      onOpenChange(v);
      if (!v) {
        setTimeout(() => {
          setStatus("idle");
          setToAddress("");
          setTxHash("");
          setErrMsg("");
        }, 300);
      }
    }
  };

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="font-display text-lg">
            Araç Sahipliğini Devret
          </DialogTitle>
          <DialogDescription className="text-xs text-muted-foreground">
            {car.brand} {car.model} · Token #{car.tokenId}
          </DialogDescription>
        </DialogHeader>

        {status === "success" ? (
          <div className="flex flex-col items-center gap-4 py-6 text-center">
            <CheckCircle2 className="h-12 w-12 text-success" />
            <div>
              <p className="font-semibold text-success">Devir Tamamlandı!</p>
              <p className="mt-1 text-xs text-muted-foreground">
                NFT yeni sahibine aktarıldı ve geçmişe kaydedildi.
              </p>
            </div>
            {txHash && (
              <a
                href={`https://amoy.polygonscan.com/tx/${txHash}`}
                target="_blank"
                rel="noopener noreferrer"
                className="text-xs text-primary-glow underline break-all"
              >
                Polygonscan'de görüntüle →
              </a>
            )}
            <button
              onClick={() => handleClose(false)}
              className="mt-2 rounded-lg bg-primary px-5 py-2 text-sm font-semibold text-primary-foreground"
            >
              Kapat
            </button>
          </div>
        ) : (
          <div className="space-y-5 pt-2">
            {/* Current owner info */}
            <div className="rounded-xl bg-surface/60 ring-1 ring-border/50 px-4 py-3 text-xs space-y-1">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Mevcut Sahip</span>
                <span className="font-mono">{shortAddr(car.currentOwner)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Token ID</span>
                <span className="font-mono">#{car.tokenId}</span>
              </div>
            </div>

            {/* Arrow */}
            <div className="flex justify-center">
              <ArrowRightLeft className="h-5 w-5 text-primary-glow" />
            </div>

            {/* New owner input */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
                  Yeni Sahip Adresi
                </label>
                <button
                  type="button"
                  onClick={() => setToAddress(DEMO_CITIZEN_ADDRESS)}
                  className="text-[10px] font-medium text-primary-glow hover:underline"
                >
                  Demo: Bireysel Vatandaş
                </button>
              </div>
              <input
                type="text"
                value={toAddress}
                onChange={(e) => setToAddress(e.target.value.trim())}
                placeholder="0x..."
                disabled={busy}
                className="w-full rounded-lg bg-surface border border-border px-3 py-2.5 text-sm font-mono placeholder:text-muted-foreground/50 focus:outline-none focus:ring-2 focus:ring-primary/50 disabled:opacity-50"
              />
              {toAddress && !isValidAddress && (
                <p className="text-[11px] text-destructive">Geçerli bir Ethereum adresi girin (0x ile başlamalı, 42 karakter)</p>
              )}
            </div>

            {status === "error" && (
              <div className="flex items-start gap-2 rounded-lg bg-destructive/10 ring-1 ring-destructive/30 px-3 py-2.5 text-xs text-destructive">
                <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                <span>{errMsg}</span>
              </div>
            )}

            <div className="rounded-xl bg-warning/10 ring-1 ring-warning/30 px-3 py-2.5 text-xs text-warning">
              ⚠️ Bu işlem geri alınamaz. NFT kalıcı olarak yeni adrese aktarılır ve geçmişe sahip değişikliği olayı eklenir.
            </div>

            <div className="flex gap-3 pt-1">
              <button
                onClick={() => handleClose(false)}
                disabled={busy}
                className="flex-1 rounded-lg border border-border px-4 py-2.5 text-sm font-medium hover:bg-secondary/40 transition disabled:opacity-50"
              >
                İptal
              </button>
              <button
                onClick={handleTransfer}
                disabled={!isValidAddress || busy}
                className="flex-1 rounded-lg bg-gradient-to-r from-primary to-primary-glow px-4 py-2.5 text-sm font-semibold text-primary-foreground transition hover:opacity-90 disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center gap-2"
              >
                {busy ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    İşleniyor…
                  </>
                ) : (
                  <>
                    <ArrowRightLeft className="h-4 w-4" />
                    Devret
                  </>
                )}
              </button>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}

function Stat({
  icon: Icon,
  label,
  value,
}: {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  value: string;
}) {
  return (
    <div className="rounded-lg bg-surface/50 backdrop-blur px-3 py-2.5 ring-1 ring-border/50">
      <div className="flex items-center gap-1.5 text-[10px] uppercase tracking-wider text-muted-foreground">
        <Icon className="h-3 w-3" />
        {label}
      </div>
      <div className="mt-1 font-display text-base font-semibold tabular-nums">{value}</div>
    </div>
  );
}
