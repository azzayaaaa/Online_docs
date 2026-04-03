-- AlterTable
ALTER TABLE `user` ADD COLUMN `emailNotifications` BOOLEAN NOT NULL DEFAULT true,
    ADD COLUMN `emailVerificationCode` VARCHAR(191) NULL,
    ADD COLUMN `emailVerificationExpires` DATETIME(3) NULL,
    ADD COLUMN `pendingEmail` VARCHAR(191) NULL,
    ADD COLUMN `pushNotifications` BOOLEAN NOT NULL DEFAULT true;
