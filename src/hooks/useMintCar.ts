import { useWriteContract } from "wagmi";
import { useAccount } from "wagmi";
import { CAR_NFT_ABI, CONTRACT_ADDRESS, IS_DEPLOYED } from "@/lib/contract";

export function useBlockchainMint() {
  const { address, isConnected: wagmiConnected } = useAccount();
  const { writeContractAsync, isPending } = useWriteContract();

  const mintOnChain = async (params: {
    vin: string;
    brand: string;
    model: string;
    year: number;
    plateNumber: string;
    initialMileage: number;
    ownerAddress?: string;
  }): Promise<{ tokenId: number; txHash: string } | null> => {
    if (!IS_DEPLOYED || !wagmiConnected || !address) return null;
    try {
      const toAddr = (params.ownerAddress as `0x${string}`) || address;
      const txHash = await writeContractAsync({
        address: CONTRACT_ADDRESS,
        abi: CAR_NFT_ABI,
        functionName: "mintCar",
        args: [
          toAddr,
          params.vin,
          params.brand,
          params.model,
          params.year,
          params.plateNumber,
          params.initialMileage,
        ],
      });
      return { tokenId: 0, txHash };
    } catch (err) {
      console.error(err);
      return null;
    }
  };

  return { mintOnChain, isPending };
}
