export const CONTRACT_ADDRESS = (import.meta.env.VITE_CONTRACT_ADDRESS ?? "") as `0x${string}`;
export const IS_DEPLOYED = CONTRACT_ADDRESS.startsWith("0x") && CONTRACT_ADDRESS.length === 42;

export const CHAIN_EVENT_TYPE: Record<string, number> = {
  MINT: 0,
  INSPECTION: 1,
  ACCIDENT: 2,
  PART_CHANGE: 3,
  SERVICE: 4,
  OWNER_CHANGE: 5,
  EXPERTISE: 6,
};

export const CHAIN_EVENT_TYPE_REVERSE: Record<number, string> = {
  0: "MINT",
  1: "INSPECTION",
  2: "ACCIDENT",
  3: "PART_CHANGE",
  4: "SERVICE",
  5: "OWNER_CHANGE",
  6: "EXPERTISE",
};

export const CAR_NFT_ABI = [
  {
    name: "getCar",
    type: "function",
    stateMutability: "view",
    inputs: [{ name: "tokenId", type: "uint256" }],
    outputs: [
      {
        name: "",
        type: "tuple",
        components: [
          { name: "vin", type: "string" },
          { name: "brand", type: "string" },
          { name: "model", type: "string" },
          { name: "year", type: "uint16" },
          { name: "plateNumber", type: "string" },
          { name: "initialMileage", type: "uint32" },
          { name: "mintedAt", type: "uint256" },
        ],
      },
    ],
  },
  {
    name: "getEvents",
    type: "function",
    stateMutability: "view",
    inputs: [{ name: "tokenId", type: "uint256" }],
    outputs: [
      {
        name: "",
        type: "tuple[]",
        components: [
          { name: "eventType", type: "uint8" },
          { name: "mileage", type: "uint32" },
          { name: "description", type: "string" },
          { name: "ipfsHash", type: "string" },
          { name: "recordedBy", type: "address" },
          { name: "timestamp", type: "uint256" },
        ],
      },
    ],
  },
  {
    name: "totalSupply",
    type: "function",
    stateMutability: "view",
    inputs: [],
    outputs: [{ name: "", type: "uint256" }],
  },
  {
    name: "vinToTokenId",
    type: "function",
    stateMutability: "view",
    inputs: [{ name: "vin", type: "string" }],
    outputs: [{ name: "", type: "uint256" }],
  },
  {
    name: "plateToTokenId",
    type: "function",
    stateMutability: "view",
    inputs: [{ name: "plate", type: "string" }],
    outputs: [{ name: "", type: "uint256" }],
  },
  {
    name: "ownerOf",
    type: "function",
    stateMutability: "view",
    inputs: [{ name: "tokenId", type: "uint256" }],
    outputs: [{ name: "", type: "address" }],
  },
  {
    name: "getEventCount",
    type: "function",
    stateMutability: "view",
    inputs: [{ name: "tokenId", type: "uint256" }],
    outputs: [{ name: "", type: "uint256" }],
  },
  {
    name: "mintCar",
    type: "function",
    stateMutability: "nonpayable",
    inputs: [
      { name: "to", type: "address" },
      { name: "vin", type: "string" },
      { name: "brand", type: "string" },
      { name: "model", type: "string" },
      { name: "year", type: "uint16" },
      { name: "plateNumber", type: "string" },
      { name: "initialMileage", type: "uint32" },
    ],
    outputs: [{ name: "tokenId", type: "uint256" }],
  },
  {
    name: "addEvent",
    type: "function",
    stateMutability: "nonpayable",
    inputs: [
      { name: "tokenId", type: "uint256" },
      { name: "eventType", type: "uint8" },
      { name: "mileage", type: "uint32" },
      { name: "description", type: "string" },
      { name: "ipfsHash", type: "string" },
    ],
    outputs: [],
  },
  {
    name: "addRecorder",
    type: "function",
    stateMutability: "nonpayable",
    inputs: [{ name: "account", type: "address" }],
    outputs: [],
  },
  {
    name: "CarMinted",
    type: "event",
    inputs: [
      { name: "tokenId", type: "uint256", indexed: true },
      { name: "vin", type: "string", indexed: false },
      { name: "owner", type: "address", indexed: true },
    ],
  },
  {
    name: "EventAdded",
    type: "event",
    inputs: [
      { name: "tokenId", type: "uint256", indexed: true },
      { name: "eventType", type: "uint8", indexed: false },
      { name: "recorder", type: "address", indexed: true },
    ],
  },
  {
    name: "safeTransferFrom",
    type: "function",
    stateMutability: "nonpayable",
    inputs: [
      { name: "from", type: "address" },
      { name: "to", type: "address" },
      { name: "tokenId", type: "uint256" },
    ],
    outputs: [],
  },
] as const;
