import { useWriteContract } from "wagmi";
import { useAccount } from "wagmi";
import { CAR_NFT_ABI, CONTRACT_ADDRESS, IS_DEPLOYED, CHAIN_EVENT_TYPE } from "@/lib/contract";
import type { EventType } from "@/lib/types";

export function useBlockchainAddEvent() {
  const { address, isConnected: wagmiConnected } = useAccount();
  const { writeContractAsync, isPending } = useWriteContract();

  const addEventOnChain = async (params: {
    tokenId: number;
    eventType: EventType;
    mileage: number;
    description: string;
    ipfsHash?: string;
  }): Promise<string | null> => {
    if (!IS_DEPLOYED || !wagmiConnected || !address) return null;
    try {
      const eventTypeNum = CHAIN_EVENT_TYPE[params.eventType] ?? 4;
      const txHash = await writeContractAsync({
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
      return txHash;
    } catch (err) {
      console.error(err);
      return null;
    }
  };

  return { addEventOnChain, isPending };
}
