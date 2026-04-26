// Mock AI valuation — deterministic formula with a small "thinking" delay
// to give the demo an AI feel without an external API.

import type { CarWithHistory } from "./types";

export interface PriceEstimate {
  estimatedPrice: number;
  reasoning: string;
  basePrice: number;
  adjustments: { label: string; amount: number }[];
}

export interface TrustScore {
  score: number;
  grade: "A" | "B" | "C" | "D" | "F";
  label: string;
  factors: { label: string; delta: number }[];
}

export interface MarketComparison {
  listings: Array<{
    site: string;
    siteShort: string;
    accentColor: string;
    price: number;
    year: number;
    mileage: number;
    condition: string;
    daysAgo: number;
  }>;
  avgMarketPrice: number;
  ourPrice: number;
  deltaPercent: number;
  verdict: string;
}

export interface JuryReport {
  trustScore: TrustScore;
  priceEstimate: {
    estimatedPrice: number;
    basePrice: number;
    adjustments: { label: string; amount: number }[];
  };
  marketComparison: {
    avgMarketPrice: number;
    ourPrice: number;
    deltaPercent: number;
  };
  unrecordedCount: number;
  recommendation: "GÜVENLI" | "DİKKATLİ" | "RİSKLİ";
  executiveSummary: string[];
  generatedAt: number;
}

function brandBase(brand: string, year: number): number {
  const normalized = brand.trim().toLowerCase();
  const base: Record<string, number> = {
    volkswagen: 950000,
    bmw: 1650000,
    mercedes: 1850000,
    audi: 1550000,
    toyota: 1100000,
    honda: 1000000,
    hyundai: 850000,
    renault: 700000,
    fiat: 600000,
    ford: 800000,
    peugeot: 720000,
    skoda: 880000,
    opel: 700000,
    seat: 780000,
  };
  const matched = Object.entries(base).find(([k]) => normalized.includes(k));
  const start = matched?.[1] ?? 800000;
  const yearsOld = Math.max(0, 2026 - year);
  const factor = Math.pow(0.93, yearsOld);
  return Math.round(start * factor);
}

// ─── Trust Score ──────────────────────────────────────────────────────────────

export function calculateTrustScore(car: CarWithHistory): TrustScore {
  let score = 100;
  const factors: { label: string; delta: number }[] = [];

  const accidents = car.history.filter((e) => e.eventType === "ACCIDENT").length;
  if (accidents > 0) {
    const delta = -(15 * accidents);
    score += delta;
    factors.push({ label: `${accidents} kaza kaydı`, delta });
  }

  const inspections = car.history.filter((e) => e.eventType === "INSPECTION").length;
  if (inspections > 0) {
    const delta = Math.min(inspections * 5, 15);
    score += delta;
    factors.push({ label: `${inspections} fenni muayene`, delta });
  }

  const recentExpertise = car.history.find(
    (e) => e.eventType === "EXPERTISE" && Date.now() - e.timestamp < 365 * 24 * 60 * 60 * 1000
  );
  if (recentExpertise) {
    const delta = 5;
    score += delta;
    factors.push({ label: "Güncel ekspertiz raporu", delta });
  }

  const allUnrecorded = car.history.flatMap((e) => e.unrecordedParts ?? []);
  for (const part of allUnrecorded) {
    const delta = part.severity === "high" ? -30 : part.severity === "medium" ? -18 : -8;
    score += delta;
    factors.push({ label: `Kayıt dışı tespit: ${part.severity === "high" ? "Yüksek" : part.severity === "medium" ? "Orta" : "Düşük"} risk`, delta });
  }

  score = Math.max(0, Math.min(100, score));

  let grade: TrustScore["grade"];
  let label: string;
  if (score >= 85) { grade = "A"; label = "Güvenilir"; }
  else if (score >= 70) { grade = "B"; label = "İyi"; }
  else if (score >= 55) { grade = "C"; label = "Orta"; }
  else if (score >= 35) { grade = "D"; label = "Şüpheli"; }
  else { grade = "F"; label = "Riskli"; }

  return { score, grade, label, factors };
}

// ─── Price Estimate ──────────────────────────────────────────────────────────

export async function estimatePrice(car: CarWithHistory): Promise<PriceEstimate> {
  await new Promise((r) => setTimeout(r, 1100 + Math.random() * 800));

  const basePrice = brandBase(car.brand, car.year);
  const adjustments: { label: string; amount: number }[] = [];

  const expectedKm = (2026 - car.year) * 15000;
  const kmDelta = car.currentMileage - expectedKm;
  if (Math.abs(kmDelta) > 5000) {
    const kmAdj = -Math.round((kmDelta / 1000) * 1500);
    adjustments.push({
      label: kmDelta > 0
        ? `Yüksek km (${car.currentMileage.toLocaleString("tr-TR")})`
        : `Düşük km (${car.currentMileage.toLocaleString("tr-TR")})`,
      amount: kmAdj,
    });
  }

  const accidents = car.history.filter((e) => e.eventType === "ACCIDENT").length;
  if (accidents > 0) {
    adjustments.push({ label: `${accidents} kaza kaydı`, amount: -Math.round(basePrice * 0.08 * accidents) });
  }

  const parts = car.history.filter((e) => e.eventType === "PART_CHANGE").length;
  if (parts > 0) {
    adjustments.push({ label: `${parts} parça değişimi`, amount: -Math.round(basePrice * 0.02 * parts) });
  }

  const inspections = car.history.filter((e) => e.eventType === "INSPECTION").length;
  if (inspections >= 2) {
    adjustments.push({ label: "Düzenli muayene geçmişi", amount: Math.round(basePrice * 0.03) });
  }

  const recentExpertise = car.history.find(
    (e) => e.eventType === "EXPERTISE" && Date.now() - e.timestamp < 365 * 24 * 60 * 60 * 1000
  );
  if (recentExpertise) {
    adjustments.push({ label: "Güncel ekspertiz raporu", amount: Math.round(basePrice * 0.025) });
  }

  // Kayıt dışı parça cezası — merdiven altı işlem şüphesi fiyatı düşürür
  const allUnrecorded = car.history.flatMap((e) => e.unrecordedParts ?? []);
  for (const part of allUnrecorded) {
    const pct = part.severity === "high" ? 0.12 : part.severity === "medium" ? 0.07 : 0.03;
    const penalty = -Math.round(basePrice * pct);
    adjustments.push({
      label: `Kayıt dışı işlem şüphesi (${part.severity === "high" ? "yüksek" : part.severity === "medium" ? "orta" : "düşük"} risk)`,
      amount: penalty,
    });
  }

  const total = adjustments.reduce((sum, a) => sum + a.amount, basePrice);
  const estimatedPrice = Math.max(Math.round(basePrice * 0.35), total);

  let reasoning: string;
  const unrecordedCount = allUnrecorded.length;
  if (unrecordedCount > 0) {
    reasoning = `${unrecordedCount} adet kayıt dışı işlem şüphesi tespit edildi. Bu durum hem güven skorunu hem de tahmini piyasa değerini önemli ölçüde düşürdü.`;
  } else if (accidents === 0 && parts === 0) {
    reasoning = "Hasar kaydı bulunmaması ve düzenli muayene geçmişi sayesinde ortalama piyasa değerinin üzerinde fiyatlanıyor.";
  } else if (accidents > 0) {
    reasoning = `${accidents} adet kaza kaydı tahmini fiyatı düşürdü; tampon değişimi belgeli olduğundan büyük bir indirim uygulanmadı.`;
  } else {
    reasoning = "Bakım geçmişi temiz; tek dikkat edilen unsur kilometresidir.";
  }

  return { estimatedPrice, reasoning, basePrice, adjustments };
}

// ─── Market Comparison ────────────────────────────────────────────────────────

export function generateMarketComparison(car: CarWithHistory, ourPrice: number): MarketComparison {
  const base = brandBase(car.brand, car.year);
  const seed = car.tokenId * 1000 + car.year;
  const rng = (offset: number) => 0.88 + ((seed + offset) % 200) / 1000;

  const listings = [
    {
      site: "Sahibinden.com",
      siteShort: "SHB",
      accentColor: "bg-orange-500",
      price: Math.round(base * rng(1) / 1000) * 1000,
      year: car.year,
      mileage: Math.round((car.currentMileage * (0.85 + ((seed + 2) % 30) / 100)) / 1000) * 1000,
      condition: "Çok İyi",
      daysAgo: 15,
    },
    {
      site: "Arabam.com",
      siteShort: "ARB",
      accentColor: "bg-blue-600",
      price: Math.round(base * rng(3) / 1000) * 1000,
      year: car.year,
      mileage: Math.round((car.currentMileage * (0.7 + ((seed + 4) % 40) / 100)) / 1000) * 1000,
      condition: "İyi",
      daysAgo: 22,
    },
    {
      site: "Garaj.com",
      siteShort: "GRJ",
      accentColor: "bg-emerald-600",
      price: Math.round(base * rng(5) / 1000) * 1000,
      year: car.year,
      mileage: Math.round((car.currentMileage * (0.6 + ((seed + 6) % 25) / 100)) / 1000) * 1000,
      condition: "Mükemmel",
      daysAgo: 8,
    },
    {
      site: "OtomotoTR",
      siteShort: "OTO",
      accentColor: "bg-violet-600",
      price: Math.round(base * rng(7) / 1000) * 1000,
      year: car.year,
      mileage: Math.round((car.currentMileage * (0.9 + ((seed + 8) % 15) / 100)) / 1000) * 1000,
      condition: "Çok İyi",
      daysAgo: 31,
    },
    {
      site: "arabacım.net",
      siteShort: "ARC",
      accentColor: "bg-rose-600",
      price: Math.round(base * rng(9) / 1000) * 1000,
      year: car.year,
      mileage: Math.round((car.currentMileage * (0.8 + ((seed + 10) % 20) / 100)) / 1000) * 1000,
      condition: "İyi",
      daysAgo: 18,
    },
  ];

  const avgMarketPrice = Math.round(listings.reduce((s, l) => s + l.price, 0) / listings.length);
  const deltaPercent = Math.round(((ourPrice - avgMarketPrice) / avgMarketPrice) * 1000) / 10;

  let verdict: string;
  if (deltaPercent < -15) {
    verdict = "Araç piyasa değerinin belirgin şekilde altında fiyatlanıyor. Kayıt dışı işlem şüphesi bu farkın temel nedenidir.";
  } else if (deltaPercent < -5) {
    verdict = "Araç piyasa ortalamasının biraz altında. Geçmişe ilişkin dikkat edilmesi gereken noktalar mevcut.";
  } else if (deltaPercent <= 5) {
    verdict = "Araç piyasa ortalamasıyla uyumlu fiyat aralığında.";
  } else {
    verdict = "Araç piyasa ortalamasının üzerinde fiyatlanıyor; temiz geçmiş buna katkı sağlıyor.";
  }

  return { listings, avgMarketPrice, ourPrice, deltaPercent, verdict };
}

// ─── Jury Report ──────────────────────────────────────────────────────────────

export async function generateJuryReport(car: CarWithHistory): Promise<JuryReport> {
  await new Promise((r) => setTimeout(r, 1800 + Math.random() * 1000));

  const trustScore = calculateTrustScore(car);
  const priceEst = await estimatePrice(car);
  const market = generateMarketComparison(car, priceEst.estimatedPrice);

  const allUnrecorded = car.history.flatMap((e) => e.unrecordedParts ?? []);
  const unrecordedCount = allUnrecorded.length;
  const accidents = car.history.filter((e) => e.eventType === "ACCIDENT").length;
  const inspections = car.history.filter((e) => e.eventType === "INSPECTION").length;

  let recommendation: JuryReport["recommendation"];
  if (trustScore.score >= 80 && unrecordedCount === 0) recommendation = "GÜVENLI";
  else if (trustScore.score >= 50 || unrecordedCount <= 1) recommendation = "DİKKATLİ";
  else recommendation = "RİSKLİ";

  const executiveSummary: string[] = [];

  executiveSummary.push(
    `Araç ${car.year} yılından itibaren ${car.history.length} kayıtlı olay içermektedir. Tüm kayıtlar blockchain üzerinde doğrulanmıştır.`
  );

  if (accidents > 0) {
    executiveSummary.push(
      `${accidents} adet kaza kaydı tespit edilmiştir; hasar onarımı servis belgesiyle kayıt altına alınmıştır.`
    );
  }

  if (inspections >= 2) {
    executiveSummary.push(`${inspections} fenni muayene geçmişi mevcuttur; araç yasal zorunluluklara uygundur.`);
  }

  if (unrecordedCount > 0) {
    executiveSummary.push(
      `Bağımsız ekspertiz ${unrecordedCount} adet kayıt dışı işlem şüphesi tespit etmiştir. Bu işlemler blockchain üzerinde doğrulanamadı ve fiyatı %${Math.abs(market.deltaPercent).toFixed(1)} oranında piyasa altına çekmiştir.`
    );
    executiveSummary.push(
      "Satın alım öncesi bağımsız ikinci bir ekspertiz ve detaylı mekanik inceleme tavsiye edilir."
    );
  } else {
    executiveSummary.push("Kayıt dışı işlem şüphesi tespit edilmemiştir; araç geçmişi şeffaf görünmektedir.");
  }

  return {
    trustScore,
    priceEstimate: {
      estimatedPrice: priceEst.estimatedPrice,
      basePrice: priceEst.basePrice,
      adjustments: priceEst.adjustments,
    },
    marketComparison: {
      avgMarketPrice: market.avgMarketPrice,
      ourPrice: market.ourPrice,
      deltaPercent: market.deltaPercent,
    },
    unrecordedCount,
    recommendation,
    executiveSummary,
    generatedAt: Date.now(),
  };
}

export function formatTRY(amount: number): string {
  return new Intl.NumberFormat("tr-TR", {
    style: "currency",
    currency: "TRY",
    maximumFractionDigits: 0,
  }).format(amount);
}
