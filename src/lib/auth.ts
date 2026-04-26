// Role-based access control for CarChain
// Maps connected wallet addresses to roles and permissions

import { RECORDERS, DEMO_CITIZEN_ADDRESS } from "./mock-chain";

export type UserRole = "citizen" | "tuvturk" | "service" | "expertiz";

export interface RolePermissions {
  role: UserRole;
  label: string;
  canMint: boolean;
  canAddEvent: boolean;
  allowedRoutes: string[];
}

// Role definitions with permissions
export const ROLE_PERMISSIONS: Record<UserRole, Omit<RolePermissions, "role">> = {
  citizen: {
    label: "Vatandaş",
    canMint: false,
    canAddEvent: false,
    allowedRoutes: ["/", "/query", "/car/$id", "/mycars"],
  },
  tuvturk: {
    label: "TÜVTÜRK Yetkilisi",
    canMint: true,
    canAddEvent: true,
    allowedRoutes: ["/", "/mint", "/event", "/query", "/car/$id"],
  },
  service: {
    label: "Servis / Sigorta",
    canMint: false,
    canAddEvent: true,
    allowedRoutes: ["/", "/event", "/query", "/car/$id"],
  },
  expertiz: {
    label: "Lisanslı Ekspertizci",
    canMint: false,
    canAddEvent: true,
    allowedRoutes: ["/", "/event", "/query", "/car/$id"],
  },
};

// Maps wallet addresses to roles
const ROLE_MAPPING: Record<string, UserRole> = {
  [RECORDERS.TUVTURK.address.toLowerCase()]: "tuvturk",
  [RECORDERS.INSURANCE.address.toLowerCase()]: "service",
  [RECORDERS.SERVICE.address.toLowerCase()]: "service",
  [RECORDERS.EXPERTISE.address.toLowerCase()]: "expertiz",
  [RECORDERS.FACTORY.address.toLowerCase()]: "tuvturk",
};

/**
 * Determine user role from wallet address
 * Defaults to "citizen" for unknown addresses
 */
export function getRoleFromAddress(address: string | null): UserRole {
  if (!address) return "citizen";
  const normalized = address.toLowerCase();
  return ROLE_MAPPING[normalized] ?? "citizen";
}

/**
 * Get full permissions for a role
 */
export function getRolePermissions(role: UserRole): RolePermissions {
  return {
    role,
    ...ROLE_PERMISSIONS[role],
  };
}

/**
 * Check if a route is accessible for given role
 */
export function canAccessRoute(role: UserRole, route: string): boolean {
  const perms = ROLE_PERMISSIONS[role];
  return perms.allowedRoutes.some((allowed) => {
    // Exact match
    if (allowed === route) return true;
    // Pattern match for dynamic routes (e.g., /car/$id matches /car/123)
    if (allowed.includes("$")) {
      const pattern = allowed.replace(/\$[^/]+/g, "[^/]+");
      const regex = new RegExp(`^${pattern}$`);
      return regex.test(route);
    }
    return false;
  });
}

/**
 * Çalışan adını vatandaştan gizlemek için baş harflere dönüştür
 * Örn: "Ahmet Yılmaz" → "A.Y."
 */
export function maskEmployeeName(fullName: string): string {
  return fullName
    .split(" ")
    .filter(Boolean)
    .map((part) => part[0].toUpperCase() + ".")
    .join("");
}

/**
 * Bu rol çalışan kimliğini tam görebilir mi?
 * Sadece TÜVtürk yetkilileri ve lisanslı ekspertizci görebilir.
 */
export function canViewEmployeeInfo(role: UserRole): boolean {
  return role === "tuvturk" || role === "expertiz";
}

/**
 * Get navigation items filtered by role
 */
export function getNavItems(role: UserRole) {
  // Special case: service/expertiz role only sees "Olay Ekle"
  if (role === "service" || role === "expertiz") {
    return [{ to: "/event", label: "Olay Ekle" }];
  }

  const allNav = [
    { to: "/", label: "Ana Sayfa" },
    { to: "/mint", label: "Yeni Kayıt" },
    { to: "/event", label: "Olay Ekle" },
    { to: "/query", label: "Araç Sorgula" },
    { to: "/mycars", label: "Araçlarım" },
  ];

  // Filter by role permissions
  return allNav.filter((item) => {
    const allowedRoutes = ROLE_PERMISSIONS[role].allowedRoutes;
    return allowedRoutes.includes(item.to as any);
  });
}

/**
 * Wallet connection options with roles for UI
 */
export const WALLET_OPTIONS = [
  { label: "TÜVTÜRK Yetkilisi", address: RECORDERS.TUVTURK.address, role: "tuvturk" as UserRole },
  { label: "Fabrika Tescil", address: RECORDERS.FACTORY.address, role: "tuvturk" as UserRole },
  { label: "Güvence Sigorta", address: RECORDERS.INSURANCE.address, role: "service" as UserRole },
  { label: "Lisanslı Ekspertizci", address: RECORDERS.EXPERTISE.address, role: "expertiz" as UserRole },
  { label: "Bireysel Vatandaş", address: DEMO_CITIZEN_ADDRESS, role: "citizen" as UserRole },
];
