// CarChain — domain types
// NFT mantığı in-memory store ile simüle edilir; production'da Polygon Amoy on-chain.

export const EVENT_TYPES = {
  MINT: "MINT",
  INSPECTION: "INSPECTION",
  ACCIDENT: "ACCIDENT",
  PART_CHANGE: "PART_CHANGE",
  SERVICE: "SERVICE",
  OWNER_CHANGE: "OWNER_CHANGE",
  EXPERTISE: "EXPERTISE",
} as const;

export type EventType = (typeof EVENT_TYPES)[keyof typeof EVENT_TYPES];

// ─── Panel Types ──────────────────────────────────────────────────────────────

export type PanelId =
  | "on_kaput"
  | "on_tampon"
  | "sol_on_camurluk"
  | "sag_on_camurluk"
  | "sol_on_kapi"
  | "sag_on_kapi"
  | "sol_arka_kapi"
  | "sag_arka_kapi"
  | "tavan"
  | "bagaj"
  | "arka_tampon"
  | "sol_arka_camurluk"
  | "sag_arka_camurluk";

export type PanelCondition = "original" | "painted" | "replaced" | "damaged";

export interface PanelLastEvent {
  date: string;
  description: string;
  recordedBy: string;
}

export type PanelStatus = Record<
  PanelId,
  { condition: PanelCondition; lastEvent?: PanelLastEvent }
>;

export const ALL_PANEL_IDS: PanelId[] = [
  "on_kaput", "on_tampon", "sol_on_camurluk", "sag_on_camurluk",
  "sol_on_kapi", "sag_on_kapi", "sol_arka_kapi", "sag_arka_kapi",
  "tavan", "bagaj", "arka_tampon", "sol_arka_camurluk", "sag_arka_camurluk",
];

export const PANEL_LABELS: Record<PanelId, string> = {
  on_kaput: "Ön Kaput",
  on_tampon: "Ön Tampon",
  sol_on_camurluk: "Sol Ön Çamurluk",
  sag_on_camurluk: "Sağ Ön Çamurluk",
  sol_on_kapi: "Sol Ön Kapı",
  sag_on_kapi: "Sağ Ön Kapı",
  sol_arka_kapi: "Sol Arka Kapı",
  sag_arka_kapi: "Sağ Arka Kapı",
  tavan: "Tavan",
  bagaj: "Bagaj",
  arka_tampon: "Arka Tampon",
  sol_arka_camurluk: "Sol Arka Çamurluk",
  sag_arka_camurluk: "Sağ Arka Çamurluk",
};

export const PANEL_CONDITION_LABELS: Record<PanelCondition, string> = {
  original: "Orijinal",
  painted: "Boyalı",
  replaced: "Değiştirilmiş",
  damaged: "Hasarlı",
};

export const PANEL_CONDITION_COLORS: Record<PanelCondition, string> = {
  original: "#22c55e",
  painted: "#eab308",
  replaced: "#f97316",
  damaged: "#ef4444",
};

export function createDefaultPanelStatus(): PanelStatus {
  return Object.fromEntries(
    ALL_PANEL_IDS.map((id) => [id, { condition: "original" as PanelCondition }])
  ) as PanelStatus;
}

// ─── Core Types ───────────────────────────────────────────────────────────────

// ─── Çalışan & Denetim Tipleri ───────────────────────────────────────────────

export interface EmployeeInfo {
  fullName: string;        // Gerçek ad soyad — sadece TÜVtürk/expertiz görebilir
  badgeNumber: string;     // Sicil/lisans numarası
  institution: string;     // Kurum adı
}

export interface UnrecordedPartFlag {
  partId: PanelId;
  note: string;            // Ekspertizci notu (örn: "Boya izi mevcut, kayıt yok")
  severity: "low" | "medium" | "high";
}

export interface CarEvent {
  id: string;
  eventType: EventType;
  timestamp: number; // unix ms
  mileage: number;
  description: string;
  ipfsHash: string;
  recordedBy: string; // wallet address
  recordedByLabel: string; // human-readable institution
  txHash: string; // mock polygon tx hash
  panelUpdates?: Partial<Record<PanelId, PanelCondition>>; // hasar diyagramı güncellemeleri
  // Devlet denetim mekanizması: çalışan kimliği (vatandaştan gizli)
  employeeInfo?: EmployeeInfo;
  // Ekspertizci tarafından tespit edilen ancak sisteme kaydedilmemiş parçalar
  unrecordedParts?: UnrecordedPartFlag[];
}

export interface Car {
  tokenId: number;
  vin: string;
  brand: string;
  model: string;
  year: number;
  plateNumber: string;
  currentOwner: string;
  mintedAt: number;
  mintTxHash: string;
  panelStatus?: PanelStatus;
  // Ek araç bilgileri
  color?: string;
  fuelType?: "benzin" | "dizel" | "hibrit" | "elektrik" | "lpg";
  transmission?: "manuel" | "otomatik" | "yari_otomatik";
  accidentCount?: number;
  imageUrl?: string;
}

export interface CarWithHistory extends Car {
  history: CarEvent[];
  currentMileage: number;
}

export const EVENT_LABELS: Record<EventType, string> = {
  MINT: "İlk Kayıt",
  INSPECTION: "Fenni Muayene",
  ACCIDENT: "Kaza",
  PART_CHANGE: "Parça Değişimi",
  SERVICE: "Servis & Bakım",
  OWNER_CHANGE: "Sahip Değişikliği",
  EXPERTISE: "Ekspertiz Raporu",
};

export const EVENT_TONES: Record<EventType, "primary" | "success" | "warning" | "destructive" | "accent"> = {
  MINT: "primary",
  INSPECTION: "success",
  ACCIDENT: "destructive",
  PART_CHANGE: "warning",
  SERVICE: "accent",
  OWNER_CHANGE: "primary",
  EXPERTISE: "accent",
};

// ─── Araç Görsel Mapping ──────────────────────────────────────────────────────────────────────

export const CAR_IMAGES: Record<string, string> = {
  "volkswagen_golf": "https://upload.wikimedia.org/wikipedia/commons/thumb/8/8a/2019_Volkswagen_Golf_Mk7.5_facelift%2C_front_8.15.19.jpg/1280px-2019_Volkswagen_Golf_Mk7.5_facelift%2C_front_8.15.19.jpg",
  "volkswagen_polo": "https://upload.wikimedia.org/wikipedia/commons/thumb/e/e5/2021_Volkswagen_Polo_Life_TSI_in_Reflex_Silver%2C_front_8.13.21.jpg/1280px-2021_Volkswagen_Polo_Life_TSI_in_Reflex_Silver%2C_front_8.13.21.jpg",
  "bmw_3 series": "https://upload.wikimedia.org/wikipedia/commons/thumb/6/6e/2019_BMW_330i_M_Sport_%28G20%29%2C_front_8.15.19.jpg/1280px-2019_BMW_330i_M_Sport_%28G20%29%2C_front_8.15.19.jpg",
  "toyota_corolla": "https://upload.wikimedia.org/wikipedia/commons/thumb/1/1a/2019_Toyota_Corolla_Icon_Tech_VVT-i_Hybrid_1.8.jpg/1280px-2019_Toyota_Corolla_Icon_Tech_VVT-i_Hybrid_1.8.jpg",
  "renault_megane": "https://upload.wikimedia.org/wikipedia/commons/thumb/8/8e/2016_Renault_Megane_IV_1.5_dCi_110.jpg/1280px-2016_Renault_Megane_IV_1.5_dCi_110.jpg",
  "default": "https://upload.wikimedia.org/wikipedia/commons/thumb/1/1b/2019_Honda_Civic_sedan_%28facelift%2C_white%29%2C_front_8.15.19.jpg/1280px-2019_Honda_Civic_sedan_%28facelift%2C_white%29%2C_front_8.15.19.jpg",
};

export function getCarImage(brand: string, model: string): string {
  const key = `${brand.toLowerCase()}_${model.toLowerCase().split(" ")[0]}`;
  // Tam eşleşme dene
  if (CAR_IMAGES[key]) return CAR_IMAGES[key];
  // Model ilk kelimesiyle ara
  const brandOnly = `${brand.toLowerCase()}_`;
  const match = Object.keys(CAR_IMAGES).find((k) => k.startsWith(brandOnly));
  if (match) return CAR_IMAGES[match];
  return CAR_IMAGES["default"];
}

export const FUEL_TYPE_LABELS: Record<NonNullable<Car["fuelType"]>, string> = {
  benzin: "Benzinli",
  dizel: "Dizel",
  hibrit: "Hibrit",
  elektrik: "Elektrik",
  lpg: "LPG",
};

export const TRANSMISSION_LABELS: Record<NonNullable<Car["transmission"]>, string> = {
  manuel: "Manuel",
  otomatik: "Otomatik",
  yari_otomatik: "Yarı Otomatik",
};
