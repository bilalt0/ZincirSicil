import { Outlet, Link, createRootRoute, HeadContent, Scripts } from "@tanstack/react-router";
import { PrivyProvider } from "@privy-io/react-auth";
import { WagmiProvider } from "wagmi";
import { QueryClientProvider, QueryClient } from "@tanstack/react-query";

import appCss from "../styles.css?url";
import { Header } from "@/components/Header";
import { SeedBootstrap } from "@/components/SeedBootstrap";
import { Toaster } from "@/components/ui/sonner";
import { wagmiConfig } from "@/lib/wagmi-config";

const queryClient = new QueryClient();

function NotFoundComponent() {
  return (
    <div className="flex min-h-[70vh] items-center justify-center px-4">
      <div className="max-w-md text-center">
        <p className="text-[11px] uppercase tracking-[0.3em] text-muted-foreground">
          404 — Off-chain
        </p>
        <h1 className="mt-3 font-display text-5xl font-bold gradient-text">Bulunamadı</h1>
        <p className="mt-3 text-sm text-muted-foreground">
          Aradığınız sayfa blockchain üzerinde mevcut değil.
        </p>
        <div className="mt-6">
          <Link
            to="/"
            className="inline-flex items-center justify-center rounded-lg bg-gradient-to-r from-primary to-primary-glow px-5 py-2.5 text-sm font-semibold text-primary-foreground transition hover:opacity-90 glow-primary"
          >
            Ana sayfaya dön
          </Link>
        </div>
      </div>
    </div>
  );
}

export const Route = createRootRoute({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      { title: "CarChain — Araç Geçmişi NFT'de Mühürlü" },
      {
        name: "description",
        content:
          "Her aracın geçmişini blockchain üzerinde değiştirilemez şekilde tutan NFT bazlı doğrulama sistemi. Kaza, parça, muayene ve sahip değişimi şeffaf.",
      },
      { name: "author", content: "CarChain" },
      { property: "og:title", content: "CarChain — Araç Geçmişi NFT'de Mühürlü" },
      {
        property: "og:description",
        content:
          "2. el araç alıcıları için on-chain araç geçmişi. QR okutun, tüm hayat hikayesini görün.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
    links: [{ rel: "stylesheet", href: appCss }],
  }),
  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: NotFoundComponent,
});

function RootShell({ children }: { children: React.ReactNode }) {
  return (
    <html lang="tr" className="dark">
      <head>
        <HeadContent />
      </head>
      <body>
        {children}
        <Scripts />
      </body>
    </html>
  );
}

function RootComponent() {
  return (
    <PrivyProvider
      appId={import.meta.env.VITE_PRIVY_APP_ID ?? "clxxxxxxxxx"}
      config={{
        loginMethods: ["email", "google", "wallet"],
        appearance: {
          theme: "dark",
          accentColor: "#6366f1",
          logo: "",
        },
        embeddedWallets: {
          ethereum: { createOnLogin: "users-without-wallets" },
        },
      }}
    >
      <QueryClientProvider client={queryClient}>
        <WagmiProvider config={wagmiConfig}>
          <SeedBootstrap />
          <Header />
          <main className="min-h-[calc(100vh-4rem)]">
            <Outlet />
          </main>
          <Toaster theme="dark" position="top-right" />
        </WagmiProvider>
      </QueryClientProvider>
    </PrivyProvider>
  );
}
