-- ============================================================
-- 管理端日志 + 系统设置持久化 + 短信验证码 SQL v1.1
-- 目标：
-- 1) 新增 admin_logs（管理端审计日志）
-- 2) 新增 admin_system_settings（系统设置持久化）
-- 3) 新增 sms_verification_codes（短信验证码）
-- ============================================================

USE memory_box;

-- 1. 管理端审计日志
CREATE TABLE IF NOT EXISTS `admin_logs` (
  `id` BIGINT NOT NULL AUTO_INCREMENT COMMENT '主键ID',
  `operator_id` BIGINT DEFAULT NULL COMMENT '操作人用户ID',
  `operator` VARCHAR(100) DEFAULT NULL COMMENT '操作人标识（昵称/账号）',
  `action` VARCHAR(50) NOT NULL COMMENT '操作类型，如 BAN_USER / DELETE_DIARY',
  `target` VARCHAR(255) DEFAULT NULL COMMENT '操作目标描述',
  `ip` VARCHAR(64) DEFAULT NULL COMMENT '操作来源IP',
  `created_at` DATETIME DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
  PRIMARY KEY (`id`),
  KEY `idx_admin_logs_action` (`action`),
  KEY `idx_admin_logs_created_at` (`created_at`),
  KEY `idx_admin_logs_operator_id` (`operator_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='管理端审计日志';

-- 2. 系统设置持久化
CREATE TABLE IF NOT EXISTS `admin_system_settings` (
  `id` BIGINT NOT NULL AUTO_INCREMENT COMMENT '主键ID，当前固定使用1',
  `ai_base_url` VARCHAR(255) DEFAULT NULL COMMENT 'AI接口地址',
  `ai_model` VARCHAR(100) DEFAULT NULL COMMENT 'AI模型名',
  `upload_path` VARCHAR(255) DEFAULT NULL COMMENT '上传路径',
  `upload_max_file_size_mb` INT DEFAULT 10 COMMENT '单文件最大MB',
  `allow_register` TINYINT(1) DEFAULT 1 COMMENT '是否允许新用户注册',
  `created_at` DATETIME DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
  `updated_at` DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '更新时间',
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='系统设置持久化';

INSERT INTO `admin_system_settings` (`id`, `allow_register`)
SELECT 1, 1
WHERE NOT EXISTS (SELECT 1 FROM `admin_system_settings` WHERE `id` = 1);

-- 3. 短信验证码
CREATE TABLE IF NOT EXISTS `sms_verification_codes` (
  `id` BIGINT NOT NULL AUTO_INCREMENT COMMENT '主键ID',
  `phone` VARCHAR(20) NOT NULL COMMENT '手机号',
  `scene` VARCHAR(30) NOT NULL COMMENT '验证码场景：REGISTER / RESET_PASSWORD',
  `code` VARCHAR(10) NOT NULL COMMENT '验证码',
  `used` TINYINT(1) NOT NULL DEFAULT 0 COMMENT '是否已使用',
  `expire_at` DATETIME NOT NULL COMMENT '过期时间',
  `created_at` DATETIME DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
  PRIMARY KEY (`id`),
  KEY `idx_sms_phone_scene_created` (`phone`, `scene`, `created_at`),
  KEY `idx_sms_expire_at` (`expire_at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='短信验证码';

-- 可选：清理过期验证码
-- DELETE FROM sms_verification_codes WHERE expire_at < NOW() OR used = 1;
