-- ===================================
-- 用户设置表建表SQL
-- ===================================

CREATE TABLE IF NOT EXISTS `user_settings` (
  `id` BIGINT NOT NULL AUTO_INCREMENT COMMENT '主键ID',
  `user_id` BIGINT NOT NULL COMMENT '用户ID',
  
  -- 通知设置
  `notify_on_this_day` TINYINT(1) DEFAULT 1 COMMENT '那年今日通知',
  `notify_write_reminder` TINYINT(1) DEFAULT 0 COMMENT '写作提醒',
  `remind_time` TIME DEFAULT '21:00:00' COMMENT '提醒时间',
  
  -- 隐私设置
  `default_private` TINYINT(1) DEFAULT 1 COMMENT '默认私密',
  `encrypt_content` TINYINT(1) DEFAULT 0 COMMENT '加密内容',
  
  -- 显示设置
  `theme` VARCHAR(20) DEFAULT 'warm' COMMENT '主题 warm/dark/fresh',
  `language` VARCHAR(10) DEFAULT 'zh-CN' COMMENT '语言 zh-CN/en',
  
  -- AI 设置
  `ai_polish_style` VARCHAR(20) DEFAULT 'literary' COMMENT 'AI润色风格 literary/casual/concise/classical',
  `ai_polish_level` VARCHAR(20) DEFAULT 'moderate' COMMENT 'AI润色程度 light/moderate/rewrite',
  `ai_emotion_auto` TINYINT(1) DEFAULT 1 COMMENT 'AI自动识别情绪',
  `ai_tag_suggest` TINYINT(1) DEFAULT 1 COMMENT 'AI标签建议',
  
  `created_at` DATETIME DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
  `updated_at` DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '更新时间',
  
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_user_id` (`user_id`),
  KEY `idx_user_id` (`user_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='用户设置表';

-- ===================================
-- 验证表结构
-- ===================================
DESC user_settings;

-- ===================================
-- 注意事项
-- ===================================
-- 1. user_id 字段添加了唯一索引，确保一个用户只有一条设置记录
-- 2. remind_time 使用 TIME 类型，存储格式如 "21:00:00"
-- 3. 所有布尔字段使用 TINYINT(1) 类型
-- 4. 系统采用"按需创建"策略，首次获取设置时自动创建默认值
-- 5. 如果需要修改默认值，请同步修改 UserServiceImpl.createDefaultSettings() 方法
