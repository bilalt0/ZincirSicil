import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { QRCodeSVG } from "qrcode.react";
import {
  ShieldCheck,
  Sparkles,
  Loader2,
  CheckCircle2,
  Copy,
  ExternalLink,
  Eye,
  Lock,
  Upload,
  FileCheck2,
} from "lucide-react";
import { useCarStore } from "@/lib/store";
import { useWallet } from "@/lib/wallet-store";
import { shortHash } from "@/lib/mock-chain";
import { toast } from "sonner";
import { useAccount } from "wagmi";
import { useWallets } from "@privy-io/react-auth";
import { useBlockchainMint } from "@/hooks/useMintCar";
import { IS_DEPLOYED } from "@/lib/contract";
import { getRoleFromAddress } from "@/lib/auth";
import { relayMintCar, isRelayerActive } from "@/lib/demo-relayer";

export const Route = createFileRoute("/mint")({
  head: () => ({
    meta: [
      { title: "Yeni Araç NFT Tescili — CarChain" },
      {
        name: "description",
        content:
          "Aracı blockchain'e mintleyin. VIN, marka, model bilgilerini girin ve değiştirilemez NFT geçmiş kaydını başlatın.",
      },
    ],
  }),
  component: MintPage,
});

interface FormState {
  vin: string;
  brand: string;
  model: string;
  year: string;
  plateNumber: string;
  initialMileage: string;
  ownerAddress: string;
  color: string;
  fuelType: string;
  transmission: string;
  accidentCount: string;
}

const INITIAL: FormState = {
  vin: "",
  brand: "",
  model: "",
  year: String(new Date().getFullYear()),
  plateNumber: "",
  initialMileage: "0",
  ownerAddress: "",
  color: "",
  fuelType: "",
  transmission: "",
  accidentCount: "0",
};

const mockExtracted = {
  vin: "WVWZZZ6RZKU999888",
  brand: "Volkswagen",
  model: "Golf",
  year: 2021,
  plateNumber: "06 VWG 001",
  initialMileage: 42000,
  color: "Beyaz",
  fuelType: "benzin",
  transmission: "otomatik",
  accidentCount: 0,
};

function MintPage() {
  const navigate = useNavigate();
  const mintCar = useCarStore((s) => s.mintCar);
  const { wallet, permissions } = useWallet();
  const { address: metamaskAddress, isConnected: wagmiConnected } = useAccount();
  const { wallets } = useWallets();
  const privyWallet = wallets.find((w) => w.walletClientType === "privy") ?? wallets[0];
  const privyAddress = privyWallet?.address as `0x${string}` | undefined;
  const { mintOnChain, isPending: isMinting } = useBlockchainMint();
  // Demo mock wallet takes priority — never use real blockchain when demo wallet is active
  const isDemoMode = !!wallet;
  const isBlockchainMode = !isDemoMode && IS_DEPLOYED && wagmiConnected && !!metamaskAddress;
  const [form, setForm] = useState<FormState>(INITIAL);
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState<{ tokenId: number; txHash: string } | null>(null);
  const [scanFile, setScanFile] = useState<string | null>(null);
  const [scanning, setScanning] = useState(false);
  const [scanDone, setScanDone] = useState(false);

  // Client-side auth guard
  const activeAddress = metamaskAddress ?? privyAddress;
  const chainRole = activeAddress ? getRoleFromAddress(activeAddress) : null;
  const isConnected = wallet !== null || !!privyAddress;
  const hasAccess = (permissions?.canMint ?? false) || chainRole === "tuvturk" || isBlockchainMode;

  useEffect(() => {
    if (!hasAccess && isConnected) {
      toast.error("Bu sayfaya erişim yetkiniz yok. TÜVTÜRK yetkilisi olarak giriş yapın.");
    }
  }, [hasAccess, isConnected]);

  const update = (k: keyof FormState) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
    setForm((s) => ({ ...s, [k]: e.target.value }));

  const handleScan = (file: File) => {
    setScanFile(file.name);
    setScanDone(false);
    setScanning(true);
    setTimeout(() => {
      setForm((s) => ({
        ...s,
        vin: mockExtracted.vin,
        brand: mockExtracted.brand,
        model: mockExtracted.model,
        year: String(mockExtracted.year),
        plateNumber: mockExtracted.plateNumber,
        initialMileage: String(mockExtracted.initialMileage),
        color: mockExtracted.color,
        fuelType: mockExtracted.fuelType,
        transmission: mockExtracted.transmission,
        accidentCount: String(mockExtracted.accidentCount),
      }));
      setScanning(false);
      setScanDone(true);
    }, 2000);
  };

  const isValid =
    form.vin.trim().length === 17 &&
    form.brand.trim() &&
    form.model.trim() &&
    Number(form.year) >= 1950 &&
    Number(form.year) <= 2030 &&
    form.plateNumber.trim();

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!wallet && !metamaskAddress && !privyAddress) {
      toast.error("Önce yetkili cüzdanınızı bağlayın.");
      return;
    }
    if (!isValid) {
      toast.error("Lütfen tüm alanları doğru doldurun.");
      return;
    }
    setSubmitting(true);
    try {
      if (isBlockchainMode) {
        const chainResult = await mintOnChain({
          vin: form.vin,
          brand: form.brand,
          model: form.model,
          year: Number(form.year),
          plateNumber: form.plateNumber,
          initialMileage: Number(form.initialMileage) || 0,
          ownerAddress: form.ownerAddress.trim() || undefined,
        });
        if (chainResult) {
          setResult(chainResult);
          toast.success(`NFT Polygon Amoy'da mintlendi — tx: ${chainResult.txHash.slice(0, 10)}…`);
        } else {
          toast.error("Blockchain işlemi başarısız.");
        }
      } else {
        await new Promise((r) => setTimeout(r, 600));
        const recorderAddr = wallet?.address ?? privyAddress ?? "0x0000000000000000000000000000000000000000";
        const recorderLabel = wallet?.label ?? "Yetkili";
        const out = mintCar({
          vin: form.vin,
          brand: form.brand,
          model: form.model,
          year: Number(form.year),
          plateNumber: form.plateNumber,
          initialMileage: Number(form.initialMileage) || 0,
          owner: form.ownerAddress.trim() || undefined,
          recordedBy: recorderAddr,
          recordedByLabel: recorderLabel,
          color: form.color || undefined,
          fuelType: (form.fuelType as any) || undefined,
          transmission: (form.transmission as any) || undefined,
          accidentCount: form.accidentCount ? Number(form.accidentCount) : undefined,
        });
        setResult(out);
        toast.success(`NFT mintlendi — Token #${out.tokenId}`);

        // Arka planda gerçek blockchain mint gönder (Polygonscan doğrulaması için)
        if (isRelayerActive()) {
          toast.loading("Polygon Amoy'a yazılıyor…", { id: "relay-mint" });
          const ownerTarget = form.ownerAddress.trim() || recorderAddr;
          relayMintCar({
            toAddress: ownerTarget,
            vin: form.vin,
            brand: form.brand,
            model: form.model,
            year: Number(form.year),
            plateNumber: form.plateNumber,
            initialMileage: Number(form.initialMileage) || 0,
          }).then((txHash) => {
            if (txHash) {
              // Gerçek hash'i store'a uygula
              const s = useCarStore.getState();
              const cars = new Map(s.cars);
              const car = cars.get(out.tokenId);
              if (car) cars.set(out.tokenId, { ...car, mintTxHash: txHash });
              const history = new Map(s.history);
              const evts = history.get(out.tokenId);
              if (evts && evts.length > 0) {
                const updated = [...evts];
                updated[0] = { ...updated[0], txHash };
                history.set(out.tokenId, updated);
              }
              useCarStore.setState({ cars, history });
              setResult((r) => r ? { ...r, txHash } : r);
              toast.success(
                `✅ Polygon Amoy'a mintlendi! tx: ${txHash.slice(0, 10)}…`,
                { id: "relay-mint", duration: 8000 }
              );
            } else {
              toast.dismiss("relay-mint");
            }
          });
        }
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Mint başarısız");
    } finally {
      setSubmitting(false);
    }
  };

  // Access denied view
  if (!hasAccess) {
    return (
      <div className="mx-auto max-w-7xl px-4 sm:px-6 py-20 sm:py-32 text-center">
        <div className="mx-auto mb-6 flex h-20 w-20 items-center justify-center rounded-full bg-destructive/10">
          <Lock className="h-10 w-10 text-destructive" />
        </div>
        <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight">
          Erişim Reddedildi
        </h1>
        <p className="mt-4 text-muted-foreground max-w-md mx-auto">
          {isConnected ? (
            <>
              Bağlı cüzdanınız (<strong>{wallet?.label}</strong>) bu sayfaya erişim yetkisine sahip değil.
              <br /><br />
              Bu sayfa sadece <strong>TÜVTÜRK yetkilileri</strong> tarafından erişilebilir.
            </>
          ) : (
            <>
              Bu sayfa sadece <strong>TÜVTÜRK yetkilileri</strong> tarafından erişilebilir.
              <br /><br />
              Lütfen yetkili bir cüzdan bağlayın.
            </>
          )}
        </p>
        <div className="mt-8 flex flex-col sm:flex-row gap-3 justify-center items-center">
          {!isConnected ? (
            <p className="text-sm text-muted-foreground">
              Sağ üstten <strong>"Cüzdan Bağla"</strong> butonuna tıklayarak TÜVTÜRK veya Fabrika rolü seçin.
            </p>
          ) : (
            <>
              <button
                onClick={() => navigate({ to: "/" })}
                className="inline-flex items-center justify-center rounded-lg bg-gradient-to-r from-primary to-primary-glow px-6 py-3 text-sm font-semibold text-primary-foreground transition hover:opacity-90 glow-primary"
              >
                Ana Sayfaya Dön
              </button>
              <p className="text-sm text-muted-foreground mt-2 sm:mt-0">
                Başka bir cüzdan için sağ üstten cüzdanı değiştirin.
              </p>
            </>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 py-10 sm:py-14">
      <div className="mb-8 max-w-2xl">
        <p className="text-[11px] uppercase tracking-[0.25em] text-primary-glow">
          Ekran 1 · Yetkili Tescil
        </p>
        <h1 className="mt-2 font-display text-4xl sm:text-5xl font-bold tracking-tight">
          Yeni Araç <span className="gradient-text">NFT'ye Dönüşüyor</span>
        </h1>
        <p className="mt-3 text-muted-foreground">
          TÜVTÜRK / Fabrika rolünde bağlı cüzdan ile aracın ilk on-chain kaydını oluşturun. Bu
          işlem geri alınamaz — araç bundan sonra blockchain'de yaşar.
        </p>
      </div>

      <div className="grid gap-8 lg:grid-cols-[1fr_400px]">
        {/* Form */}
        <form
          onSubmit={onSubmit}
          className="gradient-card rounded-2xl p-6 sm:p-8 shadow-card space-y-5"
        >
          {/* ─── Belge Tarama Bölümü ─── */}
          <div className="rounded-xl border border-dashed border-primary/40 bg-primary/5 p-4 space-y-3">
            <div className="flex items-center gap-2 text-sm font-semibold">
              <FileCheck2 className="h-4 w-4 text-primary-glow" />
              Belge Tarat — AI Otomatik Doldurur
            </div>
            <p className="text-[11px] text-muted-foreground">PDF, JPG veya PNG yükleyin — ruhsat / fatura okunur, form otomatik dolar.</p>

            <label className="block cursor-pointer">
              <input
                type="file"
                accept=".pdf,.jpg,.jpeg,.png"
                className="hidden"
                onChange={(e) => { const f = e.target.files?.[0]; if (f) handleScan(f); }}
              />
              <div className={`flex flex-col items-center justify-center gap-2 rounded-lg border border-dashed px-4 py-6 transition ${
                scanning ? "border-primary/60 bg-primary/10" : "border-border hover:border-primary/50 hover:bg-primary/5"
              }`}>
                {scanning ? (
                  <>
                    <Loader2 className="h-6 w-6 animate-spin text-primary-glow" />
                    <span className="text-xs text-primary-glow font-medium">AI belge analiz ediliyor...</span>
                  </>
                ) : (
                  <>
                    <Upload className="h-6 w-6 text-muted-foreground" />
                    <span className="text-xs text-muted-foreground">
                      {scanFile ? scanFile : "Dosya Seç / Tara"}
                    </span>
                  </>
                )}
              </div>
            </label>

            {scanDone && (
              <div className="flex items-center gap-2 rounded-lg bg-success/15 ring-1 ring-success/30 px-3 py-2 text-xs text-success animate-fade-up">
                <FileCheck2 className="h-4 w-4 shrink-0" />
                ✓ Belge başarıyla okundu — bilgiler otomatik dolduruldu. Kontrol edip onaylayın.
              </div>
            )}
          </div>

          {/* ─── Ana Alanlar ─── */}
          <div className="grid sm:grid-cols-2 gap-4">
            <Field label="VIN (Şasi No)" hint="17 karakter">
              <input type="text" value={form.vin} onChange={update("vin")} maxLength={17} placeholder="WVWZZZ6RZKU123456" className={inputCls} />
            </Field>
            <Field label="Plaka">
              <input type="text" value={form.plateNumber} onChange={update("plateNumber")} placeholder="34 ABC 123" className={inputCls} />
            </Field>
            <Field label="Marka">
              <input type="text" value={form.brand} onChange={update("brand")} placeholder="Volkswagen" className={inputCls} />
            </Field>
            <Field label="Model">
              <input type="text" value={form.model} onChange={update("model")} placeholder="Polo 1.0 TSI" className={inputCls} />
            </Field>
            <Field label="Üretim Yılı">
              <input type="number" value={form.year} onChange={update("year")} min={1950} max={2030} className={inputCls} />
            </Field>
            <Field label="Başlangıç Kilometresi">
              <input type="number" value={form.initialMileage} onChange={update("initialMileage")} min={0} className={inputCls} />
            </Field>
            <Field label="Renk">
              <input type="text" value={form.color} onChange={update("color")} placeholder="Beyaz" className={inputCls} />
            </Field>
            <Field label="Kaza Sayısı">
              <input type="number" value={form.accidentCount} onChange={update("accidentCount")} min={0} placeholder="0" className={inputCls} />
            </Field>
            <Field label="Yakıt Tipi">
              <select value={form.fuelType} onChange={update("fuelType")} className={inputCls}>
                <option value="">Seçin...</option>
                <option value="benzin">Benzinli</option>
                <option value="dizel">Dizel</option>
                <option value="hibrit">Hibrit</option>
                <option value="elektrik">Elektrik</option>
                <option value="lpg">LPG</option>
              </select>
            </Field>
            <Field label="Vites">
              <select value={form.transmission} onChange={update("transmission")} className={inputCls}>
                <option value="">Seçin...</option>
                <option value="manuel">Manuel</option>
                <option value="otomatik">Otomatik</option>
                <option value="yari_otomatik">Yarı Otomatik</option>
              </select>
            </Field>
          </div>

          <Field label="Sahip Cüzdan Adresi" hint="Boş bırakırsanız demo cüzdan üretilir">
            <input
              type="text"
              value={form.ownerAddress}
              onChange={update("ownerAddress")}
              placeholder="0x..."
              className={`${inputCls} font-mono text-sm`}
            />
          </Field>

          <div className="pt-2 flex items-center justify-between flex-wrap gap-3">
            <div className="text-xs text-muted-foreground inline-flex items-center gap-1.5">
              <ShieldCheck className="h-3.5 w-3.5 text-success" />
              {isBlockchainMode
                ? `${metamaskAddress ? `MetaMask: ${metamaskAddress.slice(0, 8)}…` : `Privy: ${privyAddress?.slice(0, 8)}…`}`
                : wallet
                  ? `Yazan: ${wallet.label}`
                  : "Cüzdan bağlı değil"}
            </div>
            <button
              type="submit"
              disabled={submitting || isMinting || !!result}
              className="inline-flex items-center gap-2 rounded-lg bg-gradient-to-r from-primary to-primary-glow px-6 py-3 text-sm font-semibold text-primary-foreground transition hover:opacity-90 glow-primary disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {submitting || isMinting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  {isBlockchainMode ? "Polygon Amoy'da işleniyor…" : "Blockchain'e yazılıyor…"}
                </>
              ) : result ? (
                <>
                  <CheckCircle2 className="h-4 w-4" />
                  Mintlendi
                </>
              ) : (
                <>
                  <Sparkles className="h-4 w-4" />
                  Aracı NFT'leştir
                </>
              )}
            </button>
          </div>
        </form>

        {/* Preview / Result */}
        <aside className="space-y-4">
          {result ? (
            <ResultCard
              tokenId={result.tokenId}
              txHash={result.txHash}
              onView={() => navigate({ to: "/car/$id", params: { id: String(result.tokenId) } })}
              onReset={() => {
                setResult(null);
                setForm(INITIAL);
              }}
            />
          ) : (
            <PreviewCard form={form} />
          )}
        </aside>
      </div>
    </div>
  );
}

const inputCls =
  "w-full rounded-lg bg-input border border-border px-3.5 py-2.5 text-sm text-foreground placeholder:text-muted-foreground/60 focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary/50 transition";

function Field({
  label,
  hint,
  children,
}: {
  label: string;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <label className="block">
      <div className="flex items-baseline justify-between mb-1.5">
        <span className="text-xs font-medium text-foreground/80">{label}</span>
        {hint && <span className="text-[10px] text-muted-foreground">{hint}</span>}
      </div>
      {children}
    </label>
  );
}

function PreviewCard({ form }: { form: FormState }) {
  const filled = form.brand || form.model || form.plateNumber;
  return (
    <div className="gradient-card rounded-2xl p-6 shadow-card sticky top-20">
      <div className="text-[10px] uppercase tracking-[0.25em] text-muted-foreground">
        NFT Önizleme
      </div>
      <div className="mt-4 aspect-[3/4] rounded-xl bg-gradient-to-br from-primary/30 via-surface to-accent/20 ring-1 ring-border p-5 flex flex-col justify-between relative overflow-hidden">
        <div
          className="absolute inset-0 opacity-30"
          style={{ background: "var(--gradient-mesh)" }}
        />
        <div className="relative">
          <div className="flex items-center gap-1.5">
            <ShieldCheck className="h-3.5 w-3.5 text-primary-glow" />
            <span className="text-[10px] font-semibold uppercase tracking-wider text-primary-glow">
              CarChain
            </span>
          </div>
          <div className="mt-6">
            <div className="font-display text-2xl font-bold leading-tight">
              {form.brand || "Marka"}
            </div>
            <div className="font-display text-lg text-muted-foreground">
              {form.model || "Model"}
            </div>
          </div>
        </div>
        <div className="relative space-y-1.5">
          <Row label="Yıl" value={form.year || "—"} />
          <Row label="Plaka" value={form.plateNumber || "—"} />
          <Row label="Km" value={form.initialMileage || "0"} />
          <Row
            label="VIN"
            value={form.vin ? `${form.vin.slice(0, 6)}…${form.vin.slice(-4)}` : "—"}
            mono
          />
        </div>
      </div>
      {!filled && (
        <p className="mt-3 text-[11px] text-center text-muted-foreground">
          Form doldurulduğunda kart önizleniyor
        </p>
      )}
    </div>
  );
}

function Row({ label, value, mono }: { label: string; value: string; mono?: boolean }) {
  return (
    <div className="flex justify-between items-baseline border-t border-border/40 pt-1.5">
      <span className="text-[10px] uppercase tracking-wider text-muted-foreground">{label}</span>
      <span className={`text-xs font-medium ${mono ? "font-mono" : ""}`}>{value}</span>
    </div>
  );
}

function ResultCard({
  tokenId,
  txHash,
  onView,
  onReset,
}: {
  tokenId: number;
  txHash: string;
  onView: () => void;
  onReset: () => void;
}) {
  const qrValue =
    typeof window !== "undefined"
      ? `${window.location.origin}/car/${tokenId}`
      : `https://carchain.app/car/${tokenId}`;

  const downloadQR = () => {
    const svg = document.querySelector<SVGSVGElement>("#mint-qr svg");
    if (!svg) return;
    const data = new XMLSerializer().serializeToString(svg);
    const blob = new Blob([data], { type: "image/svg+xml;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `carchain-token-${tokenId}.svg`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="gradient-card rounded-2xl p-6 shadow-elevated animate-fade-up">
      <div className="flex items-center gap-2 text-success">
        <CheckCircle2 className="h-5 w-5" />
        <span className="font-display font-semibold">Tescil Tamamlandı</span>
      </div>
      <div className="mt-4 flex items-baseline gap-2">
        <span className="text-xs text-muted-foreground">Token ID</span>
        <span className="font-display text-3xl font-bold gradient-text">#{tokenId}</span>
      </div>
      <div className="mt-2 text-[11px] text-muted-foreground font-mono break-all">
        tx: {shortHash(txHash)}
      </div>

      <div id="mint-qr" className="mt-5 rounded-xl bg-white p-4 flex items-center justify-center">
        <QRCodeSVG value={qrValue} size={180} level="M" includeMargin={false} />
      </div>
      <p className="mt-2 text-[11px] text-center text-muted-foreground">
        Bu QR aracın kalıcı kimliğidir
      </p>

      <div className="mt-5 grid grid-cols-2 gap-2">
        <button
          onClick={downloadQR}
          className="rounded-lg glass px-3 py-2.5 text-xs font-medium hover:bg-secondary/50 transition inline-flex items-center justify-center gap-1.5"
        >
          <Copy className="h-3.5 w-3.5" />
          QR İndir
        </button>
        <button
          onClick={onView}
          className="rounded-lg bg-gradient-to-r from-primary to-primary-glow px-3 py-2.5 text-xs font-semibold text-primary-foreground hover:opacity-90 transition inline-flex items-center justify-center gap-1.5"
        >
          <Eye className="h-3.5 w-3.5" />
          Aracı Gör
        </button>
      </div>
      <a
        href={`https://amoy.polygonscan.com/tx/${txHash}`}
        target="_blank"
        rel="noopener noreferrer"
        className="mt-3 inline-flex items-center gap-1 text-[11px] text-muted-foreground hover:text-primary-glow transition"
      >
        <ExternalLink className="h-3 w-3" />
        Polygonscan'de doğrula
      </a>
      <button
        onClick={onReset}
        className="mt-4 w-full text-xs text-muted-foreground hover:text-foreground transition"
      >
        Yeni araç mintle
      </button>
    </div>
  );
}
