/*
  Warnings:

  - A unique constraint covering the columns `[scanJobId,scanner]` on the table `ScannerExecution` will be added. If there are existing duplicate values, this will fail.

*/
-- CreateIndex
CREATE UNIQUE INDEX `ScannerExecution_scanJobId_scanner_key` ON `ScannerExecution`(`scanJobId`, `scanner`);
