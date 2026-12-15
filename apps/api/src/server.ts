
import "dotenv/config";

import { getSafeErrorDiagnostic } from "@repo/shared";

import app from "./app.js";

import {
    startScanRecoveryJob,
} from "./jobs/scan-recovery.job.js";

// ==========================================
// SERVER CONFIGURATION
// ==========================================

const HOST = "127.0.0.1";

const PORT = Number(process.env.PORT ?? 5000);

// ==========================================
// START SERVER
// ==========================================

const server = app.listen(PORT, HOST);

// ==========================================
// SERVER ERROR HANDLING
// ==========================================

server.on("error", (error: Error) => {
    console.error(
        "[API SERVER ERROR]",
        getSafeErrorDiagnostic(error)
    );

    process.exit(1);
});

// ==========================================
// SERVER READY
// ==========================================

server.once("listening", () => {
    console.log(
        `Security Scanner API running at http://${HOST}:${PORT}`
    );

    if (
        process.env.RUN_SCAN_RECOVERY_SCHEDULER === "true"
    ) {
        startScanRecoveryJob();
    }
});

// ==========================================
// GRACEFUL SHUTDOWN
// ==========================================

function shutdown() {
    server.close(() => {
        process.exit(0);
    });
}

process.on("SIGINT", shutdown);

process.on("SIGTERM", shutdown);
