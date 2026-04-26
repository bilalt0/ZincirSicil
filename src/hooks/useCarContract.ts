import { useReadContract, useReadContracts } from "wagmi";
import { CAR_NFT_ABI, CONTRACT_ADDRESS, IS_DEPLOYED, CHAIN_EVENT_TYPE_REVERSE } from "@/lib/contract";
import type { CarWithHistory, CarEvent } from "@/lib/types";

function chainEventToAppEvent(
  evt: {
    eventType: number;
    mileage: number;
    description: string;
    ipfsHash: string;
    recordedBy: string;
    timestamp: bigint;
  },
  tokenId: number,
  index: number
): CarEvent {
  return {
    id: `${tokenId}-${index}`,
    eventType: (CHAIN_EVENT_TYPE_REVERSE[evt.eventType] ?? "SERVICE") as CarEvent["eventType"],
    timestamp: Number(evt.timestamp) * 1000,
    mileage: evt.mileage,
    description: evt.description,
    ipfsHash: evt.ipfsHash || "ipfs://mock",
    recordedBy: evt.recordedBy,
    recordedByLabel: evt.recordedBy.slice(0, 8) + "…",
    txHash: "0x" + "0".repeat(64),
  };
}

function buildCarWithHistory(
  tokenId: number,
  carData: { vin: string; brand: string; model: string; year: number; plateNumber: string; initialMileage: number; mintedAt: bigint },
  owner: string,
  events: Array<{ eventType: number; mileage: number; description: string; ipfsHash: string; recordedBy: string; timestamp: bigint }>
): CarWithHistory {
  const appEvents = events.map((e, i) => chainEventToAppEvent(e, tokenId, i));
  const currentMileage = appEvents.reduce((max, e) => Math.max(max, e.mileage), 0);
  return {
    tokenId,
    vin: carData.vin,
    brand: carData.brand,
    model: carData.model,
    year: carData.year,
    plateNumber: carData.plateNumber,
    currentOwner: owner,
    mintedAt: Number(carData.mintedAt) * 1000,
    mintTxHash: "0x" + "0".repeat(64),
    history: appEvents,
    currentMileage,
  };
}

export function useChainCar(tokenId: number | null) {
  const enabled = IS_DEPLOYED && tokenId !== null && tokenId > 0;

  const { data, isLoading, error, refetch } = useReadContracts({
    contracts: [
      {
        address: CONTRACT_ADDRESS,
        abi: CAR_NFT_ABI,
        functionName: "getCar",
        args: tokenId ? [BigInt(tokenId)] : undefined,
      },
      {
        address: CONTRACT_ADDRESS,
        abi: CAR_NFT_ABI,
        functionName: "getEvents",
        args: tokenId ? [BigInt(tokenId)] : undefined,
      },
      {
        address: CONTRACT_ADDRESS,
        abi: CAR_NFT_ABI,
        functionName: "ownerOf",
        args: tokenId ? [BigInt(tokenId)] : undefined,
      },
    ],
    query: { enabled },
  });

  const car: CarWithHistory | null = (() => {
    if (!data || !tokenId) return null;
    const [carRes, eventsRes, ownerRes] = data;
    if (carRes.status !== "success" || eventsRes.status !== "success" || ownerRes.status !== "success") return null;
    return buildCarWithHistory(
      tokenId,
      carRes.result as any,
      ownerRes.result as string,
      eventsRes.result as any[]
    );
  })();

  return { car, isLoading: enabled && isLoading, error, refetch };
}

export function useChainTokenByVin(vin: string | null) {
  const { data } = useReadContract({
    address: CONTRACT_ADDRESS,
    abi: CAR_NFT_ABI,
    functionName: "vinToTokenId",
    args: vin ? [vin.toUpperCase().trim()] : undefined,
    query: { enabled: IS_DEPLOYED && !!vin },
  });
  return data ? Number(data) : null;
}

export function useChainTokenByPlate(plate: string | null) {
  const { data } = useReadContract({
    address: CONTRACT_ADDRESS,
    abi: CAR_NFT_ABI,
    functionName: "plateToTokenId",
    args: plate ? [plate.toUpperCase().replace(/\s+/g, "")] : undefined,
    query: { enabled: IS_DEPLOYED && !!plate },
  });
  return data ? Number(data) : null;
}

export function useChainTotalSupply() {
  const { data } = useReadContract({
    address: CONTRACT_ADDRESS,
    abi: CAR_NFT_ABI,
    functionName: "totalSupply",
    query: { enabled: IS_DEPLOYED },
  });
  return data ? Number(data) : 0;
}
