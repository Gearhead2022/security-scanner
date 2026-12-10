
import type {
    ScannerContext,
    ScannerName,
    ScannerResult,
    ScanTargetType,
} from "../types/scanner.types.js";

export interface ScannerAdapter {
    readonly name: ScannerName;

    readonly supportedTargets: readonly ScanTargetType[];

    isAvailable(): Promise<boolean>;

    execute(context: ScannerContext): Promise<ScannerResult>;
}
