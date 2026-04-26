// Global wallet state management with Zustand
// Persists to sessionStorage and syncs across all components

import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import type { UserRole, RolePermissions } from "./auth";
import { getRoleFromAddress, getRolePermissions } from "./auth";
import { mockWallet } from "./mock-chain";

interface WalletState {
  address: string | null;
  label: string | null;
  role: UserRole;
  isConnected: boolean;
}

interface WalletStore extends WalletState {
  // Actions
  connect: (label: string, address?: string | null, role?: UserRole) => void;
  disconnect: () => void;
  // Computed
  permissions: RolePermissions | null;
}

const STORAGE_KEY = "carchain:wallet";

export const useWalletStore = create<WalletStore>()(
  persist(
    (set, get) => ({
      address: null,
      label: null,
      role: "citizen",
      isConnected: false,

      connect: (label, address = null, role) => {
        const addr = address ?? mockWallet();
        const detectedRole = role ?? getRoleFromAddress(addr);
        set({
          address: addr,
          label,
          role: detectedRole,
          isConnected: true,
        });
      },

      disconnect: () => {
        set({
          address: null,
          label: null,
          role: "citizen",
          isConnected: false,
        });
      },

      get permissions() {
        const { role, isConnected } = get();
        if (!isConnected) return null;
        return getRolePermissions(role);
      },
    }),
    {
      name: STORAGE_KEY,
      storage: createJSONStorage(() => sessionStorage),
      partialize: (state) => ({
        address: state.address,
        label: state.label,
        role: state.role,
        isConnected: state.isConnected,
      }),
    }
  )
);

// Hook for components that need wallet state
export function useWallet() {
  const store = useWalletStore();
  const wallet = store.isConnected
    ? { address: store.address!, label: store.label!, role: store.role }
    : null;
  // Calculate permissions directly to avoid getter issues
  const permissions = wallet ? getRolePermissions(store.role) : null;
  
  return {
    wallet,
    permissions,
    connect: store.connect,
    disconnect: store.disconnect,
  };
}
