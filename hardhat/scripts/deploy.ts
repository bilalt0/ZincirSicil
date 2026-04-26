import { ethers } from "hardhat";

async function main() {
  const [deployer] = await ethers.getSigners();

  console.log("=".repeat(60));
  console.log("Deploying CarNFT contract...");
  console.log("Deployer address:", deployer.address);
  console.log(
    "Deployer balance:",
    ethers.formatEther(await ethers.provider.getBalance(deployer.address)),
    "MATIC"
  );
  console.log("=".repeat(60));

  // Deploy the contract
  const CarNFT = await ethers.getContractFactory("CarNFT");
  const carNFT = await CarNFT.deploy();
  await carNFT.waitForDeployment();

  const contractAddress = await carNFT.getAddress();

  console.log("\nCarNFT deployed successfully!");
  console.log("Contract address:", contractAddress);
  console.log("=".repeat(60));

  // ----------------------------------------------------------------
  // Seed demo data: Volkswagen Polo
  // ----------------------------------------------------------------
  console.log("\nSeeding demo Volkswagen Polo...");

  const vin = "WVWZZZ6RZKU123456";
  const brand = "Volkswagen";
  const model = "Polo 1.0 TSI Comfortline";
  const year = 2019;
  const plateNumber = "34ABC123";
  const initialMileage = 0;

  // Mint the car NFT to the deployer's address
  const mintTx = await carNFT.mintCar(
    deployer.address,
    vin,
    brand,
    model,
    year,
    plateNumber,
    initialMileage
  );
  const mintReceipt = await mintTx.wait();
  console.log(`  Car minted. Tx hash: ${mintReceipt?.hash}`);

  // Retrieve tokenId from mapping
  const tokenId = await carNFT.vinToTokenId(vin);
  console.log(`  Token ID: ${tokenId.toString()}`);

  // ----------------------------------------------------------------
  // Add 5 events
  // Event types: 1=INSPECTION, 2=ACCIDENT, 3=PART_CHANGE, 6=EXPERTISE
  // ----------------------------------------------------------------

  // Event 1: INSPECTION at 32,000 km
  const tx1 = await carNFT.addEvent(
    tokenId,
    1, // INSPECTION
    32000,
    "Periyodik bakim yapildi. Motor yagi, filtreler ve fren sistemi kontrol edildi. Herhangi bir sorun tespit edilmedi.",
    ""
  );
  await tx1.wait();
  console.log("  Event 1 added: INSPECTION at 32,000 km");

  // Event 2: ACCIDENT at 58,000 km
  const tx2 = await carNFT.addEvent(
    tokenId,
    2, // ACCIDENT
    58000,
    "On tampon ve sol on camin hasarli oldugu kaza kaydi. Hasar sigortaci tarafindan degerlendirildi.",
    ""
  );
  await tx2.wait();
  console.log("  Event 2 added: ACCIDENT at 58,000 km");

  // Event 3: PART_CHANGE at 58,100 km
  const tx3 = await carNFT.addEvent(
    tokenId,
    3, // PART_CHANGE
    58100,
    "Kaza sonrasi on tampon ve sol on cam degistirildi. Orijinal yedek parca kullanildi.",
    ""
  );
  await tx3.wait();
  console.log("  Event 3 added: PART_CHANGE at 58,100 km");

  // Event 4: INSPECTION at 71,500 km
  const tx4 = await carNFT.addEvent(
    tokenId,
    1, // INSPECTION
    71500,
    "Periyodik bakim yapildi. Fren balatalari ve amortisörler kontrol edildi. Arka fren balatalari degistirildi.",
    ""
  );
  await tx4.wait();
  console.log("  Event 4 added: INSPECTION at 71,500 km");

  // Event 5: EXPERTISE at 89,000 km
  const tx5 = await carNFT.addEvent(
    tokenId,
    6, // EXPERTISE
    89000,
    "Arac ekspertiz muayenesinden gecti. Sasiye, motor ve elektrik sistemleri kapsamli sekilde incelendi. Arac genel durumu iyi olarak degerlendirildi.",
    ""
  );
  await tx5.wait();
  console.log("  Event 5 added: EXPERTISE at 89,000 km");

  // ----------------------------------------------------------------
  // Summary
  // ----------------------------------------------------------------
  const eventCount = await carNFT.getEventCount(tokenId);

  console.log("\n" + "=".repeat(60));
  console.log("DEPLOYMENT COMPLETE");
  console.log("=".repeat(60));
  console.log(`Contract address : ${contractAddress}`);
  console.log(`Token ID         : ${tokenId.toString()}`);
  console.log(`VIN              : ${vin}`);
  console.log(`Plate            : ${plateNumber}`);
  console.log(`Total events     : ${eventCount.toString()} (including mint event)`);
  console.log("=".repeat(60));
  console.log(
    `\nUpdate VITE_CONTRACT_ADDRESS=${contractAddress} in your .env file`
  );
  console.log("=".repeat(60));
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
