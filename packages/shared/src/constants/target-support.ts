import {
    targetTypeSchema,
    type TargetType,
} from "../schemas/scan-target.schema.js";

// ==========================================
// PLATFORM TARGET SUPPORT
// ==========================================

export const TARGET_SUPPORT = {
    LOCAL_DIRECTORY: true,
    WEB_APPLICATION: true,
    GIT_REPOSITORY: false,
} as const satisfies Readonly<Record<TargetType, boolean>>;

// ==========================================
// SUPPORTED TARGET TYPES
// ==========================================

export type SupportedTargetType = {
    [T in TargetType]:
    (typeof TARGET_SUPPORT)[T] extends true
    ? T
    : never;
}[TargetType];

// ==========================================
// TARGET SUPPORT CHECK
// ==========================================

export function isSupportedTargetType(
    type: TargetType
): type is SupportedTargetType {
    return TARGET_SUPPORT[type];
}

// ==========================================
// SUPPORTED TARGET LIST
// ==========================================

export const SUPPORTED_TARGET_TYPES: readonly SupportedTargetType[] =
    Object.freeze(
        targetTypeSchema.options.filter(
            isSupportedTargetType
        )
    );