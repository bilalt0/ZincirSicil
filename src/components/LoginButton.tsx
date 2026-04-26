import { useState } from "react";
import { usePrivy, useWallets } from "@privy-io/react-auth";
import { useWallet } from "@/lib/wallet-store";
import { getRoleFromAddress, getRolePermissions, WALLET_OPTIONS } from "@/lib/auth";
import { Badge } from "@/components/ui/badge";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  LogOut,
  ChevronDown,
  User,
  Shield,
  Wrench,
  Wallet,
  Copy,
  Check,
} from "lucide-react";
import { shortAddr } from "@/lib/mock-chain";

export function LoginButton() {
  const { ready, authenticated, login, logout, user } = usePrivy();
  const { wallets } = useWallets();
  const { wallet, permissions, connect, disconnect: mockDisconnect } = useWallet();
  const [copied, setCopied] = useState(false);

  // Prefer the embedded (Privy-managed) wallet; fall back to any connected wallet
  const embeddedWallet =
    wallets.find((w) => w.walletClientType === "privy") ?? wallets[0];

  // Derive role: prefer mock store role (set by demo role picker), then try Privy address, then fallback
  const role = wallet?.role ?? (embeddedWallet ? getRoleFromAddress(embeddedWallet.address) : null) ?? permissions?.role ?? "citizen";
  const rolePermissions = getRolePermissions(role);

  // Display name: prefer email, then Google email, then shortened wallet address
  const displayName =
    user?.email?.address ??
    user?.google?.email ??
    (embeddedWallet?.address ? shortAddr(embeddedWallet.address) : "");

  const roleDot =
    role === "tuvturk"
      ? "bg-primary"
      : role === "service"
        ? "bg-orange-500"
        : "bg-success";

  const roleLabel =
    role === "tuvturk"
      ? "Yetkili"
      : role === "service"
        ? "Servis"
        : "Vatandaş";

  const handleCopy = () => {
    const addr = embeddedWallet?.address ?? wallet?.address;
    if (!addr) return;
    navigator.clipboard.writeText(addr);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  const handleLogout = async () => {
    if (authenticated) await logout();
    mockDisconnect();
  };

  // Also handle mock disconnect only (no Privy session)
  const isAnyConnected = authenticated || !!wallet;

  // Not ready yet — show disabled skeleton
  if (!ready) {
    return (
      <button
        disabled
        className="inline-flex items-center gap-2 rounded-lg bg-gradient-to-r from-primary to-primary-glow px-4 py-2 text-sm font-semibold text-primary-foreground opacity-50 cursor-wait"
      >
        <User className="h-4 w-4" />
        <span className="hidden sm:inline">Yükleniyor…</span>
      </button>
    );
  }

  // Not authenticated — show login button + demo role dropdown
  if (!isAnyConnected) {
    return (
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <button className="inline-flex items-center gap-2 rounded-lg bg-gradient-to-r from-primary to-primary-glow px-4 py-2 text-sm font-semibold text-primary-foreground transition hover:opacity-90 glow-primary">
            <User className="h-4 w-4" />
            <span className="hidden sm:inline">Giriş Yap</span>
            <ChevronDown className="h-3.5 w-3.5 opacity-70" />
          </button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-72">
          <DropdownMenuLabel className="text-xs text-muted-foreground">
            E-posta / Google ile giriş
          </DropdownMenuLabel>
          <DropdownMenuItem onClick={login} className="cursor-pointer">
            <div className="flex items-center gap-2 w-full">
              <User className="h-4 w-4 text-primary" />
              <div className="flex flex-col flex-1">
                <span className="text-sm font-medium">Privy ile Giriş Yap</span>
                <span className="text-[10px] text-muted-foreground">E-posta veya Google</span>
              </div>
              <Badge variant="secondary" className="text-[9px] h-4">
                Önerilen
              </Badge>
            </div>
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuLabel className="text-xs text-muted-foreground">
            Demo rolü seçerek bağlan
          </DropdownMenuLabel>
          <DropdownMenuSeparator />
          {WALLET_OPTIONS.map((option) => (
            <DropdownMenuItem
              key={option.label}
              onClick={() => connect(option.label, option.address ?? undefined, option.role)}
              className="cursor-pointer"
            >
              <div className="flex items-center gap-2 w-full">
                {option.role === "tuvturk" && <Shield className="h-4 w-4 text-primary" />}
                {option.role === "service" && <Wrench className="h-4 w-4 text-orange-500" />}
                {option.role === "citizen" && <Wallet className="h-4 w-4 text-muted-foreground" />}
                <div className="flex flex-col flex-1">
                  <span className="text-sm font-medium">{option.label}</span>
                  {option.address && (
                    <span className="text-[10px] text-muted-foreground font-mono">
                      {shortAddr(option.address)}
                    </span>
                  )}
                </div>
                <Badge
                  variant={option.role === "citizen" ? "outline" : "secondary"}
                  className="text-[9px] h-4"
                >
                  {option.role === "tuvturk"
                    ? "Yetkili"
                    : option.role === "service"
                      ? "Servis"
                      : "Vatandaş"}
                </Badge>
              </div>
            </DropdownMenuItem>
          ))}
        </DropdownMenuContent>
      </DropdownMenu>
    );
  }

  // Authenticated — show user info dropdown
  const displayAddress = embeddedWallet?.address ?? wallet?.address;
  const displayLabel = authenticated
    ? displayName || shortAddr(displayAddress ?? "")
    : wallet?.label ?? null;

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button className="inline-flex items-center gap-2 rounded-lg glass px-3 py-2 text-sm font-medium hover:bg-secondary/40 transition">
          <span className={`h-2 w-2 rounded-full animate-pulse ${roleDot}`} />
          <div className="flex flex-col items-start leading-tight">
            <span className="text-xs text-muted-foreground flex items-center gap-1">
              {displayLabel}
              <Badge variant="outline" className="text-[9px] h-4 px-1">
                {roleLabel}
              </Badge>
            </span>
            <span className="font-mono text-xs">
              {displayAddress ? shortAddr(displayAddress) : "—"}
            </span>
          </div>
          <ChevronDown className="h-3.5 w-3.5 opacity-60" />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-64">
        <DropdownMenuLabel className="flex items-center justify-between">
          <span className="truncate max-w-[140px]">{displayLabel}</span>
          <Badge variant={role === "citizen" ? "outline" : "secondary"} className="text-[9px]">
            {roleLabel}
          </Badge>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />

        {/* Wallet / permission info */}
        <div className="px-2 py-1.5 text-xs text-muted-foreground">
          {authenticated && embeddedWallet ? (
            <div className="flex items-center gap-2 mb-1">
              <Shield className="h-3 w-3 text-primary" />
              <span>Privy Embedded Wallet</span>
            </div>
          ) : null}
          <div className="flex items-center gap-2 mb-1">
            {rolePermissions.canMint && <Check className="h-3 w-3 text-success" />}
            <span className={rolePermissions.canMint ? "" : "opacity-50"}>
              {rolePermissions.canMint ? "Kayıt yapabilir" : "Kayıt yapamaz"}
            </span>
          </div>
          <div className="flex items-center gap-2">
            {rolePermissions.canAddEvent && <Check className="h-3 w-3 text-success" />}
            <span className={rolePermissions.canAddEvent ? "" : "opacity-50"}>
              {rolePermissions.canAddEvent ? "Olay ekleyebilir" : "Olay ekleyemez"}
            </span>
          </div>
          {displayAddress && (
            <div className="mt-1.5 font-mono text-[10px] break-all text-foreground/70">
              {displayAddress}
            </div>
          )}
        </div>

        <DropdownMenuSeparator />

        {/* Demo role switcher */}
        <DropdownMenuLabel className="text-[10px] text-muted-foreground uppercase tracking-wider">
          Demo Rolü
        </DropdownMenuLabel>
        {WALLET_OPTIONS.map((option) => (
          <DropdownMenuItem
            key={option.label}
            onClick={() => connect(option.label, option.address ?? undefined, option.role)}
            className="cursor-pointer"
          >
            <div className="flex items-center gap-2 w-full">
              {option.role === "tuvturk" && <Shield className="h-3.5 w-3.5 text-primary" />}
              {option.role === "service" && <Wrench className="h-3.5 w-3.5 text-orange-500" />}
              {option.role === "citizen" && <Wallet className="h-3.5 w-3.5 text-muted-foreground" />}
              <span className="text-sm flex-1">{option.label}</span>
              <Badge
                variant={option.role === "citizen" ? "outline" : "secondary"}
                className="text-[9px] h-4"
              >
                {option.role === "tuvturk"
                  ? "Yetkili"
                  : option.role === "service"
                    ? "Servis"
                    : "Vatandaş"}
              </Badge>
            </div>
          </DropdownMenuItem>
        ))}

        <DropdownMenuSeparator />

        {/* Actions */}
        <DropdownMenuItem onClick={handleCopy} className="cursor-pointer">
          {copied ? (
            <>
              <Check className="h-4 w-4 mr-2 text-success" /> Kopyalandı
            </>
          ) : (
            <>
              <Copy className="h-4 w-4 mr-2" /> Adresi kopyala
            </>
          )}
        </DropdownMenuItem>
        <DropdownMenuItem
          onClick={handleLogout}
          className="cursor-pointer text-destructive focus:text-destructive"
        >
          <LogOut className="h-4 w-4 mr-2" /> Çıkış Yap
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
