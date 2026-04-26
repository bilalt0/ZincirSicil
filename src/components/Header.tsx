import { Link, useLocation } from "@tanstack/react-router";
import { ShieldCheck } from "lucide-react";
import { LoginButton } from "./LoginButton";
import { useWallet } from "@/lib/wallet-store";
import { getNavItems } from "@/lib/auth";

export function Header() {
  const location = useLocation();
  const { wallet } = useWallet();
  const navItems = getNavItems(wallet?.role ?? "citizen");
  return (
    <header className="sticky top-0 z-40 glass border-b border-border/60">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6">
        <Link to="/" className="flex items-center gap-2.5 group">
          <div className="relative">
            <div className="absolute inset-0 rounded-lg bg-primary/40 blur-md group-hover:bg-primary/60 transition" />
            <div className="relative flex h-9 w-9 items-center justify-center rounded-lg bg-gradient-to-br from-primary to-primary-glow">
              <ShieldCheck className="h-5 w-5 text-primary-foreground" strokeWidth={2.5} />
            </div>
          </div>
          <div className="flex flex-col leading-tight">
            <span className="font-display text-lg font-bold tracking-tight">CarChain</span>
            <span className="text-[10px] uppercase tracking-[0.18em] text-muted-foreground">
              On-chain history
            </span>
          </div>
        </Link>

        <nav className="hidden md:flex items-center gap-1">
          {navItems.map((item) => {
            const active =
              item.to === "/"
                ? location.pathname === "/"
                : location.pathname.startsWith(item.to);
            return (
              <Link
                key={item.to}
                to={item.to}
                className={`px-3.5 py-2 rounded-md text-sm font-medium transition-colors ${
                  active
                    ? "text-foreground bg-secondary/70"
                    : "text-muted-foreground hover:text-foreground hover:bg-secondary/40"
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        <LoginButton />
      </div>
    </header>
  );
}
