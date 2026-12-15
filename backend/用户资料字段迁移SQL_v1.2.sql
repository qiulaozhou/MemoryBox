-- ===================================
-- 用户资料字段迁移 SQL（v1.2）
-- 目标：支持 gender / birthday 持久化
-- 兼容：MySQL 5.7 / 8.0（不依赖 ADD COLUMN IF NOT EXISTS）
-- ===================================

SET @db := DATABASE();

-- 1) users 增加 gender 字段（secret/male/female）
SET @sql := IF(
    EXISTS (
        SELECT 1
        FROM information_schema.COLUMNS
        WHERE TABLE_SCHEMA = @db
          AND TABLE_NAME = 'users'
          AND COLUMN_NAME = 'gender'
    ),
    'SELECT ''users.gender already exists'' AS info',
    'ALTER TABLE `users` ADD COLUMN `gender` VARCHAR(20) NULL COMMENT ''性别 secret/male/female'' AFTER `bio`'
);
PREPARE stmt FROM @sql;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

-- 2) users 增加 birthday 字段
SET @sql := IF(
    EXISTS (
        SELECT 1
        FROM information_schema.COLUMNS
        WHERE TABLE_SCHEMA = @db
          AND TABLE_NAME = 'users'
          AND COLUMN_NAME = 'birthday'
    ),
    'SELECT ''users.birthday already exists'' AS info',
    'ALTER TABLE `users` ADD COLUMN `birthday` DATE NULL COMMENT ''生日'' AFTER `gender`'
);
PREPARE stmt FROM @sql;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

-- 3) 历史数据兜底（可选）
UPDATE `users`
SET `gender` = 'secret'
WHERE `gender` IS NULL OR `gender` = '';

-- 4) 验证
DESC `users`;
