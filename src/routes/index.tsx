import { createFileRoute, Link } from "@tanstack/react-router";
import {
  ShieldCheck,
  QrCode,
  Wrench,
  ScanLine,
  Activity,
  Lock,
  Eye,
  Zap,
} from "lucide-react";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "CarChain — Aracınızın Geçmişi Blockchain'de" },
      {
        name: "description",
        content:
          "Her aracı NFT'ye dönüştüren, kaza ve parça değişim geçmişini değiştirilemez şekilde tutan Web3 doğrulama sistemi.",
      },
    ],
  }),
  component: LandingPage,
});

function LandingPage() {
  return (
    <div className="relative">
      {/* Hero */}
      <section className="relative overflow-hidden">
        <div
          className="absolute inset-0 pointer-events-none"
          style={{ background: "var(--gradient-hero)" }}
        />
        <div className="relative mx-auto max-w-7xl px-4 sm:px-6 pt-20 pb-24 sm:pt-28 sm:pb-32">
          <div className="max-w-3xl mx-auto text-center animate-fade-up">
            <div className="inline-flex items-center gap-2 rounded-full glass px-3.5 py-1.5 text-xs">
              <span className="h-1.5 w-1.5 rounded-full bg-success animate-pulse" />
              <span className="text-muted-foreground">Polygon Amoy üzerinde</span>
              <span className="text-foreground/80 font-medium">canlı testnet</span>
            </div>

            <h1 className="mt-6 font-display text-5xl sm:text-7xl font-bold tracking-[-0.04em] leading-[0.95]">
              Aracın geçmişi{" "}
              <span className="gradient-text">değiştirilemez</span> olduğunda güven gerçektir.
            </h1>

            <p className="mt-6 text-lg text-muted-foreground leading-relaxed max-w-2xl mx-auto">
              CarChain her aracı bir NFT'ye dönüştürür. Kaza, parça değişimi, muayene ve sahip
              değişiklikleri blockchain'e mühürlenir. 2. el alıcı QR okutur — saniyeler içinde
              aracın tüm hayat hikayesini görür.
            </p>

            <div className="mt-9 flex flex-wrap items-center justify-center gap-3">
              <Link
                to="/query"
                className="inline-flex items-center gap-2 rounded-lg bg-gradient-to-r from-primary to-primary-glow px-6 py-3 text-sm font-semibold text-primary-foreground transition hover:opacity-90 glow-primary"
              >
                <ScanLine className="h-4 w-4" />
                Demo aracı sorgula
              </Link>
              <Link
                to="/mint"
                className="inline-flex items-center gap-2 rounded-lg glass px-6 py-3 text-sm font-semibold hover:bg-secondary/50 transition"
              >
                <ShieldCheck className="h-4 w-4" />
                Yeni araç tescili
              </Link>
            </div>

            <div className="mt-12 grid grid-cols-3 gap-4 max-w-xl mx-auto">
              {[
                { value: "100%", label: "Şeffaf geçmiş" },
                { value: "0$", label: "Sorgu maliyeti" },
                { value: "<2sn", label: "Doğrulama" },
              ].map((s) => (
                <div key={s.label} className="text-center">
                  <div className="font-display text-2xl sm:text-3xl font-bold gradient-text">
                    {s.value}
                  </div>
                  <div className="text-[11px] uppercase tracking-wider text-muted-foreground mt-1">
                    {s.label}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Roles */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 pb-20">
        <div className="text-center mb-12">
          <p className="text-[11px] uppercase tracking-[0.25em] text-muted-foreground">
            Üç rol — Tek doğru kaynak
          </p>
          <h2 className="mt-3 font-display text-3xl sm:text-4xl font-bold">
            Sistem nasıl çalışır?
          </h2>
        </div>

        <div className="grid gap-5 md:grid-cols-3">
          {[
            {
              icon: Wrench,
              title: "Yetkili Kurumlar Yazar",
              body: "TÜVTÜRK, sigorta şirketleri ve yetkili servisler aracın yaşadığı her olayı on-chain kaydeder. Yetki kontrat tarafından doğrulanır.",
              cta: { label: "Olay Ekle", to: "/event" as const },
            },
            {
              icon: QrCode,
              title: "Araç QR Taşır",
              body: "Mintleme sırasında her aracın token'ı için kalıcı QR oluşur. Showroom'da, ruhsat görüldüğünde, ilanda — her yerde gösterilebilir.",
              cta: { label: "Yeni Araç Mintle", to: "/mint" as const },
            },
            {
              icon: Eye,
              title: "Alıcı Anında Doğrular",
              body: "QR okuturken hiçbir hesaba ihtiyaç yok. Tüm geçmiş + AI fiyat tahmini saniyeler içinde gözünüzün önünde.",
              cta: { label: "Aracı Sorgula", to: "/query" as const },
            },
          ].map((card) => {
            const Icon = card.icon;
            return (
              <Link
                key={card.title}
                to={card.cta.to}
                className="group gradient-card rounded-2xl p-6 shadow-card hover:shadow-elevated hover:-translate-y-0.5 transition-all"
              >
                <div className="flex h-11 w-11 items-center justify-center rounded-lg bg-primary/15 text-primary-glow ring-1 ring-primary/30 group-hover:bg-primary/25 transition">
                  <Icon className="h-5 w-5" />
                </div>
                <h3 className="mt-4 font-display text-lg font-semibold">{card.title}</h3>
                <p className="mt-2 text-sm text-muted-foreground leading-relaxed">{card.body}</p>
                <div className="mt-4 inline-flex items-center gap-1 text-xs font-medium text-primary-glow group-hover:gap-2 transition-all">
                  {card.cta.label} →
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      {/* Trust pillars */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 pb-24">
        <div className="gradient-card rounded-3xl p-8 sm:p-12 shadow-elevated">
          <div className="grid gap-8 md:grid-cols-2 items-center">
            <div>
              <p className="text-[11px] uppercase tracking-[0.25em] text-primary-glow">
                Güvenin yeni mimarisi
              </p>
              <h2 className="mt-3 font-display text-3xl sm:text-4xl font-bold leading-tight">
                Merkezi sistemler manipüle edilebilir.{" "}
                <span className="gradient-text">Blockchain edilemez.</span>
              </h2>
              <p className="mt-4 text-muted-foreground leading-relaxed">
                Türkiye'de yıllık 7+ milyon 2. el araç işlemi yapılıyor. Alıcıların önemli kısmı
                aracın gerçek geçmişini doğrulayamadığı için zarara uğruyor. CarChain bu sorunu
                kökten çözüyor.
              </p>
            </div>
            <div className="grid grid-cols-2 gap-4">
              {[
                { icon: Lock, label: "Append-only", body: "Yazılan veri silinemez" },
                { icon: Activity, label: "Real-time", body: "Saniyeler içinde sync" },
                { icon: ShieldCheck, label: "Role-based", body: "Sadece yetkili yazar" },
                { icon: Zap, label: "Düşük gas", body: "İşlem başına ~$0.001" },
              ].map((item) => {
                const Icon = item.icon;
                return (
                  <div
                    key={item.label}
                    className="rounded-xl bg-surface/60 ring-1 ring-border/60 p-4"
                  >
                    <Icon className="h-5 w-5 text-primary-glow" />
                    <div className="mt-3 font-display font-semibold text-sm">{item.label}</div>
                    <div className="text-xs text-muted-foreground mt-0.5">{item.body}</div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
