import { useWriteContract, useAccount } from "wagmi";
import { useWallets } from "@privy-io/react-auth";
import { CAR_NFT_ABI, CONTRACT_ADDRESS, IS_DEPLOYED, CHAIN_EVENT_TYPE } from "@/lib/contract";
import { useCarStore } from "@/lib/store";
import { useWallet } from "@/lib/wallet-store";

export function useTransferCar() {
  const { address: wagmiAddress, isConnected: wagmiConnected } = useAccount();
  const { wallets } = useWallets();
  const { wallet: mockWallet } = useWallet();
  const { writeContractAsync, isPending } = useWriteContract();
  const transferOwner = useCarStore((s) => s.transferOwner);

  const embeddedWallet = wallets.find((w) => w.walletClientType === "privy") ?? wallets[0];
  const currentAddress = mockWallet?.address ?? wagmiAddress ?? embeddedWallet?.address ?? null;

  const transferCar = async (params: {
    tokenId: number;
    toAddress: string;
    currentMileage: number;
  }): Promise<{ success: boolean; txHash?: string; error?: string }> => {
    if (!currentAddress) return { success: false, error: "Cüzdan bağlı değil" };
    if (!params.toAddress.startsWith("0x") || params.toAddress.length !== 42) {
      return { success: false, error: "Geçersiz Ethereum adresi" };
    }

    // Demo mock wallet → always use mock store, never real blockchain
    const isDemoMode = !!mockWallet;
    if (!isDemoMode && IS_DEPLOYED && wagmiConnected) {
      try {
        await writeContractAsync({
          address: CONTRACT_ADDRESS,
          abi: CAR_NFT_ABI,
          functionName: "addEvent",
          args: [
            BigInt(params.tokenId),
            CHAIN_EVENT_TYPE["OWNER_CHANGE"],
            params.currentMileage,
            `Araç ${params.toAddress.slice(0, 6)}...${params.toAddress.slice(-4)} adresine devredildi`,
            "",
          ],
        });

        const txHash = await writeContractAsync({
          address: CONTRACT_ADDRESS,
          abi: CAR_NFT_ABI,
          functionName: "safeTransferFrom",
          args: [
            currentAddress as `0x${string}`,
            params.toAddress as `0x${string}`,
            BigInt(params.tokenId),
          ],
        });

        return { success: true, txHash };
      } catch (err: any) {
        return { success: false, error: err?.shortMessage ?? err?.message ?? "İşlem başarısız" };
      }
    } else {
      try {
        const { txHash } = transferOwner(
          params.tokenId,
          params.toAddress,
          currentAddress,
          mockWallet?.label ?? "Sahip",
        );
        return { success: true, txHash };
      } catch (err: any) {
        return { success: false, error: err?.message ?? "İşlem başarısız" };
      }
    }
  };

  return { transferCar, isPending, currentAddress };
}
