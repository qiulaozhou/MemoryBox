-- ============================================================
-- 管理端权限改造 SQL v1.0
-- 目标：
-- 1) users 增加 role 字段（USER / ADMIN）
-- 2) 历史数据回填 role=USER
-- ============================================================

USE memory_box;

-- 1. 新增 role 字段（兼容 MySQL 5.7 / 8.0）
-- 部分版本不支持 ADD COLUMN IF NOT EXISTS，因此这里用动态 SQL 判断后再执行
SET @db_name := DATABASE();
SET @role_column_exists := (
    SELECT COUNT(*)
    FROM information_schema.COLUMNS
    WHERE TABLE_SCHEMA = @db_name
      AND TABLE_NAME = 'users'
      AND COLUMN_NAME = 'role'
);

SET @ddl_sql := IF(
    @role_column_exists = 0,
    'ALTER TABLE `users` ADD COLUMN `role` VARCHAR(20) NOT NULL DEFAULT ''USER'' COMMENT ''用户角色 USER/ADMIN'' AFTER `status`',
    'SELECT ''users.role 已存在，跳过新增字段'' AS info'
);
PREPARE stmt FROM @ddl_sql;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

-- 2. 历史用户回填
UPDATE `users`
SET `role` = 'USER'
WHERE `role` IS NULL OR `role` = '';

-- 3. 可选：将某个账号提升为管理员（按需执行）
-- UPDATE `users` SET `role`='ADMIN' WHERE `email`='admin@example.com';
-- UPDATE `users` SET `role`='ADMIN' WHERE `phone`='13800000000';

-- 4. 可选：查看当前管理员列表
-- SELECT id, nickname, email, phone, role, status FROM users WHERE role='ADMIN';
