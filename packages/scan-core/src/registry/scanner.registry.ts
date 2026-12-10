
import type {
    ScannerAdapter,
    ScannerName,
    ScanTargetType,
} from "@repo/scanner-contracts";

export class ScannerRegistry {
    private readonly adapters = new Map<
        ScannerName,
        ScannerAdapter
    >();

    register(adapter: ScannerAdapter): void {
        if (this.adapters.has(adapter.name)) {
            throw new Error(
                `Scanner already registered: ${adapter.name}`
            );
        }

        this.adapters.set(adapter.name, adapter);
    }

    get(name: ScannerName): ScannerAdapter | undefined {
        return this.adapters.get(name);
    }

    getAll(): ScannerAdapter[] {
        return Array.from(this.adapters.values());
    }

    getForTarget(type: ScanTargetType): ScannerAdapter[] {
        return this.getAll().filter((adapter) =>
            adapter.supportedTargets.includes(type)
        );
    }

    has(name: ScannerName): boolean {
        return this.adapters.has(name);
    }

    async getAvailable(
        type: ScanTargetType
    ): Promise<ScannerAdapter[]> {
        const compatible = this.getForTarget(type);

        const results = await Promise.all(
            compatible.map(async (adapter) => {
                try {
                    const available = await adapter.isAvailable();

                    return available ? adapter : null;
                } catch {
                    return null;
                }
            })
        );

        return results.filter(
            (adapter): adapter is ScannerAdapter =>
                adapter !== null
        );
    }
}
