
import { z } from "zod";

export const targetTypeSchema = z.enum([
    "GIT_REPOSITORY",
    "LOCAL_DIRECTORY",
    "WEB_APPLICATION",
]);

export const createScanTargetSchema = z.object({
    projectId: z.uuid(),

    name: z
        .string()
        .trim()
        .min(2, "Target name must contain at least 2 characters")
        .max(150),

    type: targetTypeSchema,

    location: z
        .string()
        .trim()
        .min(1, "Target location is required")
        .max(2048),

    isActive: z.boolean().optional(),
});

export const updateScanTargetSchema =
    createScanTargetSchema
        .omit({ projectId: true })
        .partial()
        .refine(
            (data) => Object.keys(data).length > 0,
            "At least one field must be provided"
        );

export const scanTargetIdSchema = z.uuid();

export type CreateScanTargetInput = z.infer<
    typeof createScanTargetSchema
>;

export type UpdateScanTargetInput = z.infer<
    typeof updateScanTargetSchema
>;

export type TargetType = z.infer<
    typeof targetTypeSchema
>;
