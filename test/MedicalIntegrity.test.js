const { expect } = require("chai");
const { ethers } = require("hardhat");
const { loadFixture } = require("@nomicfoundation/hardhat-toolbox/network-helpers");

// ── Shared hashes (computed once, reused across all tests) ──────────────────
const ID_HASH   = ethers.keccak256(ethers.toUtf8Bytes("health-id-alice"));
const ID_HASH2  = ethers.keccak256(ethers.toUtf8Bytes("health-id-bob"));
const DOC_HASH  = ethers.keccak256(ethers.toUtf8Bytes("medical-pdf-001"));
const DOC_HASH2 = ethers.keccak256(ethers.toUtf8Bytes("medical-pdf-002"));
const ZERO      = ethers.ZeroHash;

// ── Fixtures (each builds on the previous — no loadFixture nesting) ─────────

async function deployFixture() {
  const [admin, doctor1, doctor2, stranger] = await ethers.getSigners();
  const MedicalIntegrity = await ethers.getContractFactory("MedicalIntegrity");
  const contract = await MedicalIntegrity.deploy();
  return { contract, admin, doctor1, doctor2, stranger };
}

async function registeredFixture() {
  const ctx = await deployFixture();
  await ctx.contract.connect(ctx.doctor1).registerDoctor(ID_HASH, "Dr. Alice");
  return ctx;
}

async function approvedFixture() {
  const ctx = await registeredFixture();
  await ctx.contract.connect(ctx.admin).approveDoctor(ctx.doctor1.address);
  return ctx;
}

async function recordIssuedFixture() {
  const ctx = await approvedFixture();
  await ctx.contract.connect(ctx.doctor1).issueRecord(DOC_HASH, "John Doe", "Lab Results (MRI)");
  return ctx;
}

// ── Test Suite ──────────────────────────────────────────────────────────────

describe("MedicalIntegrity", function () {

  // ── 1. Deployment ──────────────────────────────────────────────────────────

  describe("Deployment", function () {
    it("sets the deployer as admin", async function () {
      const { contract, admin } = await loadFixture(deployFixture);
      expect(await contract.admin()).to.equal(admin.address);
    });

    it("has correct ERC-721 name and symbol", async function () {
      const { contract } = await loadFixture(deployFixture);
      expect(await contract.name()).to.equal("MedChain Doctor License");
      expect(await contract.symbol()).to.equal("MCDL");
    });

    it("starts with zero total records", async function () {
      const { contract } = await loadFixture(deployFixture);
      expect(await contract.totalRecords()).to.equal(0);
    });

    it("starts with no pending doctors", async function () {
      const { contract } = await loadFixture(deployFixture);
      expect(await contract.getPendingDoctors()).to.deep.equal([]);
    });
  });

  // ── 2. registerDoctor ──────────────────────────────────────────────────────

  describe("registerDoctor", function () {
    it("stores correct doctor data on-chain", async function () {
      const { contract, doctor1 } = await loadFixture(deployFixture);
      await contract.connect(doctor1).registerDoctor(ID_HASH, "Dr. Alice");

      const info = await contract.doctors(doctor1.address);
      expect(info.isRegistered).to.be.true;
      expect(info.isApproved).to.be.false;
      expect(info.name).to.equal("Dr. Alice");
      expect(info.idHash).to.equal(ID_HASH);
      expect(info.wallet).to.equal(doctor1.address);
    });

    it("sets registeredAt to the block timestamp", async function () {
      const { contract, doctor1 } = await loadFixture(deployFixture);
      const tx      = await contract.connect(doctor1).registerDoctor(ID_HASH, "Dr. Alice");
      const receipt = await tx.wait();
      const block   = await ethers.provider.getBlock(receipt.blockNumber);

      expect((await contract.doctors(doctor1.address)).registeredAt).to.equal(block.timestamp);
    });

    it("emits DoctorRegistered with correct args", async function () {
      const { contract, doctor1 } = await loadFixture(deployFixture);
      await expect(contract.connect(doctor1).registerDoctor(ID_HASH, "Dr. Alice"))
        .to.emit(contract, "DoctorRegistered")
        .withArgs(doctor1.address, "Dr. Alice", ID_HASH);
    });

    it("adds doctor to getPendingDoctors", async function () {
      const { contract, doctor1 } = await loadFixture(deployFixture);
      await contract.connect(doctor1).registerDoctor(ID_HASH, "Dr. Alice");
      expect(await contract.getPendingDoctors()).to.include(doctor1.address);
    });

    it("isDoctorRegistered returns true after registration", async function () {
      const { contract, doctor1 } = await loadFixture(deployFixture);
      await contract.connect(doctor1).registerDoctor(ID_HASH, "Dr. Alice");
      expect(await contract.isDoctorRegistered(doctor1.address)).to.be.true;
    });

    it("isDoctorRegistered returns false for unregistered address", async function () {
      const { contract, stranger } = await loadFixture(deployFixture);
      expect(await contract.isDoctorRegistered(stranger.address)).to.be.false;
    });

    it("reverts when same wallet registers twice", async function () {
      const { contract, doctor1 } = await loadFixture(registeredFixture);
      await expect(
        contract.connect(doctor1).registerDoctor(ID_HASH, "Dr. Alice Again")
      ).to.be.revertedWith("Already registered");
    });

    it("reverts when idHash is zero", async function () {
      const { contract, doctor1 } = await loadFixture(deployFixture);
      await expect(
        contract.connect(doctor1).registerDoctor(ZERO, "Dr. Alice")
      ).to.be.revertedWith("Invalid ID hash");
    });

    it("reverts when name is empty", async function () {
      const { contract, doctor1 } = await loadFixture(deployFixture);
      await expect(
        contract.connect(doctor1).registerDoctor(ID_HASH, "")
      ).to.be.revertedWith("Name required");
    });
  });

  // ── 3. approveDoctor ───────────────────────────────────────────────────────

  describe("approveDoctor", function () {
    it("sets isApproved to true", async function () {
      const { contract, admin, doctor1 } = await loadFixture(registeredFixture);
      await contract.connect(admin).approveDoctor(doctor1.address);
      expect((await contract.doctors(doctor1.address)).isApproved).to.be.true;
    });

    it("mints the soulbound NFT to the doctor", async function () {
      const { contract, admin, doctor1 } = await loadFixture(registeredFixture);
      await contract.connect(admin).approveDoctor(doctor1.address);
      expect(await contract.balanceOf(doctor1.address)).to.equal(1);
    });

    it("assigns tokenId 0 to the first approved doctor", async function () {
      const { contract, admin, doctor1 } = await loadFixture(registeredFixture);
      await contract.connect(admin).approveDoctor(doctor1.address);
      expect((await contract.doctors(doctor1.address)).tokenId).to.equal(0);
    });

    it("assigns sequential tokenIds to multiple doctors", async function () {
      const { contract, admin, doctor1, doctor2 } = await loadFixture(deployFixture);
      await contract.connect(doctor1).registerDoctor(ID_HASH,  "Dr. Alice");
      await contract.connect(doctor2).registerDoctor(ID_HASH2, "Dr. Bob");
      await contract.connect(admin).approveDoctor(doctor1.address);
      await contract.connect(admin).approveDoctor(doctor2.address);
      expect((await contract.doctors(doctor1.address)).tokenId).to.equal(0);
      expect((await contract.doctors(doctor2.address)).tokenId).to.equal(1);
    });

    it("removes doctor from getPendingDoctors after approval", async function () {
      const { contract, admin, doctor1 } = await loadFixture(registeredFixture);
      await contract.connect(admin).approveDoctor(doctor1.address);
      expect(await contract.getPendingDoctors()).to.not.include(doctor1.address);
    });

    it("emits DoctorApproved event", async function () {
      const { contract, admin, doctor1 } = await loadFixture(registeredFixture);
      await expect(contract.connect(admin).approveDoctor(doctor1.address))
        .to.emit(contract, "DoctorApproved")
        .withArgs(doctor1.address, 0);
    });

    it("reverts when called by non-admin", async function () {
      const { contract, doctor1, stranger } = await loadFixture(registeredFixture);
      await expect(
        contract.connect(stranger).approveDoctor(doctor1.address)
      ).to.be.revertedWith("Not admin");
    });

    it("reverts when doctor is not registered", async function () {
      const { contract, admin, stranger } = await loadFixture(deployFixture);
      await expect(
        contract.connect(admin).approveDoctor(stranger.address)
      ).to.be.revertedWith("Doctor not registered");
    });

    it("reverts when doctor is already approved", async function () {
      const { contract, admin, doctor1 } = await loadFixture(approvedFixture);
      await expect(
        contract.connect(admin).approveDoctor(doctor1.address)
      ).to.be.revertedWith("Already approved");
    });
  });

  // ── 4. issueRecord ─────────────────────────────────────────────────────────

  describe("issueRecord", function () {
    it("stores record with correct fields", async function () {
      const { contract, doctor1 } = await loadFixture(approvedFixture);
      await contract.connect(doctor1).issueRecord(DOC_HASH, "John Doe", "Lab Results (MRI)");

      const r = await contract.verifyRecord(DOC_HASH);
      expect(r.exists).to.be.true;
      expect(r.patientName).to.equal("John Doe");
      expect(r.documentType).to.equal("Lab Results (MRI)");
      expect(r.issuedBy).to.equal(doctor1.address);
      expect(r.status).to.equal(0); // Live
    });

    it("sets timestamp to the block timestamp", async function () {
      const { contract, doctor1 } = await loadFixture(approvedFixture);
      const tx      = await contract.connect(doctor1).issueRecord(DOC_HASH, "John Doe", "Lab Results");
      const receipt = await tx.wait();
      const block   = await ethers.provider.getBlock(receipt.blockNumber);
      expect((await contract.verifyRecord(DOC_HASH)).timestamp).to.equal(block.timestamp);
    });

    it("adds hash to getDoctorRecords", async function () {
      const { contract, doctor1 } = await loadFixture(approvedFixture);
      await contract.connect(doctor1).issueRecord(DOC_HASH, "John Doe", "Lab Results");
      expect(await contract.getDoctorRecords(doctor1.address)).to.include(DOC_HASH);
    });

    it("increments totalRecords for each issue", async function () {
      const { contract, doctor1 } = await loadFixture(approvedFixture);
      await contract.connect(doctor1).issueRecord(DOC_HASH,  "John Doe", "Lab Results");
      await contract.connect(doctor1).issueRecord(DOC_HASH2, "Jane Doe", "Prescription Order");
      expect(await contract.totalRecords()).to.equal(2);
    });

    it("emits RecordIssued event", async function () {
      const { contract, doctor1 } = await loadFixture(approvedFixture);
      await expect(contract.connect(doctor1).issueRecord(DOC_HASH, "John Doe", "Lab Results"))
        .to.emit(contract, "RecordIssued")
        .withArgs(DOC_HASH, doctor1.address, "John Doe");
    });

    it("reverts when caller is unregistered", async function () {
      const { contract, stranger } = await loadFixture(deployFixture);
      await expect(
        contract.connect(stranger).issueRecord(DOC_HASH, "John Doe", "Lab Results")
      ).to.be.revertedWith("Not a registered doctor");
    });

    it("reverts when doctor is registered but not yet approved", async function () {
      const { contract, doctor1 } = await loadFixture(registeredFixture);
      await expect(
        contract.connect(doctor1).issueRecord(DOC_HASH, "John Doe", "Lab Results")
      ).to.be.revertedWith("Not approved by admin");
    });

    it("reverts when documentHash is zero", async function () {
      const { contract, doctor1 } = await loadFixture(approvedFixture);
      await expect(
        contract.connect(doctor1).issueRecord(ZERO, "John Doe", "Lab Results")
      ).to.be.revertedWith("Invalid document hash");
    });

    it("reverts on duplicate document hash", async function () {
      const { contract, doctor1 } = await loadFixture(approvedFixture);
      await contract.connect(doctor1).issueRecord(DOC_HASH, "John Doe", "Lab Results");
      await expect(
        contract.connect(doctor1).issueRecord(DOC_HASH, "Jane Doe", "Prescription")
      ).to.be.revertedWith("Record already exists");
    });
  });

  // ── 5. verifyRecord ────────────────────────────────────────────────────────

  describe("verifyRecord", function () {
    it("returns exists=false for an unknown hash", async function () {
      const { contract } = await loadFixture(deployFixture);
      expect((await contract.verifyRecord(DOC_HASH)).exists).to.be.false;
    });

    it("returns full correct details for a known hash", async function () {
      const { contract, doctor1 } = await loadFixture(recordIssuedFixture);
      const r = await contract.verifyRecord(DOC_HASH);
      expect(r.exists).to.be.true;
      expect(r.patientName).to.equal("John Doe");
      expect(r.documentType).to.equal("Lab Results (MRI)");
      expect(r.issuedBy).to.equal(doctor1.address);
    });

    it("status is Live (0) for a freshly issued record", async function () {
      const { contract } = await loadFixture(recordIssuedFixture);
      expect((await contract.verifyRecord(DOC_HASH)).status).to.equal(0);
    });
  });

  // ── 6. revokeRecord ────────────────────────────────────────────────────────

  describe("revokeRecord", function () {
    it("issuing doctor can revoke their own record", async function () {
      const { contract, doctor1 } = await loadFixture(recordIssuedFixture);
      await contract.connect(doctor1).revokeRecord(DOC_HASH);
      expect((await contract.verifyRecord(DOC_HASH)).status).to.equal(2); // Revoked
    });

    it("admin can revoke any record", async function () {
      const { contract, admin } = await loadFixture(recordIssuedFixture);
      await contract.connect(admin).revokeRecord(DOC_HASH);
      expect((await contract.verifyRecord(DOC_HASH)).status).to.equal(2);
    });

    it("emits RecordRevoked event", async function () {
      const { contract, doctor1 } = await loadFixture(recordIssuedFixture);
      await expect(contract.connect(doctor1).revokeRecord(DOC_HASH))
        .to.emit(contract, "RecordRevoked")
        .withArgs(DOC_HASH);
    });

    it("reverts when caller is neither issuer nor admin", async function () {
      const { contract, stranger } = await loadFixture(recordIssuedFixture);
      await expect(
        contract.connect(stranger).revokeRecord(DOC_HASH)
      ).to.be.revertedWith("Not authorized");
    });

    it("reverts when record does not exist", async function () {
      const { contract, admin } = await loadFixture(deployFixture);
      await expect(
        contract.connect(admin).revokeRecord(DOC_HASH)
      ).to.be.revertedWith("Record does not exist");
    });
  });

  // ── 7. expireRecord ────────────────────────────────────────────────────────

  describe("expireRecord", function () {
    it("admin can mark a record as expired", async function () {
      const { contract, admin } = await loadFixture(recordIssuedFixture);
      await contract.connect(admin).expireRecord(DOC_HASH);
      expect((await contract.verifyRecord(DOC_HASH)).status).to.equal(1); // Expired
    });

    it("emits RecordExpired event", async function () {
      const { contract, admin } = await loadFixture(recordIssuedFixture);
      await expect(contract.connect(admin).expireRecord(DOC_HASH))
        .to.emit(contract, "RecordExpired")
        .withArgs(DOC_HASH);
    });

    it("reverts when caller is not admin", async function () {
      const { contract, doctor1 } = await loadFixture(recordIssuedFixture);
      await expect(
        contract.connect(doctor1).expireRecord(DOC_HASH)
      ).to.be.revertedWith("Not admin");
    });

    it("reverts when record does not exist", async function () {
      const { contract, admin } = await loadFixture(deployFixture);
      await expect(
        contract.connect(admin).expireRecord(DOC_HASH)
      ).to.be.revertedWith("Record does not exist");
    });
  });

  // ── 8. getPendingDoctors ───────────────────────────────────────────────────

  describe("getPendingDoctors", function () {
    it("returns empty array when no doctors are registered", async function () {
      const { contract } = await loadFixture(deployFixture);
      expect(await contract.getPendingDoctors()).to.deep.equal([]);
    });

    it("includes all registered-but-unapproved doctors", async function () {
      const { contract, doctor1, doctor2 } = await loadFixture(deployFixture);
      await contract.connect(doctor1).registerDoctor(ID_HASH,  "Dr. Alice");
      await contract.connect(doctor2).registerDoctor(ID_HASH2, "Dr. Bob");
      const pending = await contract.getPendingDoctors();
      expect(pending).to.include(doctor1.address);
      expect(pending).to.include(doctor2.address);
      expect(pending.length).to.equal(2);
    });

    it("excludes approved doctors", async function () {
      const { contract, admin, doctor1, doctor2 } = await loadFixture(deployFixture);
      await contract.connect(doctor1).registerDoctor(ID_HASH,  "Dr. Alice");
      await contract.connect(doctor2).registerDoctor(ID_HASH2, "Dr. Bob");
      await contract.connect(admin).approveDoctor(doctor1.address);
      const pending = await contract.getPendingDoctors();
      expect(pending).to.not.include(doctor1.address);
      expect(pending).to.include(doctor2.address);
      expect(pending.length).to.equal(1);
    });

    it("returns empty array when all registered doctors are approved", async function () {
      const { contract, admin, doctor1 } = await loadFixture(registeredFixture);
      await contract.connect(admin).approveDoctor(doctor1.address);
      expect(await contract.getPendingDoctors()).to.deep.equal([]);
    });
  });

  // ── 9. getDoctorRecords ────────────────────────────────────────────────────

  describe("getDoctorRecords", function () {
    it("returns empty array for a doctor with no records", async function () {
      const { contract, doctor1 } = await loadFixture(approvedFixture);
      expect(await contract.getDoctorRecords(doctor1.address)).to.deep.equal([]);
    });

    it("returns all hashes issued by the doctor in order", async function () {
      const { contract, doctor1 } = await loadFixture(approvedFixture);
      await contract.connect(doctor1).issueRecord(DOC_HASH,  "John Doe", "Lab Results");
      await contract.connect(doctor1).issueRecord(DOC_HASH2, "Jane Doe", "Prescription Order");
      const hashes = await contract.getDoctorRecords(doctor1.address);
      expect(hashes).to.include(DOC_HASH);
      expect(hashes).to.include(DOC_HASH2);
      expect(hashes.length).to.equal(2);
    });

    it("does not mix records between different doctors", async function () {
      const { contract, admin, doctor1, doctor2 } = await loadFixture(approvedFixture);
      await contract.connect(doctor2).registerDoctor(ID_HASH2, "Dr. Bob");
      await contract.connect(admin).approveDoctor(doctor2.address);
      await contract.connect(doctor1).issueRecord(DOC_HASH,  "John Doe", "Lab Results");
      await contract.connect(doctor2).issueRecord(DOC_HASH2, "Jane Doe", "Prescription");
      expect(await contract.getDoctorRecords(doctor1.address)).to.not.include(DOC_HASH2);
      expect(await contract.getDoctorRecords(doctor2.address)).to.not.include(DOC_HASH);
    });
  });

  // ── 10. Soulbound NFT ──────────────────────────────────────────────────────

  describe("Soulbound NFT", function () {
    it("doctor holds exactly 1 NFT after approval", async function () {
      const { contract, doctor1 } = await loadFixture(approvedFixture);
      expect(await contract.balanceOf(doctor1.address)).to.equal(1);
    });

    it("doctor holds 0 NFTs before approval", async function () {
      const { contract, doctor1 } = await loadFixture(registeredFixture);
      expect(await contract.balanceOf(doctor1.address)).to.equal(0);
    });

    it("unregistered address holds 0 NFTs", async function () {
      const { contract, stranger } = await loadFixture(deployFixture);
      expect(await contract.balanceOf(stranger.address)).to.equal(0);
    });

    it("blocks safeTransferFrom between two real wallets", async function () {
      const { contract, doctor1, stranger } = await loadFixture(approvedFixture);
      const tokenId = (await contract.doctors(doctor1.address)).tokenId;
      await expect(
        contract.connect(doctor1)["safeTransferFrom(address,address,uint256)"](
          doctor1.address, stranger.address, tokenId
        )
      ).to.be.revertedWith("Soulbound: non-transferable");
    });

    it("blocks transferFrom between two real wallets", async function () {
      const { contract, doctor1, stranger } = await loadFixture(approvedFixture);
      const tokenId = (await contract.doctors(doctor1.address)).tokenId;
      await expect(
        contract.connect(doctor1).transferFrom(doctor1.address, stranger.address, tokenId)
      ).to.be.revertedWith("Soulbound: non-transferable");
    });

    it("NFT stays with doctor after a failed transfer attempt", async function () {
      const { contract, doctor1, stranger } = await loadFixture(approvedFixture);
      const tokenId = (await contract.doctors(doctor1.address)).tokenId;
      await expect(
        contract.connect(doctor1).transferFrom(doctor1.address, stranger.address, tokenId)
      ).to.be.reverted;
      expect(await contract.balanceOf(doctor1.address)).to.equal(1);
      expect(await contract.balanceOf(stranger.address)).to.equal(0);
    });
  });

});
