/**
 * Demo Relayer — Gerçek Polygon Amoy İşlemleri
 *
 * Sunum sırasında demo rolüyle event/mint eklendiğinde,
 * bu servis arka planda deploy cüzdanını kullanarak gerçek bir tx gönderir.
 * Böylece Polygonscan'da doğrulanabilir gerçek tx hash'i alınır.
 *
 * NOT: Bu SADECE testnet demo private key'i — gerçek para yok.
 */

import {
  createWalletClient,
  createPublicClient,
  http,
  parseAbi,
  type Hash,
} from "viem";
import { privateKeyToAccount } from "viem/accounts";
import { polygonAmoy } from "viem/chains";
import { CAR_NFT_ABI, CONTRACT_ADDRESS, IS_DEPLOYED, CHAIN_EVENT_TYPE } from "./contract";
import type { EventType } from "./types";

// Demo private key — Polygon Amoy testnet, sadece sunum için
const DEMO_PK = (import.meta.env.VITE_DEMO_PRIVATE_KEY ?? "") as `0x${string}`;

function getRelayerClients() {
  if (!DEMO_PK || DEMO_PK === "0x" || DEMO_PK.length < 10) return null;
  try {
    const account = privateKeyToAccount(DEMO_PK);
    const walletClient = createWalletClient({
      account,
      chain: polygonAmoy,
      transport: http("https://rpc-amoy.polygon.technology/"),
    });
    const publicClient = createPublicClient({
      chain: polygonAmoy,
      transport: http("https://rpc-amoy.polygon.technology/"),
    });
    return { walletClient, publicClient, account };
  } catch {
    return null;
  }
}

/** Demo mint — gerçek tx gönderir, hash döner */
export async function relayMintCar(params: {
  toAddress: string;
  vin: string;
  brand: string;
  model: string;
  year: number;
  plateNumber: string;
  initialMileage: number;
}): Promise<Hash | null> {
  if (!IS_DEPLOYED) return null;
  const clients = getRelayerClients();
  if (!clients) return null;

  try {
    const hash = await clients.walletClient.writeContract({
      address: CONTRACT_ADDRESS,
      abi: CAR_NFT_ABI,
      functionName: "mintCar",
      args: [
        params.toAddress as `0x${string}`,
        params.vin,
        params.brand,
        params.model,
        params.year,
        params.plateNumber,
        params.initialMileage,
      ],
    });
    console.log("[Demo Relayer] mintCar tx:", hash);
    return hash;
  } catch (err: any) {
    // VIN already registered on-chain → hata değil, zaten kayıtlı
    console.warn("[Demo Relayer] mintCar failed (VIN possibly already on-chain):", err?.shortMessage ?? err?.message);
    return null;
  }
}

/** Demo addEvent — gerçek tx gönderir, hash döner */
export async function relayAddEvent(params: {
  tokenId: number;
  eventType: EventType;
  mileage: number;
  description: string;
  ipfsHash?: string;
}): Promise<Hash | null> {
  if (!IS_DEPLOYED) return null;
  const clients = getRelayerClients();
  if (!clients) return null;

  const eventTypeNum = CHAIN_EVENT_TYPE[params.eventType] ?? 4;

  try {
    const hash = await clients.walletClient.writeContract({
      address: CONTRACT_ADDRESS,
      abi: CAR_NFT_ABI,
      functionName: "addEvent",
      args: [
        BigInt(params.tokenId),
        eventTypeNum,
        params.mileage,
        params.description,
        params.ipfsHash ?? "",
      ],
    });
    console.log("[Demo Relayer] addEvent tx:", hash);
    return hash;
  } catch (err: any) {
    console.warn("[Demo Relayer] addEvent failed:", err?.shortMessage ?? err?.message);
    return null;
  }
}

/** Relayer'ın aktif olup olmadığını kontrol et */
export function isRelayerActive(): boolean {
  return IS_DEPLOYED && !!DEMO_PK && DEMO_PK.length > 10;
}
