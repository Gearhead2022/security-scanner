
import { z } from "zod";

export const createScanJobSchema = z.object({
    targetId: z.uuid(),
}).strict();

export const scanJobIdSchema = z.uuid();

export type CreateScanJobInput = z.infer<
    typeof createScanJobSchema
>;
