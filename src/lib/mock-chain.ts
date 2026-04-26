// Mock blockchain helpers — generate realistic-looking on-chain artifacts.

export function mockTxHash(): string {
  const chars = "0123456789abcdef";
  let hash = "0x";
  for (let i = 0; i < 64; i++) hash += chars[Math.floor(Math.random() * chars.length)];
  return hash;
}

export function mockWallet(): string {
  const chars = "0123456789abcdef";
  let addr = "0x";
  for (let i = 0; i < 40; i++) addr += chars[Math.floor(Math.random() * chars.length)];
  return addr;
}

export function shortAddr(addr: string): string {
  if (!addr || addr.length < 10) return addr;
  return `${addr.slice(0, 6)}…${addr.slice(-4)}`;
}

export function shortHash(hash: string): string {
  if (!hash || hash.length < 14) return hash;
  return `${hash.slice(0, 10)}…${hash.slice(-6)}`;
}

export function mockIpfs(): string {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz123456789";
  let h = "Qm";
  for (let i = 0; i < 44; i++) h += chars[Math.floor(Math.random() * chars.length)];
  return h;
}

// Fixed demo citizen address (used for ownership transfer demo)
export const DEMO_CITIZEN_ADDRESS = "0xc17100000000000000000000000000000000cafe";

// Known authorized recorder profiles (demo)
export const RECORDERS = {
  TUVTURK: {
    address: "0x1001000000000000000000000000000000000001",
    label: "TÜVTÜRK Muayene İstasyonu",
    employee: {
      fullName: "Ahmet Yılmaz",
      badgeNumber: "TUV-2024-00341",
      institution: "TÜVTÜRK Muayene İstasyonu",
    },
  },
  INSURANCE: {
    address: "0x5160000000000000000000000000000000a51600",
    label: "Güvence Sigorta A.Ş.",
    employee: {
      fullName: "Elif Kaya",
      badgeNumber: "SGK-INS-7821",
      institution: "Güvence Sigorta A.Ş.",
    },
  },
  SERVICE: {
    address: "0x5e8c1ce0000000000000000000000000000000ce",
    label: "Volkswagen Yetkili Servis",
    employee: {
      fullName: "Murat Demir",
      badgeNumber: "VW-SRV-4409",
      institution: "Volkswagen Yetkili Servis",
    },
  },
  EXPERTISE: {
    address: "0xe4f5e83100000000000000000000000000000000",
    label: "AutoExpertise Bağımsız Ekspertiz",
    employee: {
      fullName: "Sercan Bozkurt",
      badgeNumber: "EXP-LIC-2019-0088",
      institution: "AutoExpertise Bağımsız Ekspertiz",
    },
  },
  FACTORY: {
    address: "0xfac1009000000000000000000000000000000000",
    label: "Fabrika Tescil",
    employee: {
      fullName: "Sistem Otomasyonu",
      badgeNumber: "FAB-AUTO-0001",
      institution: "Fabrika Tescil Merkezi",
    },
  },
} as const;

export const RECORDER_OPTIONS = Object.values(RECORDERS);
