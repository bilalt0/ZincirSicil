import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState, useRef, useEffect } from "react";
import { Search, ScanLine, X, Sparkles } from "lucide-react";
import { useCarStore } from "@/lib/store";
import { getCarImage } from "@/lib/types";
import { toast } from "sonner";
import { IS_DEPLOYED } from "@/lib/contract";
import { useChainTotalSupply } from "@/hooks/useCarContract";

export const Route = createFileRoute("/query")({
  head: () => ({
    meta: [
      { title: "Araç Sorgula — CarChain" },
      {
        name: "description",
        content:
          "QR kod okutun veya VIN/Token ID girin — aracın tüm blockchain geçmişini saniyeler içinde görün.",
      },
    ],
  }),
  component: QueryPage,
});

function QueryPage() {
  const navigate = useNavigate();
  const findByQuery = useCarStore((s) => s.findByQuery);
  const cars = useCarStore((s) => s.cars);
  const chainTotal = useChainTotalSupply();
  const totalCount = IS_DEPLOYED ? chainTotal : cars.size;
  const [query, setQuery] = useState("");
  const [scannerOpen, setScannerOpen] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const car = findByQuery(query);
    if (!car) {
      toast.error("Araç bulunamadı. VIN, Token ID veya plaka deneyin.");
      return;
    }
    navigate({ to: "/car/$id", params: { id: String(car.tokenId) } });
  };

  const goToCar = (tokenId: number) => {
    navigate({ to: "/car/$id", params: { id: String(tokenId) } });
  };

  return (
    <div className="mx-auto max-w-5xl px-4 sm:px-6 py-12 sm:py-20">
      <div className="text-center max-w-2xl mx-auto mb-10">
        <p className="text-[11px] uppercase tracking-[0.25em] text-primary-glow">
          Ekran 3 · Alıcı Sorgu
        </p>
        <h1 className="mt-3 font-display text-4xl sm:text-6xl font-bold tracking-tight">
          Aracın <span className="gradient-text">tüm hayat hikayesi</span>
        </h1>
        <p className="mt-4 text-muted-foreground">
          Cüzdan bağlamaya gerek yok. QR'ı okutun veya araç kimliğini girin — geçmiş ve AI fiyat
          tahmini önünüze gelsin.
        </p>
      </div>

      <div className="gradient-card rounded-2xl p-6 sm:p-8 shadow-elevated">
        <form onSubmit={handleSubmit} className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="VIN, Token ID veya Plaka"
              className="w-full rounded-xl bg-input border border-border pl-12 pr-4 py-3.5 text-base focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary/50 transition"
            />
          </div>
          <button
            type="submit"
            className="rounded-xl bg-gradient-to-r from-primary to-primary-glow px-6 py-3.5 text-sm font-semibold text-primary-foreground hover:opacity-90 transition glow-primary"
          >
            Sorgula
          </button>
          <button
            type="button"
            onClick={() => setScannerOpen(true)}
            className="rounded-xl glass px-5 py-3.5 text-sm font-medium hover:bg-secondary/50 transition inline-flex items-center justify-center gap-2"
          >
            <ScanLine className="h-4 w-4" />
            QR Okut
          </button>
        </form>

        <div className="mt-5 text-xs text-muted-foreground text-center">
          Demo: <span className="font-mono text-foreground/80">WVWZZZ6RZKU123456</span> veya
          token <span className="font-mono text-foreground/80">1</span> ·{" "}
          <span className="font-mono text-foreground/80">34 ABC 123</span>
        </div>
      </div>

      {/* Cars index */}
      {cars.size > 0 && (
        <div className="mt-12">
          <div className="flex items-baseline justify-between mb-4">
            <h2 className="font-display text-lg font-semibold">Sistemdeki Araçlar</h2>
            <span className="text-xs text-muted-foreground">{totalCount} kayıt</span>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {Array.from(cars.values()).map((car) => (
              <button
                key={car.tokenId}
                onClick={() => goToCar(car.tokenId)}
                className="text-left gradient-card rounded-xl overflow-hidden shadow-card hover:shadow-elevated hover:-translate-y-0.5 transition-all group"
              >
                {/* Thumbnail */}
                <div className="relative h-20 w-full overflow-hidden">
                  <img
                    src={car.imageUrl ?? getCarImage(car.brand, car.model)}
                    alt={`${car.brand} ${car.model}`}
                    className="w-full h-full object-cover object-center group-hover:scale-105 transition-transform duration-300"
                    onError={(e) => { (e.target as HTMLImageElement).style.display = "none"; }}
                  />
                  <div className="absolute inset-0 bg-gradient-to-b from-transparent to-background/70" />
                  <span className="absolute bottom-1.5 left-2.5 text-[10px] font-medium text-primary-glow">
                    #{car.tokenId}
                  </span>
                </div>
                {/* Info */}
                <div className="p-4">
                  <div className="flex items-baseline justify-between gap-2 mb-1">
                    <div className="font-display font-semibold leading-tight">
                      {car.brand} {car.model}
                    </div>
                  </div>
                  <div className="text-xs text-muted-foreground flex flex-wrap gap-x-2 gap-y-0.5">
                    <span>{car.year}</span>
                    <span>·</span>
                    <span>{car.plateNumber}</span>
                  </div>
                  <div className="mt-3 inline-flex items-center gap-1 text-xs text-primary-glow group-hover:gap-2 transition-all">
                    Geçmişi gör <Sparkles className="h-3 w-3" />
                  </div>
                </div>
              </button>
            ))}
          </div>
        </div>
      )}

      {scannerOpen && (
        <ScannerModal
          onClose={() => setScannerOpen(false)}
          onResult={(text) => {
            setScannerOpen(false);
            // Try to extract token id from URL or use raw text
            const match = text.match(/\/car\/(\d+)/);
            const value = match ? match[1] : text;
            const car = findByQuery(value);
            if (car) {
              navigate({ to: "/car/$id", params: { id: String(car.tokenId) } });
            } else {
              toast.error(`Eşleşen araç bulunamadı: ${value}`);
            }
          }}
        />
      )}
    </div>
  );
}

function ScannerModal({
  onClose,
  onResult,
}: {
  onClose: () => void;
  onResult: (text: string) => void;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let stopped = false;
    let scanner: { stop: () => Promise<void>; clear: () => void } | null = null;

    (async () => {
      try {
        const { Html5Qrcode } = await import("html5-qrcode");
        if (stopped) return;
        const id = "carchain-qr-reader";
        const instance = new Html5Qrcode(id);
        scanner = instance as unknown as typeof scanner;
        await instance.start(
          { facingMode: "environment" },
          { fps: 10, qrbox: { width: 240, height: 240 } },
          (decodedText) => {
            instance
              .stop()
              .then(() => {
                onResult(decodedText);
              })
              .catch(() => onResult(decodedText));
          },
          () => {
            // ignore per-frame failures
          }
        );
      } catch (err) {
        setError(
          err instanceof Error ? err.message : "Kamera açılamadı. Manuel girişi kullanın."
        );
      }
    })();

    return () => {
      stopped = true;
      if (scanner) {
        scanner.stop().catch(() => {});
      }
    };
  }, [onResult]);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-background/80 backdrop-blur-sm animate-fade-in">
      <div className="w-full max-w-md gradient-card rounded-2xl shadow-elevated overflow-hidden">
        <div className="flex items-center justify-between p-4 border-b border-border">
          <div className="flex items-center gap-2">
            <ScanLine className="h-4 w-4 text-primary-glow" />
            <h3 className="font-display font-semibold text-sm">QR Kod Okut</h3>
          </div>
          <button onClick={onClose} className="p-1 rounded hover:bg-secondary/50 transition">
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="p-4">
          {error ? (
            <div className="text-sm text-destructive p-4 text-center">{error}</div>
          ) : (
            <div
              id="carchain-qr-reader"
              ref={containerRef}
              className="rounded-lg overflow-hidden bg-black/40 aspect-square"
            />
          )}
          <p className="mt-3 text-[11px] text-muted-foreground text-center">
            Kamerayı QR koda doğrultun — otomatik tanınır
          </p>
        </div>
      </div>
    </div>
  );
}
