import { useState } from "react";
import { Wallet, ChevronDown, LogOut, Copy, Check, Shield, Wrench } from "lucide-react";
import { shortAddr } from "@/lib/mock-chain";
import { WALLET_OPTIONS } from "@/lib/auth";
import { useWalletStore, useWallet } from "@/lib/wallet-store";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Badge } from "@/components/ui/badge";

// Re-export useWallet for backward compatibility
export { useWallet };

export function MockWalletButton() {
  const { wallet, permissions, connect, disconnect } = useWallet();
  const store = useWalletStore();
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    if (!wallet) return;
    navigator.clipboard.writeText(wallet.address);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  if (!wallet) {
    return (
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <button className="inline-flex items-center gap-2 rounded-lg bg-gradient-to-r from-primary to-primary-glow px-4 py-2 text-sm font-semibold text-primary-foreground transition hover:opacity-90 glow-primary">
            <Wallet className="h-4 w-4" />
            <span className="hidden sm:inline">Cüzdan Bağla</span>
            <ChevronDown className="h-3.5 w-3.5 opacity-70" />
          </button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-72">
          <DropdownMenuLabel className="text-xs text-muted-foreground">
            Rol seçerek bağlan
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
                  className={`text-[9px] h-4 ${store.role === option.role && store.isConnected ? "ring-1 ring-primary" : ""}`}
                >
                  {option.role === "tuvturk" ? "Yetkili" : option.role === "service" ? "Servis" : "Vatandaş"}
                </Badge>
              </div>
            </DropdownMenuItem>
          ))}
        </DropdownMenuContent>
      </DropdownMenu>
    );
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button className="inline-flex items-center gap-2 rounded-lg glass px-3 py-2 text-sm font-medium hover:bg-secondary/40 transition">
          <span className={`h-2 w-2 rounded-full animate-pulse ${permissions?.role === "tuvturk" ? "bg-primary" : permissions?.role === "service" ? "bg-orange-500" : "bg-success"}`} />
          <div className="flex flex-col items-start leading-tight">
            <span className="text-xs text-muted-foreground flex items-center gap-1">
              {wallet.label}
              <Badge variant="outline" className="text-[9px] h-4 px-1">
                {permissions?.label}
              </Badge>
            </span>
            <span className="font-mono text-xs">{shortAddr(wallet.address)}</span>
          </div>
          <ChevronDown className="h-3.5 w-3.5 opacity-60" />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-64">
        <DropdownMenuLabel className="flex items-center justify-between">
          <span>{wallet.label}</span>
          <Badge variant={permissions?.role === "citizen" ? "outline" : "secondary"} className="text-[9px]">
            {permissions?.label}
          </Badge>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <div className="px-2 py-1.5 text-xs text-muted-foreground">
          <div className="flex items-center gap-2 mb-1">
            {permissions?.canMint && <Check className="h-3 w-3 text-success" />}
            <span className={permissions?.canMint ? "" : "opacity-50"}>
              {permissions?.canMint ? "Kayıt yapabilir" : "Kayıt yapamaz"}
            </span>
          </div>
          <div className="flex items-center gap-2">
            {permissions?.canAddEvent && <Check className="h-3 w-3 text-success" />}
            <span className={permissions?.canAddEvent ? "" : "opacity-50"}>
              {permissions?.canAddEvent ? "Olay ekleyebilir" : "Olay ekleyemez"}
            </span>
          </div>
        </div>
        <DropdownMenuSeparator />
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
        <DropdownMenuItem onClick={disconnect} className="cursor-pointer text-destructive focus:text-destructive">
          <LogOut className="h-4 w-4 mr-2" /> Bağlantıyı kes
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
