import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { Search, Loader2, CheckCircle2, FilePlus2, AlertCircle, Lock, Car, ShieldAlert, UserCircle, Plus, X, Eye } from "lucide-react";
import { useCarStore } from "@/lib/store";
import { useWallet } from "@/lib/wallet-store";
import type { CarWithHistory, EventType, PanelId, PanelCondition, UnrecordedPartFlag } from "@/lib/types";
import { EVENT_LABELS, PANEL_LABELS, ALL_PANEL_IDS, createDefaultPanelStatus } from "@/lib/types";
import { Timeline } from "@/components/Timeline";
import { CarDiagram } from "@/components/CarDiagram";
import { PanelEditModal } from "@/components/PanelEditModal";
import { toast } from "sonner";
import { useAccount } from "wagmi";
import { useWallets } from "@privy-io/react-auth";
import { useBlockchainAddEvent } from "@/hooks/useAddEvent";
import { IS_DEPLOYED } from "@/lib/contract";
import { relayAddEvent, isRelayerActive } from "@/lib/demo-relayer";
import { RECORDERS } from "@/lib/mock-chain";
import { EventPreviewModal, type EventPreviewData } from "@/components/EventPreviewModal";

export const Route = createFileRoute("/event")({
  head: () => ({
    meta: [
      { title: "Olay Ekle — Sanayici / Sigorta Paneli — CarChain" },
      {
        name: "description",
        content:
          "Yetkili kurum olarak araca kaza, parça değişimi, servis veya muayene kaydı ekleyin. Tüm kayıtlar blockchain'e mühürlenir.",
      },
    ],
  }),
  component: EventPage,
});

const EVENT_OPTIONS: { value: EventType; label: string }[] = [
  { value: "INSPECTION", label: EVENT_LABELS.INSPECTION },
  { value: "ACCIDENT", label: EVENT_LABELS.ACCIDENT },
  { value: "PART_CHANGE", label: EVENT_LABELS.PART_CHANGE },
  { value: "SERVICE", label: EVENT_LABELS.SERVICE },
  { value: "EXPERTISE", label: EVENT_LABELS.EXPERTISE },
  { value: "OWNER_CHANGE", label: EVENT_LABELS.OWNER_CHANGE },
];

function EventPage() {
  const navigate = useNavigate();
  const { wallet, permissions } = useWallet();
  const findByQuery = useCarStore((s) => s.findByQuery);
  const addEvent = useCarStore((s) => s.addEvent);
  const { address: metamaskAddress, isConnected: wagmiConnected } = useAccount();
  const { wallets } = useWallets();
  const privyWallet = wallets.find((w) => w.walletClientType === "privy") ?? wallets[0];
  const privyAddress = privyWallet?.address as `0x${string}` | undefined;
  const { addEventOnChain, isPending: isChainPending } = useBlockchainAddEvent();
  const isBlockchainMode = !wallet && IS_DEPLOYED && wagmiConnected && !!metamaskAddress;

  // Client-side auth guard
  const isConnected = wallet !== null || !!metamaskAddress || !!privyAddress;
  const hasAccess = (permissions?.canAddEvent ?? false) || isBlockchainMode;

  useEffect(() => {
    if (!hasAccess && isConnected) {
      toast.error("Bu sayfaya erişim yetkiniz yok. Yetkili servis/sigorta olarak giriş yapın.");
    }
  }, [hasAccess, isConnected]);

  const [query, setQuery] = useState("");
  const [foundCar, setFoundCar] = useState<CarWithHistory | null>(null);
  const [searchedNotFound, setSearchedNotFound] = useState(false);

  const [eventType, setEventType] = useState<EventType>("INSPECTION");
  const [mileage, setMileage] = useState("");
  const [description, setDescription] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [fileName, setFileName] = useState<string | null>(null);
  const history = useCarStore((s) => s.history); // re-render trigger

  // Panel diyagram state
  const [pendingPanelUpdates, setPendingPanelUpdates] = useState<Partial<Record<PanelId, PanelCondition>>>({});
  const [selectedPanel, setSelectedPanel] = useState<PanelId | null>(null);
  const [modalOpen, setModalOpen] = useState(false);

  // Diyagramı TÜVTÜRK, servis ve ekspertiz düzenleyebilir
  const canEditDiagram = !!(wallet && (permissions?.role === "tuvturk" || permissions?.role === "service" || permissions?.role === "expertiz"));

  // Çalışan bilgisi (wallet'tan otomatik doldur)
  const isExpertiz = permissions?.role === "expertiz";
  const isTuvturk = permissions?.role === "tuvturk";
  const showEmployeeForm = isExpertiz || isTuvturk;

  // Wallet adresine göre bilinen çalışan bilgisini bul
  const knownEmployee = Object.values(RECORDERS).find(
    (r) => r.address.toLowerCase() === (wallet?.address ?? "").toLowerCase()
  )?.employee;

  const [employeeName, setEmployeeName] = useState(knownEmployee?.fullName ?? "");
  const [employeeBadge, setEmployeeBadge] = useState(knownEmployee?.badgeNumber ?? "");

  // Kayıt dışı parça tespiti (sadece ekspertiz)
  const [unrecordedParts, setUnrecordedParts] = useState<UnrecordedPartFlag[]>([]);
  const [newUnrecordedPart, setNewUnrecordedPart] = useState<{ partId: PanelId; note: string; severity: UnrecordedPartFlag["severity"] }>({
    partId: "arka_tampon",
    note: "",
    severity: "medium",
  });

  // wallet değişince otomatik doldur
  useEffect(() => {
    if (knownEmployee) {
      setEmployeeName(knownEmployee.fullName);
      setEmployeeBadge(knownEmployee.badgeNumber);
    }
  }, [wallet?.address]);

  // Ön izleme modal state
  const [previewOpen, setPreviewOpen] = useState(false);
  const [previewData, setPreviewData] = useState<EventPreviewData | null>(null);

  // Refresh foundCar reactively when history changes
  const liveCar = useMemo(() => {
    if (!foundCar) return null;
    return useCarStore.getState().getCar(foundCar.tokenId);
  }, [foundCar?.tokenId, history]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    setSearchedNotFound(false);
    const car = findByQuery(query);
    if (!car) {
      setFoundCar(null);
      setSearchedNotFound(true);
      return;
    }
    setFoundCar(car);
    setMileage(String(car.currentMileage));
  };

  // Katman 1: Form doğrulama → ön izleme modalını aç (blockchain'e henüz yazma)
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!wallet && !metamaskAddress && !privyAddress) {
      toast.error("Önce yetkili cüzdanınızı bağlayın.");
      return;
    }
    if (!liveCar) {
      toast.error("Önce bir araç bulun.");
      return;
    }
    if (Number(mileage) < liveCar.currentMileage) {
      toast.error(`Km değeri mevcut km'den (${liveCar.currentMileage.toLocaleString("tr-TR")}) küçük olamaz.`);
      return;
    }
    if (description.trim().length < 5) {
      toast.error("Açıklama çok kısa (en az 5 karakter).");
      return;
    }

    // Ön izleme verisini hazırla ve modalı aç
    setPreviewData({
      eventType,
      mileage: Number(mileage),
      description,
      panelUpdates: pendingPanelUpdates,
      employeeName,
      employeeBadge,
      showEmployeeForm,
      unrecordedParts: isExpertiz ? unrecordedParts : [],
      isExpertiz,
      fileName,
      recorderLabel: wallet?.label ?? "Yetkili",
      recorderAddress: wallet?.address ?? privyAddress ?? "0x0000000000000000000000000000000000000000",
      car: liveCar,
    });
    setPreviewOpen(true);
  };

  // Katman 2: Kullanıcı ön izlemede "Onayla" → gerçek blockchain yazımı
  const handleConfirm = async () => {
    if (!liveCar) return;
    setSubmitting(true);
    try {
      if (isBlockchainMode) {
        const txHash = await addEventOnChain({
          tokenId: liveCar.tokenId,
          eventType,
          mileage: Number(mileage),
          description: description.trim(),
        });
        if (txHash) {
          toast.success(`Olay Polygon Amoy'a yazıldı — tx: ${txHash.slice(0, 10)}…`);
        } else {
          toast.error("Blockchain işlemi başarısız.");
        }
      } else {
        addEvent({
          tokenId: liveCar.tokenId,
          eventType,
          mileage: Number(mileage),
          description: description.trim(),
          recordedBy: wallet?.address ?? privyAddress ?? "0x0000000000000000000000000000000000000000",
          recordedByLabel: wallet?.label ?? "Yetkili",
          panelUpdates: Object.keys(pendingPanelUpdates).length > 0 ? pendingPanelUpdates : undefined,
          employeeInfo: showEmployeeForm && employeeName.trim()
            ? { fullName: employeeName.trim(), badgeNumber: employeeBadge.trim(), institution: wallet?.label ?? "Yetkili" }
            : undefined,
          unrecordedParts: isExpertiz && unrecordedParts.length > 0 ? unrecordedParts : undefined,
        });

        if (isRelayerActive()) {
          toast.loading("Polygon Amoy'a yazılıyor…", { id: "relay" });
          relayAddEvent({
            tokenId: liveCar.tokenId,
            eventType,
            mileage: Number(mileage),
            description: Object.keys(pendingPanelUpdates).length > 0
              ? `${description.trim()} | Panel: ${JSON.stringify(pendingPanelUpdates)}`
              : description.trim(),
          }).then((txHash) => {
            if (txHash) {
              const store = useCarStore.getState();
              const events = store.history.get(liveCar.tokenId) ?? [];
              if (events.length > 0) {
                const updated = [...events];
                updated[updated.length - 1] = { ...updated[updated.length - 1], txHash };
                useCarStore.setState((s) => {
                  const h = new Map(s.history);
                  h.set(liveCar.tokenId, updated);
                  return { history: h };
                });
              }
              toast.success(`✅ Polygon Amoy'a yazıldı! tx: ${txHash.slice(0, 10)}…`, { id: "relay", duration: 6000 });
            } else {
              toast.dismiss("relay");
            }
          });
        } else {
          toast.success("Olay blockchain'e yazıldı");
        }
      }

      // Formu temizle ve modalı kapat
      setPreviewOpen(false);
      setPreviewData(null);
      setDescription("");
      setFileName(null);
      setPendingPanelUpdates({});
      setUnrecordedParts([]);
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
              Bu sayfa sadece <strong>yetkili servisler ve sigorta şirketleri</strong> tarafından erişilebilir.
            </>
          ) : (
            <>
              Bu sayfa sadece <strong>yetkili servisler ve sigorta şirketleri</strong> tarafından erişilebilir.
              <br /><br />
              Lütfen yetkili bir cüzdan bağlayın.
            </>
          )}
        </p>
        <div className="mt-8 flex flex-col sm:flex-row gap-3 justify-center items-center">
          {!isConnected ? (
            <p className="text-sm text-muted-foreground">
              Sağ üstten <strong>"Cüzdan Bağla"</strong> butonuna tıklayarak sigorta veya ekspertiz rolü seçin.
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
          Ekran 2 · Yetkili Olay Kaydı
        </p>
        <h1 className="mt-2 font-display text-4xl sm:text-5xl font-bold tracking-tight">
          Sanayici / Sigorta <span className="gradient-text">Paneli</span>
        </h1>
        <p className="mt-3 text-muted-foreground">
          Aracı VIN, Token ID veya plakayla bulun ve yaşadığı olayı (kaza, parça, servis,
          muayene) blockchain'e ekleyin.
        </p>
      </div>

      <div className="grid gap-8 lg:grid-cols-[1fr_1.1fr]">
        {/* Left: search + form */}
        <div className="space-y-6">
          {/* Search */}
          <div className="gradient-card rounded-2xl p-6 shadow-card">
            <form onSubmit={handleSearch} className="flex gap-2">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <input
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="VIN, Token ID veya Plaka"
                  className="w-full rounded-lg bg-input border border-border pl-10 pr-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary/50 transition"
                />
              </div>
              <button
                type="submit"
                className="rounded-lg bg-gradient-to-r from-primary to-primary-glow px-5 py-2.5 text-sm font-semibold text-primary-foreground hover:opacity-90 transition"
              >
                Bul
              </button>
            </form>

            <div className="mt-3 text-[11px] text-muted-foreground">
              Demo: <span className="font-mono">WVWZZZ6RZKU123456</span> ·{" "}
              <span className="font-mono">1</span> ·{" "}
              <span className="font-mono">34 ABC 123</span>
            </div>

            {searchedNotFound && (
              <div className="mt-4 flex items-start gap-2 rounded-lg bg-destructive/10 ring-1 ring-destructive/30 p-3 text-sm text-destructive">
                <AlertCircle className="h-4 w-4 mt-0.5 shrink-0" />
                <div>Araç bulunamadı. VIN/Token ID/Plaka kontrol edin.</div>
              </div>
            )}

            {liveCar && (
              <div className="mt-4 rounded-xl bg-surface/60 ring-1 ring-border p-4 animate-fade-up">
                <div className="flex items-baseline justify-between gap-2 mb-1">
                  <span className="font-display font-semibold">
                    {liveCar.brand} {liveCar.model}
                  </span>
                  <span className="text-xs text-primary-glow">#{liveCar.tokenId}</span>
                </div>
                <div className="text-xs text-muted-foreground flex flex-wrap gap-x-3">
                  <span>{liveCar.year}</span>
                  <span>{liveCar.plateNumber}</span>
                  <span>{liveCar.currentMileage.toLocaleString("tr-TR")} km</span>
                  <span>{liveCar.history.length} olay</span>
                </div>
              </div>
            )}
          </div>

          {/* Event form */}
          {liveCar && (
            <form
              onSubmit={handleSubmit}
              className="gradient-card rounded-2xl p-6 shadow-card space-y-4 animate-fade-up"
            >
              <div className="flex items-center gap-2 mb-1">
                <FilePlus2 className="h-4 w-4 text-primary-glow" />
                <h3 className="font-display font-semibold">Yeni Olay</h3>
              </div>

              <label className="block">
                <span className="text-xs font-medium text-foreground/80 mb-1.5 block">
                  Olay Tipi
                </span>
                <select
                  value={eventType}
                  onChange={(e) => setEventType(e.target.value as EventType)}
                  className="w-full rounded-lg bg-input border border-border px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary/50"
                >
                  {EVENT_OPTIONS.map((o) => (
                    <option key={o.value} value={o.value}>
                      {o.label}
                    </option>
                  ))}
                </select>
              </label>

              <label className="block">
                <span className="text-xs font-medium text-foreground/80 mb-1.5 block">
                  Güncel Kilometre
                </span>
                <input
                  type="number"
                  value={mileage}
                  onChange={(e) => setMileage(e.target.value)}
                  min={liveCar.currentMileage}
                  className="w-full rounded-lg bg-input border border-border px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary/50"
                />
                <span className="text-[10px] text-muted-foreground mt-1 block">
                  Mevcut: {liveCar.currentMileage.toLocaleString("tr-TR")} km
                </span>
              </label>

              <label className="block">
                <span className="text-xs font-medium text-foreground/80 mb-1.5 block">
                  Açıklama
                </span>
                <textarea
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  rows={3}
                  placeholder="Örn: Sol ön çamurluk değiştirildi, orijinal yedek parça kullanıldı."
                  className="w-full rounded-lg bg-input border border-border px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary/50 resize-none"
                />
              </label>

              <label className="block">
                <span className="text-xs font-medium text-foreground/80 mb-1.5 block">
                  Belge Yükle{" "}
                  <span className="text-[10px] text-muted-foreground">
                    (IPFS — opsiyonel, demoda mock)
                  </span>
                </span>
                <div className="flex items-center gap-2">
                  <label className="flex-1 cursor-pointer rounded-lg bg-input border border-dashed border-border px-3.5 py-2.5 text-sm text-muted-foreground hover:border-primary/50 transition">
                    <input
                      type="file"
                      onChange={(e) => setFileName(e.target.files?.[0]?.name ?? null)}
                      className="hidden"
                    />
                    {fileName ? (
                      <span className="text-foreground">{fileName}</span>
                    ) : (
                      "Dosya seç…"
                    )}
                  </label>
                </div>
              </label>

              {/* Panel uyarısı */}
              {Object.keys(pendingPanelUpdates).length > 0 && (
                <div className="rounded-lg bg-warning/10 ring-1 ring-warning/30 px-3 py-2 text-[11px] text-warning">
                  ⚠️ {Object.keys(pendingPanelUpdates).length} panel güncellemesi bu kayıtla birlikte blockchain'e yazılacak
                </div>
              )}

              {/* Çalışan kimliği (TÜVtürk / Ekspertiz için) */}
              {showEmployeeForm && (
                <div className="rounded-xl bg-surface/50 ring-1 ring-border/60 p-4 space-y-3">
                  <div className="flex items-center gap-2 text-xs font-semibold text-foreground/80">
                    <UserCircle className="h-4 w-4 text-primary-glow" />
                    Yetkili Çalışan Bilgisi
                    <span className="text-[10px] text-muted-foreground font-normal ml-1">
                      (Vatandaştan gizlenir — sadece yetkililer görür)
                    </span>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <label className="block col-span-2">
                      <span className="text-[10px] font-medium text-foreground/70 mb-1 block">Ad Soyad</span>
                      <input
                        type="text"
                        value={employeeName}
                        onChange={(e) => setEmployeeName(e.target.value)}
                        placeholder="Ahmet Yılmaz"
                        className="w-full rounded-lg bg-input border border-border px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/50"
                      />
                    </label>
                    <label className="block col-span-2">
                      <span className="text-[10px] font-medium text-foreground/70 mb-1 block">
                        {isExpertiz ? "Lisans Numarası" : "Sicil Numarası"}
                      </span>
                      <input
                        type="text"
                        value={employeeBadge}
                        onChange={(e) => setEmployeeBadge(e.target.value)}
                        placeholder={isExpertiz ? "EXP-LIC-2024-XXXX" : "TUV-2024-XXXXX"}
                        className="w-full rounded-lg bg-input border border-border px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/50"
                      />
                    </label>
                  </div>
                </div>
              )}

              {/* Kayıt dışı parça tespiti (sadece ekspertiz) */}
              {isExpertiz && (
                <div className="rounded-xl bg-orange-500/5 ring-1 ring-orange-500/25 p-4 space-y-3">
                  <div className="flex items-center gap-2 text-xs font-semibold text-orange-400">
                    <ShieldAlert className="h-4 w-4" />
                    Kayıt Dışı İşlem Tespiti
                    <span className="text-[10px] text-muted-foreground font-normal ml-1">
                      Sistemde kaydı olmayan değişimleri işaretle
                    </span>
                  </div>

                  {/* Mevcut tespitler */}
                  {unrecordedParts.length > 0 && (
                    <div className="space-y-1.5">
                      {unrecordedParts.map((part, i) => (
                        <div key={i} className="flex items-center justify-between rounded-lg bg-orange-500/10 ring-1 ring-orange-500/20 px-3 py-2 text-[11px]">
                          <span>
                            <span className="font-semibold text-orange-300">{PANEL_LABELS[part.partId]}</span>
                            {" — "}
                            <span className="text-muted-foreground">{part.note}</span>
                            {" "}
                            <span className="text-[9px] uppercase font-bold text-orange-400/70">[{part.severity === "high" ? "Yüksek" : part.severity === "medium" ? "Orta" : "Düşük"}]</span>
                          </span>
                          <button
                            type="button"
                            onClick={() => setUnrecordedParts((prev) => prev.filter((_, j) => j !== i))}
                            className="ml-2 text-muted-foreground hover:text-destructive transition"
                          >
                            <X className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Yeni tespit ekle */}
                  <div className="space-y-2">
                    <div className="grid grid-cols-2 gap-2">
                      <label className="block">
                        <span className="text-[10px] font-medium text-foreground/70 mb-1 block">Parça</span>
                        <select
                          value={newUnrecordedPart.partId}
                          onChange={(e) => setNewUnrecordedPart((p) => ({ ...p, partId: e.target.value as PanelId }))}
                          className="w-full rounded-lg bg-input border border-border px-2.5 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-orange-500/40"
                        >
                          {ALL_PANEL_IDS.map((id) => (
                            <option key={id} value={id}>{PANEL_LABELS[id]}</option>
                          ))}
                        </select>
                      </label>
                      <label className="block">
                        <span className="text-[10px] font-medium text-foreground/70 mb-1 block">Önem</span>
                        <select
                          value={newUnrecordedPart.severity}
                          onChange={(e) => setNewUnrecordedPart((p) => ({ ...p, severity: e.target.value as UnrecordedPartFlag["severity"] }))}
                          className="w-full rounded-lg bg-input border border-border px-2.5 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-orange-500/40"
                        >
                          <option value="low">Düşük</option>
                          <option value="medium">Orta</option>
                          <option value="high">Yüksek</option>
                        </select>
                      </label>
                    </div>
                    <input
                      type="text"
                      value={newUnrecordedPart.note}
                      onChange={(e) => setNewUnrecordedPart((p) => ({ ...p, note: e.target.value }))}
                      placeholder="Açıklama: örn. boya farkı ve deformasyon izi var, kayıt yok"
                      className="w-full rounded-lg bg-input border border-border px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-orange-500/40"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        if (!newUnrecordedPart.note.trim()) return;
                        setUnrecordedParts((prev) => [...prev, { ...newUnrecordedPart, note: newUnrecordedPart.note.trim() }]);
                        setNewUnrecordedPart((p) => ({ ...p, note: "" }));
                      }}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-orange-500/15 ring-1 ring-orange-500/30 px-3 py-1.5 text-xs font-medium text-orange-300 hover:bg-orange-500/25 transition"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      Tespit Ekle
                    </button>
                  </div>
                </div>
              )}

              <button
                type="submit"
                disabled={submitting || isChainPending}
                className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-gradient-to-r from-primary to-primary-glow px-6 py-3 text-sm font-semibold text-primary-foreground hover:opacity-90 transition glow-primary disabled:opacity-50"
              >
                {submitting || isChainPending ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Yazılıyor…
                  </>
                ) : (
                  <>
                    <Eye className="h-4 w-4" />
                    Önizle & Doğrula
                  </>
                )}
              </button>
              <div className="text-[11px] text-muted-foreground text-center">
                {wallet
                  ? `İmzalayan: ${wallet.label} · Onay sonrası blockchain'e yazılır`
                  : "Cüzdan bağlı değil — kaydetmek için bağlayın"}
              </div>
            </form>
          )}
        </div>

        {/* Right: diagram + live timeline */}
        <div className="lg:sticky lg:top-20 lg:self-start space-y-6">
          {/* Hasar Diyagramı */}
          <div className="gradient-card rounded-2xl p-5 shadow-card">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <Car className="h-4 w-4 text-primary-glow" />
                <h3 className="font-display font-semibold text-sm">Hasar Diyagramı</h3>
              </div>
              {liveCar && canEditDiagram && (
                <span className="text-[10px] text-muted-foreground">
                  Panele tıkla → düzenle
                </span>
              )}
              {liveCar && !canEditDiagram && (
                <span className="text-[10px] text-muted-foreground">Sadece görüntüleme</span>
              )}
            </div>
            <CarDiagram
              panelStatus={liveCar?.panelStatus ?? createDefaultPanelStatus()}
              editable={canEditDiagram && !!liveCar}
              pendingUpdates={pendingPanelUpdates}
              onPanelClick={(panelId) => {
                setSelectedPanel(panelId);
                setModalOpen(true);
              }}
            />
          </div>

          {/* Timeline */}
          {liveCar ? (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="font-display font-semibold">Aracın Geçmişi</h3>
                <span className="text-xs text-muted-foreground">
                  {liveCar.history.length} olay · canlı
                </span>
              </div>
              <div className="max-h-[50vh] overflow-y-auto pr-2">
                <Timeline events={liveCar.history} compact />
              </div>
            </div>
          ) : (
            <div className="rounded-2xl border border-dashed border-border p-8 text-center text-sm text-muted-foreground">
              Bir araç bulduğunuzda geçmiş timeline'ı burada gözükür.
            </div>
          )}
        </div>
      </div>

      {/* Çift Doğrulama — Ön İzleme Modalı */}
      <EventPreviewModal
        open={previewOpen}
        data={previewData}
        onEdit={() => setPreviewOpen(false)}
        onConfirm={handleConfirm}
      />

      {/* Panel Edit Modal */}
      <PanelEditModal
        open={modalOpen}
        panelId={selectedPanel}
        currentCondition={
          selectedPanel
            ? (pendingPanelUpdates[selectedPanel] ??
              liveCar?.panelStatus?.[selectedPanel]?.condition ??
              "original")
            : "original"
        }
        onSave={(panelId, condition) => {
          setPendingPanelUpdates((prev) => ({ ...prev, [panelId]: condition }));
        }}
        onClose={() => {
          setModalOpen(false);
          setSelectedPanel(null);
        }}
      />
    </div>
  );
}
