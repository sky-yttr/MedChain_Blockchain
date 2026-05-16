// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/token/ERC721/ERC721.sol";
import "@openzeppelin/contracts/token/ERC721/extensions/ERC721URIStorage.sol";
import "@openzeppelin/contracts/access/Ownable.sol";


contract MedicalIntegrity is ERC721, ERC721URIStorage, Ownable {

   
    address public admin;
    uint256 private _nextTokenId;

    enum RecordStatus { Live, Expired, Revoked }

    struct DoctorInfo {
        bytes32  idHash;        // keccak256 of the uploaded Health-ID file
        uint256  tokenId;
        bool     isRegistered;
        bool     isApproved;    // set to true by admin via approveDoctor()
        uint256  registeredAt;
        string   name;          // doctor's full name, saved on-chain at registration
        address  wallet;
    }

    struct MedicalRecord {
        bytes32      documentHash;
        string       patientName;
        string       documentType;
        uint256      timestamp;
        address      issuedBy;
        RecordStatus status;
    }

    mapping(address  => DoctorInfo)    public doctors;
    mapping(bytes32  => MedicalRecord) public records;
    mapping(address  => bytes32[])     private _doctorRecords;
    bytes32[]  private _allHashes;
    address[]  private _allDoctors;

   
    event DoctorRegistered(address indexed doctor, string name, bytes32 idHash);
    event DoctorApproved(address indexed doctor, uint256 tokenId);
    event RecordIssued(bytes32 indexed recordHash, address indexed doctor, string patientName);
    event RecordRevoked(bytes32 indexed recordHash);
    event RecordExpired(bytes32 indexed recordHash);

    
    modifier onlyAdmin() {
        require(msg.sender == admin, "Not admin");
        _;
    }

    modifier onlyDoctor() {
        require(doctors[msg.sender].isRegistered, "Not a registered doctor");
        require(doctors[msg.sender].isApproved,   "Not approved by admin");
        require(balanceOf(msg.sender) > 0,        "Doctor NFT required");
        _;
    }

    
    constructor() ERC721("MedChain Doctor License", "MCDL") Ownable(msg.sender) {
        admin = msg.sender;
    }

        function _update(address to, uint256 tokenId, address auth)
        internal
        override(ERC721)
        returns (address)
    {
        address from = _ownerOf(tokenId);
        if (from != address(0) && to != address(0)) {
            revert("Soulbound: non-transferable");
        }
        return super._update(to, tokenId, auth);
    }

    
    function registerDoctor(bytes32 idHash, string calldata name) external {
        require(!doctors[msg.sender].isRegistered, "Already registered");
        require(idHash != bytes32(0), "Invalid ID hash");
        require(bytes(name).length > 0, "Name required");

        doctors[msg.sender] = DoctorInfo({
            idHash:       idHash,
            tokenId:      0,
            isRegistered: true,
            isApproved:   false,
            registeredAt: block.timestamp,
            name:         name,
            wallet:       msg.sender
        });

        _allDoctors.push(msg.sender);
        emit DoctorRegistered(msg.sender, name, idHash);
    }

    function approveDoctor(address _doctor) external onlyAdmin {
        require(doctors[_doctor].isRegistered, "Doctor not registered");
        require(!doctors[_doctor].isApproved,  "Already approved");

        uint256 tokenId = _nextTokenId++;
        doctors[_doctor].isApproved = true;
        doctors[_doctor].tokenId    = tokenId;

        _safeMint(_doctor, tokenId);
        emit DoctorApproved(_doctor, tokenId);
    }

    
    function issueRecord(
        bytes32 documentHash,
        string calldata patientName,
        string calldata documentType
    ) external onlyDoctor {
        require(documentHash != bytes32(0), "Invalid document hash");
        require(records[documentHash].timestamp == 0, "Record already exists");

        records[documentHash] = MedicalRecord({
            documentHash: documentHash,
            patientName:  patientName,
            documentType: documentType,
            timestamp:    block.timestamp,
            issuedBy:     msg.sender,
            status:       RecordStatus.Live
        });

        _doctorRecords[msg.sender].push(documentHash);
        _allHashes.push(documentHash);

        emit RecordIssued(documentHash, msg.sender, patientName);
    }

   
    function verifyRecord(bytes32 documentHash) external view returns (
        bool         exists,
        string memory patientName,
        string memory documentType,
        uint256      timestamp,
        address      issuedBy,
        RecordStatus status
    ) {
        MedicalRecord storage r = records[documentHash];
        exists       = r.timestamp != 0;
        patientName  = r.patientName;
        documentType = r.documentType;
        timestamp    = r.timestamp;
        issuedBy     = r.issuedBy;
        status       = r.status;
    }

    
    function revokeRecord(bytes32 documentHash) external {
        MedicalRecord storage r = records[documentHash];
        require(r.timestamp != 0, "Record does not exist");
        require(r.issuedBy == msg.sender || msg.sender == admin, "Not authorized");
        r.status = RecordStatus.Revoked;
        emit RecordRevoked(documentHash);
    }

   
    function expireRecord(bytes32 documentHash) external onlyAdmin {
        require(records[documentHash].timestamp != 0, "Record does not exist");
        records[documentHash].status = RecordStatus.Expired;
        emit RecordExpired(documentHash);
    }

    function getPendingDoctors() external view returns (address[] memory pending) {
        uint count;
        for (uint i; i < _allDoctors.length; i++) {
            if (doctors[_allDoctors[i]].isRegistered && !doctors[_allDoctors[i]].isApproved) count++;
        }
        pending = new address[](count);
        uint idx;
        for (uint i; i < _allDoctors.length; i++) {
            if (doctors[_allDoctors[i]].isRegistered && !doctors[_allDoctors[i]].isApproved) {
                pending[idx++] = _allDoctors[i];
            }
        }
    }

    function isDoctorRegistered(address addr) external view returns (bool) {
        return doctors[addr].isRegistered;
    }

    function getDoctorRecords(address doctor) external view returns (bytes32[] memory) {
        return _doctorRecords[doctor];
    }

    function totalRecords() external view returns (uint256) {
        return _allHashes.length;
    }

   
    function tokenURI(uint256 tokenId)
        public view override(ERC721, ERC721URIStorage) returns (string memory)
    {
        return super.tokenURI(tokenId);
    }

    function supportsInterface(bytes4 interfaceId)
        public view override(ERC721, ERC721URIStorage) returns (bool)
    {
        return super.supportsInterface(interfaceId);
    }
}
