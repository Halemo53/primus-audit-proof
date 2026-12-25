// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

/**
 * @title AuditProofRegistry
 * @notice Minimal on-chain registry for Primus zkTLS smart contract audit attestations.
 *         Stores only cryptographic proof hashes and public metadata commitments—never
 *         full audit reports, private findings, or API credentials.
 */
contract AuditProofRegistry {
    struct ProofRecord {
        bytes32 proofHash;
        address contractAddress;
        string commitHash;
        string providerId;
        address recipient;
        address recordedBy;
        uint64 attestedAt;
        bool passed;
    }

    mapping(bytes32 => ProofRecord) private _records;
    mapping(address => bytes32[]) private _byContract;

    event AuditProofRecorded(
        bytes32 indexed proofHash,
        address indexed contractAddress,
        string commitHash,
        string providerId,
        address indexed recipient,
        bool passed,
        uint64 attestedAt
    );

    error ProofAlreadyRecorded(bytes32 proofHash);
    error InvalidProofHash();
    error InvalidContractAddress();

    /**
     * @notice Record a verified audit proof commitment on-chain.
     */
    function recordProof(
        bytes32 proofHash,
        address contractAddress,
        string calldata commitHash,
        string calldata providerId,
        address recipient,
        bool passed
    ) external {
        if (proofHash == bytes32(0)) revert InvalidProofHash();
        if (contractAddress == address(0)) revert InvalidContractAddress();
        if (_records[proofHash].attestedAt != 0) revert ProofAlreadyRecorded(proofHash);

        uint64 nowTs = uint64(block.timestamp);
        _records[proofHash] = ProofRecord({
            proofHash: proofHash,
            contractAddress: contractAddress,
            commitHash: commitHash,
            providerId: providerId,
            recipient: recipient,
            recordedBy: msg.sender,
            attestedAt: nowTs,
            passed: passed
        });

        _byContract[contractAddress].push(proofHash);

        emit AuditProofRecorded(
            proofHash,
            contractAddress,
            commitHash,
            providerId,
            recipient,
            passed,
            nowTs
        );
    }

    /**
     * @notice Retrieve a stored audit proof record by its canonical hash.
     */
    function getProof(bytes32 proofHash) external view returns (ProofRecord memory) {
        return _records[proofHash];
    }

    /**
     * @notice List proof hashes recorded for a specific smart contract address.
     */
    function getProofsForContract(address contractAddress) external view returns (bytes32[] memory) {
        return _byContract[contractAddress];
    }
}
