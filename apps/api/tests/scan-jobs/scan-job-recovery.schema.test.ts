import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
    scanRecoveryResultSchema,
} from "../../src/modules/scan-jobs/scan-job-recovery.schema.js";

// ==========================================
// TEST FIXTURES
// ==========================================

const SCAN_JOB_ID =
    "123e4567-e89b-42d3-a456-426614174000";

const completedResult = {
    success: true,
    scanJobId: SCAN_JOB_ID,
    status: "COMPLETED",
    scannersExecuted: 5,
    succeeded: 5,
    failed: 0,
};

const partialResult = {
    success: false,
    scanJobId: SCAN_JOB_ID,
    status: "PARTIAL",
    scannersExecuted: 5,
    succeeded: 3,
    failed: 2,
};

const failedResult = {
    success: false,
    scanJobId: SCAN_JOB_ID,
    status: "FAILED",
    scannersExecuted: 5,
    succeeded: 0,
    failed: 5,
};

// ==========================================
// VALIDATION HELPERS
// ==========================================

function assertValid(input: unknown): void {
    const result =
        scanRecoveryResultSchema.safeParse(input);

    assert.equal(
        result.success,
        true,
        result.success
            ? undefined
            : JSON.stringify(result.error.issues)
    );
}

function assertInvalid(input: unknown): void {
    const result =
        scanRecoveryResultSchema.safeParse(input);

    assert.equal(
        result.success,
        false,
        "Expected recovery result validation to fail"
    );
}

// ==========================================
// RECOVERY RESULT VALIDATION
// ==========================================

describe("Scan recovery result validation", () => {
    // ======================================
    // VALID RESULTS
    // ======================================

    describe("Valid worker results", () => {
        it("accepts a completed scan", () => {
            assertValid(completedResult);
        });

        it("accepts a partial scan", () => {
            assertValid(partialResult);
        });

        it("accepts a failed scan", () => {
            assertValid(failedResult);
        });
    });

    // ======================================
    // INVALID RETURN VALUES
    // ======================================

    describe("Invalid worker results", () => {
        it("rejects an undefined return value", () => {
            assertInvalid(undefined);
        });

        it("rejects a null return value", () => {
            assertInvalid(null);
        });

        it("rejects a skipped worker result", () => {
            assertInvalid({
                success: false,
                skipped: true,
                scanJobId: SCAN_JOB_ID,
            });
        });

        it("rejects a malformed scan job UUID", () => {
            assertInvalid({
                ...completedResult,
                scanJobId: "invalid-uuid",
            });
        });
    });

    // ======================================
    // EXECUTION COUNT VALIDATION
    // ======================================

    describe("Scanner execution counts", () => {
        it("rejects zero scanner executions", () => {
            assertInvalid({
                ...completedResult,
                scannersExecuted: 0,
                succeeded: 0,
                failed: 0,
            });
        });

        it("rejects negative execution counts", () => {
            assertInvalid({
                ...completedResult,
                scannersExecuted: -5,
                succeeded: -5,
            });
        });

        it("rejects fractional execution counts", () => {
            assertInvalid({
                ...completedResult,
                scannersExecuted: 5.5,
                succeeded: 5.5,
            });
        });

        it("rejects inconsistent execution totals", () => {
            assertInvalid({
                ...partialResult,
                succeeded: 2,
                failed: 1,
            });
        });
    });

    // ======================================
    // STATUS CONSISTENCY
    // ======================================

    describe("Scan status consistency", () => {
        it("rejects an incorrect COMPLETED status", () => {
            assertInvalid({
                ...partialResult,
                status: "COMPLETED",
            });
        });

        it("rejects an incorrect PARTIAL status", () => {
            assertInvalid({
                ...completedResult,
                status: "PARTIAL",
            });
        });

        it("rejects an incorrect FAILED status", () => {
            assertInvalid({
                ...partialResult,
                status: "FAILED",
            });
        });

        it("rejects an incorrect success indicator", () => {
            assertInvalid({
                ...partialResult,
                success: true,
            });
        });

        it("rejects a nonterminal scan status", () => {
            assertInvalid({
                ...completedResult,
                status: "RUNNING",
            });
        });
    });

    // ======================================
    // PROPERTY VALIDATION
    // ======================================

    describe("Required properties", () => {
        it("rejects missing required properties", () => {
            assertInvalid({
                success: true,
                scanJobId: SCAN_JOB_ID,
                status: "COMPLETED",
            });
        });

        it("rejects incorrect property types", () => {
            assertInvalid({
                ...completedResult,
                scannersExecuted: "5",
            });
        });
    });
});