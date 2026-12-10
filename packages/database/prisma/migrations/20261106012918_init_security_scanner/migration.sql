-- CreateTable
CREATE TABLE `Project` (
    `id` VARCHAR(191) NOT NULL,
    `name` VARCHAR(150) NOT NULL,
    `description` TEXT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `ScanTarget` (
    `id` VARCHAR(191) NOT NULL,
    `projectId` VARCHAR(191) NOT NULL,
    `name` VARCHAR(150) NOT NULL,
    `type` ENUM('GIT_REPOSITORY', 'LOCAL_DIRECTORY', 'WEB_APPLICATION') NOT NULL,
    `location` TEXT NOT NULL,
    `isActive` BOOLEAN NOT NULL DEFAULT true,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    INDEX `ScanTarget_projectId_idx`(`projectId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `ScanJob` (
    `id` VARCHAR(191) NOT NULL,
    `targetId` VARCHAR(191) NOT NULL,
    `status` ENUM('PENDING', 'QUEUED', 'RUNNING', 'COMPLETED', 'PARTIAL', 'FAILED', 'CANCELLED') NOT NULL DEFAULT 'PENDING',
    `requestedAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `startedAt` DATETIME(3) NULL,
    `finishedAt` DATETIME(3) NULL,
    `errorMessage` TEXT NULL,

    INDEX `ScanJob_targetId_requestedAt_idx`(`targetId`, `requestedAt`),
    INDEX `ScanJob_status_idx`(`status`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `ScannerExecution` (
    `id` VARCHAR(191) NOT NULL,
    `scanJobId` VARCHAR(191) NOT NULL,
    `scanner` ENUM('CLAMAV', 'SEMGREP', 'TRIVY', 'OSV_SCANNER', 'GITLEAKS', 'OWASP_ZAP') NOT NULL,
    `status` ENUM('PENDING', 'QUEUED', 'RUNNING', 'COMPLETED', 'PARTIAL', 'FAILED', 'CANCELLED') NOT NULL DEFAULT 'PENDING',
    `startedAt` DATETIME(3) NULL,
    `finishedAt` DATETIME(3) NULL,
    `exitCode` INTEGER NULL,
    `errorMessage` TEXT NULL,

    INDEX `ScannerExecution_scanJobId_idx`(`scanJobId`),
    INDEX `ScannerExecution_scanner_status_idx`(`scanner`, `status`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `Finding` (
    `id` VARCHAR(191) NOT NULL,
    `scannerExecutionId` VARCHAR(191) NOT NULL,
    `severity` ENUM('CRITICAL', 'HIGH', 'MEDIUM', 'LOW', 'INFO', 'UNKNOWN') NOT NULL DEFAULT 'UNKNOWN',
    `title` VARCHAR(255) NOT NULL,
    `description` TEXT NULL,
    `ruleId` VARCHAR(255) NULL,
    `filePath` TEXT NULL,
    `lineNumber` INTEGER NULL,
    `remediation` TEXT NULL,
    `metadata` JSON NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `Finding_scannerExecutionId_idx`(`scannerExecutionId`),
    INDEX `Finding_severity_idx`(`severity`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `ScanTarget` ADD CONSTRAINT `ScanTarget_projectId_fkey` FOREIGN KEY (`projectId`) REFERENCES `Project`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `ScanJob` ADD CONSTRAINT `ScanJob_targetId_fkey` FOREIGN KEY (`targetId`) REFERENCES `ScanTarget`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `ScannerExecution` ADD CONSTRAINT `ScannerExecution_scanJobId_fkey` FOREIGN KEY (`scanJobId`) REFERENCES `ScanJob`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Finding` ADD CONSTRAINT `Finding_scannerExecutionId_fkey` FOREIGN KEY (`scannerExecutionId`) REFERENCES `ScannerExecution`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;
