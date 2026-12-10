
import { scanQueue } from "./scan.queue.js";

export async function enqueueScanJob(
    scanJobId: string,
    targetId: string
) {
    return scanQueue.add(
        "execute-scan",
        {
            scanJobId,
            targetId,
        },
        {
            jobId: scanJobId,
        }
    );
}
