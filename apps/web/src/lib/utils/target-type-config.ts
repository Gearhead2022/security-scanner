import {
    TARGET_SUPPORT,
    type TargetType,
} from "@repo/shared";

// ==========================================
// TYPES
// ==========================================

interface TargetTypeConfig {
    label: string;
    locationLabel: string;
    placeholder: string;
    description: string;
    scanningSupported: boolean;
}

// ==========================================
// TARGET PRESENTATION CONFIGURATION
// ==========================================

export const targetTypeConfig: Record<
    TargetType,
    TargetTypeConfig
> = {
    LOCAL_DIRECTORY: {
        label: "Local Directory",

        locationLabel: "Directory Path",

        placeholder:
            "/home/john/projects/my-application",

        description:
            "Enter the absolute directory path accessible by the scanner worker.",

        scanningSupported:
            TARGET_SUPPORT.LOCAL_DIRECTORY,
    },

    GIT_REPOSITORY: {
        label: "Git Repository",

        locationLabel: "Repository URL",

        placeholder:
            "https://github.com/username/repository.git",

        description:
            "Enter the Git repository URL.",

        scanningSupported:
            TARGET_SUPPORT.GIT_REPOSITORY,
    },

    WEB_APPLICATION: {
        label: "Web Application",

        locationLabel: "Application URL",

        placeholder:
            "http://127.0.0.1:8088/",

        description:
            "Enter an authorized web application URL. The scanner must be configured to allow its origin.",

        scanningSupported:
            TARGET_SUPPORT.WEB_APPLICATION,
    },
};
