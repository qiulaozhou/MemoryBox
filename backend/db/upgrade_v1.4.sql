-- ============================================================
-- 旧库升级 SQL v1.4（适用于 2026-03 版本结构；用 schema.sql 新建的库无需执行）
-- 1) sms_verification_codes 增加 fail_count（验证码错误次数持久化）
-- 2) 清理加密日记遗留在向量索引中的明文分块
-- 兼容 MySQL 5.7 / 8.0，可重复执行
-- ============================================================

USE memory_box;

SET @db := DATABASE();
SET @sql := IF(
    EXISTS (
        SELECT 1 FROM information_schema.COLUMNS
        WHERE TABLE_SCHEMA = @db AND TABLE_NAME = 'sms_verification_codes' AND COLUMN_NAME = 'fail_count'
    ),
    'SELECT ''sms_verification_codes.fail_count already exists'' AS info',
    'ALTER TABLE `sms_verification_codes` ADD COLUMN `fail_count` INT NOT NULL DEFAULT 0 COMMENT ''校验失败次数，达到上限后作废'' AFTER `used`'
);
PREPARE stmt FROM @sql;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

DELETE e FROM `ai_diary_embeddings` e
JOIN `diaries` d ON d.id = e.diary_id
WHERE d.is_encrypted = 1;
