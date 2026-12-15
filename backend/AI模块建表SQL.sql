-- ===================================
-- AI缓存结果表建表SQL
-- ===================================

CREATE TABLE IF NOT EXISTS `ai_results` (
  `id`          BIGINT NOT NULL AUTO_INCREMENT COMMENT '主键ID',
  `user_id`     BIGINT NOT NULL COMMENT '用户ID',
  `type`        VARCHAR(30) NOT NULL COMMENT '类型: polish/emotion/tag_suggest/summary/chat',
  `ref_id`      BIGINT DEFAULT NULL COMMENT '关联资源ID（如日记ID）',
  `ref_type`    VARCHAR(20) DEFAULT NULL COMMENT '关联资源类型（如diary）',
  `period_key`  VARCHAR(20) DEFAULT NULL COMMENT '时间周期标识，summary时使用（如2026-W08、2026-02、2026）',
  `input_hash`  VARCHAR(32) DEFAULT NULL COMMENT '输入内容的MD5，用于缓存命中',
  `result`      LONGTEXT NOT NULL COMMENT 'AI返回结果（JSON字符串）',
  `model`       VARCHAR(50) DEFAULT NULL COMMENT '使用的AI模型',
  `tokens_used` INT DEFAULT NULL COMMENT '消耗的token数量',
  `created_at`  DATETIME DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
  `expire_at`   DATETIME DEFAULT NULL COMMENT '缓存过期时间，NULL表示永不过期',

  PRIMARY KEY (`id`),
  KEY `idx_user_type_hash` (`user_id`, `type`, `input_hash`),
  KEY `idx_user_type_period` (`user_id`, `type`, `period_key`),
  KEY `idx_expire_at` (`expire_at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='AI功能缓存结果表';

-- ===================================
-- 验证表结构
-- ===================================
DESC ai_results;

-- ===================================
-- 索引说明
-- ===================================
-- idx_user_type_hash:   用于 polish/emotion/tag_suggest 等基于输入内容的缓存命中查询
-- idx_user_type_period: 用于 summary 基于时间周期的缓存命中查询
-- idx_expire_at:        用于定期清理过期缓存
