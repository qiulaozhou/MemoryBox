-- ============================================================
-- 记忆盒子 Memory Box 全量建表脚本（新环境只需执行本文件）
-- 适用：MySQL 8.0+（全文索引依赖 ngram 分词器）
-- 说明：已有旧库（2026-03 版本结构）请执行同目录下的 upgrade_v1.4.sql
-- ============================================================

CREATE DATABASE IF NOT EXISTS `memory_box` DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE `memory_box`;

-- 1. 用户
CREATE TABLE IF NOT EXISTS `users` (
  `id`            BIGINT       NOT NULL AUTO_INCREMENT COMMENT '主键ID',
  `email`         VARCHAR(100) DEFAULT NULL COMMENT '邮箱',
  `phone`         VARCHAR(20)  DEFAULT NULL COMMENT '手机号',
  `password_hash` VARCHAR(100) NOT NULL COMMENT '密码哈希（BCrypt）',
  `nickname`      VARCHAR(50)  DEFAULT NULL COMMENT '昵称',
  `avatar_url`    VARCHAR(500) DEFAULT NULL COMMENT '头像URL',
  `bio`           VARCHAR(500) DEFAULT NULL COMMENT '个人简介',
  `gender`        VARCHAR(20)  DEFAULT 'secret' COMMENT '性别 secret/male/female',
  `birthday`      DATE         DEFAULT NULL COMMENT '生日',
  `privacy_lock`  TINYINT(1)   NOT NULL DEFAULT 0 COMMENT '是否启用隐私锁',
  `pin_hash`      VARCHAR(100) DEFAULT NULL COMMENT '隐私锁PIN哈希',
  `status`        TINYINT      NOT NULL DEFAULT 1 COMMENT '状态 1正常 0禁用',
  `role`          VARCHAR(20)  NOT NULL DEFAULT 'USER' COMMENT '用户角色 USER/ADMIN',
  `created_at`    DATETIME     DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
  `updated_at`    DATETIME     DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '更新时间',
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_users_email` (`email`),
  UNIQUE KEY `uk_users_phone` (`phone`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='用户表';

-- 2. 登录凭证（refresh token，按设备记录会话）
CREATE TABLE IF NOT EXISTS `refresh_tokens` (
  `id`           BIGINT       NOT NULL AUTO_INCREMENT COMMENT '主键ID',
  `user_id`      BIGINT       NOT NULL COMMENT '用户ID',
  `token_hash`   VARCHAR(64)  NOT NULL COMMENT 'refresh token 哈希',
  `device_name`  VARCHAR(100) DEFAULT NULL COMMENT '设备名称',
  `device_type`  VARCHAR(30)  DEFAULT NULL COMMENT '设备类型',
  `ip_address`   VARCHAR(64)  DEFAULT NULL COMMENT '登录IP',
  `user_agent`   VARCHAR(500) DEFAULT NULL COMMENT 'User-Agent',
  `is_revoked`   TINYINT(1)   NOT NULL DEFAULT 0 COMMENT '是否已撤销',
  `expire_at`    DATETIME     NOT NULL COMMENT '过期时间',
  `created_at`   DATETIME     DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
  `last_used_at` DATETIME     DEFAULT NULL COMMENT '最近使用时间',
  PRIMARY KEY (`id`),
  KEY `idx_refresh_token_hash` (`token_hash`),
  KEY `idx_refresh_user_revoked` (`user_id`, `is_revoked`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='登录凭证';

-- 3. 短信验证码
CREATE TABLE IF NOT EXISTS `sms_verification_codes` (
  `id`         BIGINT      NOT NULL AUTO_INCREMENT COMMENT '主键ID',
  `phone`      VARCHAR(20) NOT NULL COMMENT '手机号',
  `scene`      VARCHAR(30) NOT NULL COMMENT '验证码场景：REGISTER / RESET_PASSWORD',
  `code`       VARCHAR(10) NOT NULL COMMENT '验证码',
  `used`       TINYINT(1)  NOT NULL DEFAULT 0 COMMENT '是否已使用',
  `fail_count` INT         NOT NULL DEFAULT 0 COMMENT '校验失败次数，达到上限后作废',
  `expire_at`  DATETIME    NOT NULL COMMENT '过期时间',
  `created_at` DATETIME    DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
  PRIMARY KEY (`id`),
  KEY `idx_sms_phone_scene_created` (`phone`, `scene`, `created_at`),
  KEY `idx_sms_expire_at` (`expire_at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='短信验证码';

-- 4. 用户设置
CREATE TABLE IF NOT EXISTS `user_settings` (
  `id`                    BIGINT      NOT NULL AUTO_INCREMENT COMMENT '主键ID',
  `user_id`               BIGINT      NOT NULL COMMENT '用户ID',
  `notify_on_this_day`    TINYINT(1)  DEFAULT 1 COMMENT '那年今日通知',
  `notify_write_reminder` TINYINT(1)  DEFAULT 0 COMMENT '写作提醒',
  `remind_time`           TIME        DEFAULT '21:00:00' COMMENT '提醒时间',
  `default_private`       TINYINT(1)  DEFAULT 1 COMMENT '默认私密',
  `encrypt_content`       TINYINT(1)  DEFAULT 0 COMMENT '默认加密内容',
  `theme`                 VARCHAR(20) DEFAULT 'warm' COMMENT '主题 warm/dark/fresh',
  `language`              VARCHAR(10) DEFAULT 'zh-CN' COMMENT '语言 zh-CN/en',
  `ai_polish_style`       VARCHAR(20) DEFAULT 'literary' COMMENT 'AI润色风格',
  `ai_polish_level`       VARCHAR(20) DEFAULT 'moderate' COMMENT 'AI润色程度',
  `ai_emotion_auto`       TINYINT(1)  DEFAULT 1 COMMENT 'AI自动识别情绪',
  `ai_tag_suggest`        TINYINT(1)  DEFAULT 1 COMMENT 'AI标签建议',
  `created_at`            DATETIME    DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
  `updated_at`            DATETIME    DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '更新时间',
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_user_id` (`user_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='用户设置表';

-- 5. 日记
CREATE TABLE IF NOT EXISTS `diaries` (
  `id`                BIGINT        NOT NULL AUTO_INCREMENT COMMENT '主键ID',
  `user_id`           BIGINT        NOT NULL COMMENT '用户ID',
  `title`             VARCHAR(255)  DEFAULT NULL COMMENT '标题',
  `content`           MEDIUMTEXT    DEFAULT NULL COMMENT '正文（未加密时）',
  `content_encrypted` MEDIUMTEXT    DEFAULT NULL COMMENT '加密正文（加密时，content 为空）',
  `is_encrypted`      TINYINT(1)    NOT NULL DEFAULT 0 COMMENT '是否加密',
  `diary_date`        DATE          NOT NULL COMMENT '日记日期',
  `mood`              VARCHAR(32)   DEFAULT NULL COMMENT '心情',
  `weather`           VARCHAR(32)   DEFAULT NULL COMMENT '天气',
  `location_city`     VARCHAR(100)  DEFAULT NULL COMMENT '城市',
  `location_lat`      DECIMAL(10,7) DEFAULT NULL COMMENT '纬度',
  `location_lng`      DECIMAL(10,7) DEFAULT NULL COMMENT '经度',
  `word_count`        INT           NOT NULL DEFAULT 0 COMMENT '字数',
  `is_private`        TINYINT(1)    NOT NULL DEFAULT 1 COMMENT '是否私密',
  `is_favorited`      TINYINT(1)    NOT NULL DEFAULT 0 COMMENT '是否收藏',
  `deleted_at`        DATETIME      DEFAULT NULL COMMENT '删除时间（逻辑删除，回收站）',
  `created_at`        DATETIME      DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
  `updated_at`        DATETIME      DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '更新时间',
  PRIMARY KEY (`id`),
  KEY `idx_diaries_user_date` (`user_id`, `diary_date`),
  KEY `idx_diaries_user_deleted` (`user_id`, `deleted_at`),
  FULLTEXT KEY `ft_title_content` (`title`, `content`) WITH PARSER ngram
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='日记表';

-- 6. 日记图片
CREATE TABLE IF NOT EXISTS `diary_images` (
  `id`            BIGINT       NOT NULL AUTO_INCREMENT COMMENT '主键ID',
  `diary_id`      BIGINT       NOT NULL COMMENT '日记ID',
  `user_id`       BIGINT       NOT NULL COMMENT '用户ID',
  `url`           VARCHAR(500) NOT NULL COMMENT '图片URL',
  `thumbnail_url` VARCHAR(500) DEFAULT NULL COMMENT '缩略图URL',
  `original_name` VARCHAR(255) DEFAULT NULL COMMENT '原始文件名',
  `file_size`     INT          DEFAULT NULL COMMENT '文件大小（字节）',
  `width`         INT          DEFAULT NULL COMMENT '宽',
  `height`        INT          DEFAULT NULL COMMENT '高',
  `sort_order`    INT          NOT NULL DEFAULT 0 COMMENT '排序',
  `created_at`    DATETIME     DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
  PRIMARY KEY (`id`),
  KEY `idx_diary_images_diary` (`diary_id`, `sort_order`),
  KEY `idx_diary_images_user` (`user_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='日记图片';

-- 7. 标签
CREATE TABLE IF NOT EXISTS `tags` (
  `id`         BIGINT      NOT NULL AUTO_INCREMENT COMMENT '主键ID',
  `user_id`    BIGINT      NOT NULL COMMENT '用户ID',
  `name`       VARCHAR(50) NOT NULL COMMENT '标签名',
  `color`      VARCHAR(20) DEFAULT NULL COMMENT '颜色',
  `icon`       VARCHAR(50) DEFAULT NULL COMMENT '图标',
  `sort_order` INT         NOT NULL DEFAULT 0 COMMENT '排序',
  `is_preset`  TINYINT(1)  NOT NULL DEFAULT 0 COMMENT '是否预设标签',
  `created_at` DATETIME    DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
  `updated_at` DATETIME    DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '更新时间',
  PRIMARY KEY (`id`),
  KEY `idx_tags_user` (`user_id`, `sort_order`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='标签表';

-- 8. 日记-标签关联
CREATE TABLE IF NOT EXISTS `diary_tags` (
  `diary_id` BIGINT NOT NULL COMMENT '日记ID',
  `tag_id`   BIGINT NOT NULL COMMENT '标签ID',
  PRIMARY KEY (`diary_id`, `tag_id`),
  KEY `idx_diary_tags_tag` (`tag_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='日记标签关联';

-- 9. 那年今日提醒记录
CREATE TABLE IF NOT EXISTS `memory_reminders` (
  `id`          BIGINT   NOT NULL AUTO_INCREMENT COMMENT '主键ID',
  `user_id`     BIGINT   NOT NULL COMMENT '用户ID',
  `remind_date` DATE     NOT NULL COMMENT '提醒日期',
  `diary_count` INT      NOT NULL DEFAULT 0 COMMENT '当天命中的往年日记数',
  `pushed_at`   DATETIME DEFAULT NULL COMMENT '推送时间',
  PRIMARY KEY (`id`),
  KEY `idx_reminders_user_date` (`user_id`, `remind_date`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='那年今日提醒记录';

-- 10. AI 结果缓存
CREATE TABLE IF NOT EXISTS `ai_results` (
  `id`          BIGINT      NOT NULL AUTO_INCREMENT COMMENT '主键ID',
  `user_id`     BIGINT      NOT NULL COMMENT '用户ID',
  `type`        VARCHAR(30) NOT NULL COMMENT '类型: polish/emotion/tag_suggest/summary/chat',
  `ref_id`      BIGINT      DEFAULT NULL COMMENT '关联资源ID（如日记ID）',
  `ref_type`    VARCHAR(20) DEFAULT NULL COMMENT '关联资源类型（如diary）',
  `period_key`  VARCHAR(20) DEFAULT NULL COMMENT '时间周期标识（如2026-W08、2026-02）',
  `input_hash`  VARCHAR(32) DEFAULT NULL COMMENT '输入内容MD5，用于缓存命中',
  `result`      LONGTEXT    NOT NULL COMMENT 'AI返回结果（JSON字符串）',
  `model`       VARCHAR(50) DEFAULT NULL COMMENT '使用的AI模型',
  `tokens_used` INT         DEFAULT NULL COMMENT '消耗的token数量',
  `created_at`  DATETIME    DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
  `expire_at`   DATETIME    DEFAULT NULL COMMENT '缓存过期时间，NULL表示永不过期',
  PRIMARY KEY (`id`),
  KEY `idx_user_type_hash` (`user_id`, `type`, `input_hash`),
  KEY `idx_user_type_period` (`user_id`, `type`, `period_key`),
  KEY `idx_expire_at` (`expire_at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='AI功能缓存结果表';

-- 11. 日记向量分块索引（加密日记不入索引）
CREATE TABLE IF NOT EXISTS `ai_diary_embeddings` (
  `id`             BIGINT       NOT NULL AUTO_INCREMENT COMMENT '主键ID',
  `user_id`        BIGINT       NOT NULL COMMENT '用户ID',
  `diary_id`       BIGINT       NOT NULL COMMENT '日记ID',
  `chunk_index`    INT          NOT NULL COMMENT '分块序号，从0开始',
  `title`          VARCHAR(255) DEFAULT NULL COMMENT '冗余标题',
  `diary_date`     DATE         DEFAULT NULL COMMENT '日记日期',
  `mood`           VARCHAR(32)  DEFAULT NULL COMMENT '心情',
  `snippet`        VARCHAR(255) DEFAULT NULL COMMENT '分块摘要',
  `chunk_text`     MEDIUMTEXT   NOT NULL COMMENT '分块原文',
  `embedding_json` LONGTEXT     NOT NULL COMMENT '向量JSON数组',
  `embedding_dim`  INT          NOT NULL COMMENT '向量维度',
  `model`          VARCHAR(100) DEFAULT NULL COMMENT '向量模型标识',
  `created_at`     DATETIME     DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
  `updated_at`     DATETIME     DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '更新时间',
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_user_diary_chunk` (`user_id`, `diary_id`, `chunk_index`),
  KEY `idx_user_updated` (`user_id`, `updated_at`),
  KEY `idx_user_diary_date` (`user_id`, `diary_date`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='日记向量分块索引';

-- 12. 管理端审计日志
CREATE TABLE IF NOT EXISTS `admin_logs` (
  `id`          BIGINT       NOT NULL AUTO_INCREMENT COMMENT '主键ID',
  `operator_id` BIGINT       DEFAULT NULL COMMENT '操作人用户ID',
  `operator`    VARCHAR(100) DEFAULT NULL COMMENT '操作人标识（昵称/账号）',
  `action`      VARCHAR(50)  NOT NULL COMMENT '操作类型，如 BAN_USER / DELETE_DIARY',
  `target`      VARCHAR(255) DEFAULT NULL COMMENT '操作目标描述',
  `ip`          VARCHAR(64)  DEFAULT NULL COMMENT '操作来源IP',
  `created_at`  DATETIME     DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
  PRIMARY KEY (`id`),
  KEY `idx_admin_logs_action` (`action`),
  KEY `idx_admin_logs_created_at` (`created_at`),
  KEY `idx_admin_logs_operator_id` (`operator_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='管理端审计日志';

-- 13. 系统设置（固定使用 id=1）
CREATE TABLE IF NOT EXISTS `admin_system_settings` (
  `id`                      BIGINT       NOT NULL AUTO_INCREMENT COMMENT '主键ID，固定使用1',
  `ai_base_url`             VARCHAR(255) DEFAULT NULL COMMENT 'AI接口地址',
  `ai_model`                VARCHAR(100) DEFAULT NULL COMMENT 'AI模型名',
  `upload_path`             VARCHAR(255) DEFAULT NULL COMMENT '上传路径',
  `upload_max_file_size_mb` INT          DEFAULT 10 COMMENT '单文件最大MB',
  `allow_register`          TINYINT(1)   DEFAULT 1 COMMENT '是否允许新用户注册',
  `created_at`              DATETIME     DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
  `updated_at`              DATETIME     DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '更新时间',
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='系统设置持久化';

INSERT INTO `admin_system_settings` (`id`, `allow_register`)
SELECT 1, 1 FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM `admin_system_settings` WHERE `id` = 1);

-- 可选：注册账号后将其提升为管理员
-- UPDATE `users` SET `role` = 'ADMIN' WHERE `email` = 'admin@example.com';
