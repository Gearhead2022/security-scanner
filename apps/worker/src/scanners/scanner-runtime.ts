import {
   ScannerRegistry,
   ScannerOrchestrator,
} from "@repo/scan-core";

import { GitleaksAdapter } from "@scanner/gitleaks";
import { TrivyAdapter } from "@scanner/trivy";
import { SemgrepAdapter } from "@scanner/semgrep";
import { OsvScannerAdapter } from "@scanner/osv-scanner";
import { ClamavAdapter } from "@scanner/clamav";
import { OwaspZapAdapter } from "@scanner/owasp-zap";

export const scannerRegistry = new ScannerRegistry();

/* ==========================================
   SCANNER REGISTRY
========================================== */

scannerRegistry.register(new GitleaksAdapter());
scannerRegistry.register(new TrivyAdapter());
scannerRegistry.register(new SemgrepAdapter());
scannerRegistry.register(new OsvScannerAdapter());
scannerRegistry.register(new ClamavAdapter());
scannerRegistry.register(new OwaspZapAdapter());

/* ==========================================
   SCANNER ORCHESTRATOR
========================================== */

export const scannerOrchestrator =
   new ScannerOrchestrator(scannerRegistry);