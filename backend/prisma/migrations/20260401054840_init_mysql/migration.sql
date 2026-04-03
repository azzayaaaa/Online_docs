/*
  Warnings:

  - The primary key for the `document` table will be changed. If it partially fails, the table could be left without primary key constraint.
  - You are about to drop the column `name` on the `user` table. All the data in the column will be lost.

*/
-- DropForeignKey
ALTER TABLE `share` DROP FOREIGN KEY `Share_documentId_fkey`;

-- DropForeignKey
ALTER TABLE `version` DROP FOREIGN KEY `Version_documentId_fkey`;

-- AlterTable
ALTER TABLE `document` DROP PRIMARY KEY,
    MODIFY `id` VARCHAR(191) NOT NULL,
    MODIFY `content` LONGTEXT NULL,
    ADD PRIMARY KEY (`id`);

-- AlterTable
ALTER TABLE `share` MODIFY `documentId` VARCHAR(191) NOT NULL;

-- AlterTable
ALTER TABLE `user` DROP COLUMN `name`,
    ADD COLUMN `avatar` VARCHAR(191) NULL,
    ADD COLUMN `username` VARCHAR(191) NULL;

-- AlterTable
ALTER TABLE `version` MODIFY `documentId` VARCHAR(191) NOT NULL;

-- AddForeignKey
ALTER TABLE `Version` ADD CONSTRAINT `Version_documentId_fkey` FOREIGN KEY (`documentId`) REFERENCES `Document`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Share` ADD CONSTRAINT `Share_documentId_fkey` FOREIGN KEY (`documentId`) REFERENCES `Document`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
