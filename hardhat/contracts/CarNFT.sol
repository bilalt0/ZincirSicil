// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/token/ERC721/ERC721.sol";
import "@openzeppelin/contracts/access/AccessControl.sol";
import "@openzeppelin/contracts/utils/Strings.sol";

contract CarNFT is ERC721, AccessControl {
    using Strings for uint256;

    bytes32 public constant RECORDER_ROLE = keccak256("RECORDER_ROLE");

    struct CarData {
        string vin;
        string brand;
        string model;
        uint16 year;
        string plateNumber;
        uint32 initialMileage;
        uint256 mintedAt;
    }

    struct CarEvent {
        uint8   eventType;
        uint32  mileage;
        string  description;
        string  ipfsHash;
        address recordedBy;
        uint256 timestamp;
    }

    uint256 private _nextTokenId;

    mapping(uint256 => CarData)    private _cars;
    mapping(uint256 => CarEvent[]) private _events;
    mapping(string  => uint256)    public  vinToTokenId;
    mapping(string  => uint256)    public  plateToTokenId;

    event CarMinted (uint256 indexed tokenId, string vin, address indexed owner);
    event EventAdded(uint256 indexed tokenId, uint8 eventType, address indexed recorder);

    constructor() ERC721("CarChain", "CAR") {
        _grantRole(DEFAULT_ADMIN_ROLE, msg.sender);
        _grantRole(RECORDER_ROLE, msg.sender);
    }

    // ─── Write ────────────────────────────────────────────────────────────────

    function mintCar(
        address to,
        string calldata vin,
        string calldata brand,
        string calldata model,
        uint16 year,
        string calldata plateNumber,
        uint32 initialMileage
    ) external onlyRole(RECORDER_ROLE) returns (uint256 tokenId) {
        require(vinToTokenId[vin] == 0, "CarNFT: VIN already registered");
        tokenId = ++_nextTokenId;
        _safeMint(to, tokenId);
        _cars[tokenId] = CarData(vin, brand, model, year, plateNumber, initialMileage, block.timestamp);
        vinToTokenId[vin] = tokenId;
        plateToTokenId[plateNumber] = tokenId;
        _events[tokenId].push(CarEvent({
            eventType: 0,
            mileage: initialMileage,
            description: "Arac blockchain'e tescil edildi.",
            ipfsHash: "",
            recordedBy: msg.sender,
            timestamp: block.timestamp
        }));
        emit CarMinted(tokenId, vin, to);
    }

    function addEvent(
        uint256 tokenId,
        uint8 eventType,
        uint32 mileage,
        string calldata description,
        string calldata ipfsHash
    ) external onlyRole(RECORDER_ROLE) {
        require(_ownerOf(tokenId) != address(0), "CarNFT: nonexistent token");
        _events[tokenId].push(CarEvent({
            eventType: eventType,
            mileage: mileage,
            description: description,
            ipfsHash: ipfsHash,
            recordedBy: msg.sender,
            timestamp: block.timestamp
        }));
        emit EventAdded(tokenId, eventType, msg.sender);
    }

    function addRecorder(address account) external onlyRole(DEFAULT_ADMIN_ROLE) {
        _grantRole(RECORDER_ROLE, account);
    }

    function removeRecorder(address account) external onlyRole(DEFAULT_ADMIN_ROLE) {
        _revokeRole(RECORDER_ROLE, account);
    }

    // ─── Read ─────────────────────────────────────────────────────────────────

    function getCar(uint256 tokenId) external view returns (CarData memory) {
        require(_ownerOf(tokenId) != address(0), "CarNFT: nonexistent token");
        return _cars[tokenId];
    }

    function getEvents(uint256 tokenId) external view returns (CarEvent[] memory) {
        return _events[tokenId];
    }

    function getEventCount(uint256 tokenId) external view returns (uint256) {
        return _events[tokenId].length;
    }

    function totalSupply() external view returns (uint256) {
        return _nextTokenId;
    }

    // ─── On-chain SVG tokenURI ─────────────────────────────────────────────────

    function tokenURI(uint256 tokenId) public view override returns (string memory) {
        require(_ownerOf(tokenId) != address(0), "CarNFT: nonexistent token");
        CarData memory car = _cars[tokenId];
        uint256 eventCount = _events[tokenId].length;
        string memory json = string.concat(
            '{"name":"CarChain #', tokenId.toString(), ' - ', car.brand, ' ', car.model, '",',
            '"description":"On-chain arac gecmisi NFT. VIN: ', car.vin, '",',
            '"attributes":[',
                '{"trait_type":"Brand","value":"', car.brand, '"},',
                '{"trait_type":"Model","value":"', car.model, '"},',
                '{"trait_type":"Year","value":', uint256(car.year).toString(), '},',
                '{"trait_type":"Plate","value":"', car.plateNumber, '"},',
                '{"trait_type":"VIN","value":"', car.vin, '"},',
                '{"trait_type":"Events","value":', eventCount.toString(), '},',
                '{"trait_type":"Network","value":"Polygon Amoy"}',
            ']}'
        );
        return string.concat("data:application/json,", json);
    }

    // ─── Interface ────────────────────────────────────────────────────────────

    function supportsInterface(bytes4 interfaceId)
        public view override(ERC721, AccessControl) returns (bool)
    {
        return super.supportsInterface(interfaceId);
    }
}
