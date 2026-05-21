
export const CONTRACT_ADDRESS = "0xF45cC46e0592D9D7D4f5eB6D563586F13a533d34";

export const ABI = [
  // ── admin 
  {
    inputs: [],
    name: "admin",
    outputs: [{ internalType: "address", name: "", type: "address" }],
    stateMutability: "view",
    type: "function",
  },
  // ── registerDoctor ───────────────────────────────────────────────────────
  {
    inputs: [
      { internalType: "bytes32", name: "idHash", type: "bytes32" },
      { internalType: "string",  name: "name",   type: "string"  },
    ],
    name: "registerDoctor",
    outputs: [],
    stateMutability: "nonpayable",
    type: "function",
  },
  // ── approveDoctor 
  {
    inputs: [{ internalType: "address", name: "_doctor", type: "address" }],
    name: "approveDoctor",
    outputs: [],
    stateMutability: "nonpayable",
    type: "function",
  },
  // ── issueRecord
  {
    inputs: [
      { internalType: "bytes32", name: "documentHash", type: "bytes32" },
      { internalType: "string",  name: "patientName",  type: "string"  },
      { internalType: "string",  name: "documentType", type: "string"  },
    ],
    name: "issueRecord",
    outputs: [],
    stateMutability: "nonpayable",
    type: "function",
  },
  // ── verifyRecord
  {
    inputs: [{ internalType: "bytes32", name: "documentHash", type: "bytes32" }],
    name: "verifyRecord",
    outputs: [
      { internalType: "bool",    name: "exists",       type: "bool"    },
      { internalType: "string",  name: "patientName",  type: "string"  },
      { internalType: "string",  name: "documentType", type: "string"  },
      { internalType: "uint256", name: "timestamp",    type: "uint256" },
      { internalType: "address", name: "issuedBy",     type: "address" },
      { internalType: "uint8",   name: "status",       type: "uint8"   },
    ],
    stateMutability: "view",
    type: "function",
  },
  // ── revokeRecord ─────────────────────────────────────────────────────────
  {
    inputs: [{ internalType: "bytes32", name: "documentHash", type: "bytes32" }],
    name: "revokeRecord",
    outputs: [],
    stateMutability: "nonpayable",
    type: "function",
  },
  // ── expireRecord
  {
    inputs: [{ internalType: "bytes32", name: "documentHash", type: "bytes32" }],
    name: "expireRecord",
    outputs: [],
    stateMutability: "nonpayable",
    type: "function",
  },
  // ── getPendingDoctors ─────────────────────────────────────────────────────
  {
    inputs: [],
    name: "getPendingDoctors",
    outputs: [{ internalType: "address[]", name: "pending", type: "address[]" }],
    stateMutability: "view",
    type: "function",
  },
  // ── isDoctorRegistered ───────────────────────────────────────────────────
  {
    inputs: [{ internalType: "address", name: "addr", type: "address" }],
    name: "isDoctorRegistered",
    outputs: [{ internalType: "bool", name: "", type: "bool" }],
    stateMutability: "view",
    type: "function",
  },
  // ── balanceOf 
  {
    inputs: [{ internalType: "address", name: "owner", type: "address" }],
    name: "balanceOf",
    outputs: [{ internalType: "uint256", name: "", type: "uint256" }],
    stateMutability: "view",
    type: "function",
  },
  // ── getDoctorRecords ─────────────────────────────────────────────────────
  {
    inputs: [{ internalType: "address", name: "doctor", type: "address" }],
    name: "getDoctorRecords",
    outputs: [{ internalType: "bytes32[]", name: "", type: "bytes32[]" }],
    stateMutability: "view",
    type: "function",
  },
  // ── totalRecords ─────────────────────────────────────────────────────────
  {
    inputs: [],
    name: "totalRecords",
    outputs: [{ internalType: "uint256", name: "", type: "uint256" }],
    stateMutability: "view",
    type: "function",
  },
  // ── doctors mapping ──────────────────────────────────────────────────────
  {
    inputs: [{ internalType: "address", name: "", type: "address" }],
    name: "doctors",
    outputs: [
      { internalType: "bytes32", name: "idHash",       type: "bytes32" },
      { internalType: "uint256", name: "tokenId",      type: "uint256" },
      { internalType: "bool",    name: "isRegistered", type: "bool"    },
      { internalType: "bool",    name: "isApproved",   type: "bool"    },
      { internalType: "uint256", name: "registeredAt", type: "uint256" },
      { internalType: "string",  name: "name",         type: "string"  },
      { internalType: "address", name: "wallet",       type: "address" },
    ],
    stateMutability: "view",
    type: "function",
  },
  // ── Events ───────────────────────────────────────────────────────────────
  {
    anonymous: false,
    inputs: [
      { indexed: true,  internalType: "address", name: "doctor",  type: "address" },
      { indexed: false, internalType: "string",  name: "name",    type: "string"  },
      { indexed: false, internalType: "bytes32", name: "idHash",  type: "bytes32" },
    ],
    name: "DoctorRegistered",
    type: "event",
  },
  {
    anonymous: false,
    inputs: [
      { indexed: true,  internalType: "address", name: "doctor",  type: "address" },
      { indexed: false, internalType: "uint256", name: "tokenId", type: "uint256" },
    ],
    name: "DoctorApproved",
    type: "event",
  },
  {
    anonymous: false,
    inputs: [
      { indexed: true,  internalType: "bytes32", name: "recordHash",  type: "bytes32" },
      { indexed: true,  internalType: "address", name: "doctor",      type: "address" },
      { indexed: false, internalType: "string",  name: "patientName", type: "string"  },
    ],
    name: "RecordIssued",
    type: "event",
  },
  {
    anonymous: false,
    inputs: [
      { indexed: true, internalType: "bytes32", name: "recordHash", type: "bytes32" },
    ],
    name: "RecordRevoked",
    type: "event",
  },
];
