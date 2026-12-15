-- ============================================================
-- RAG向量索引扩展 SQL v1.3
-- 目标：为日记内容建立分块向量索引，支持完整向量检索 RAG
-- ============================================================

USE memory_box;

CREATE TABLE IF NOT EXISTS `ai_diary_embeddings` (
  `id` BIGINT NOT NULL AUTO_INCREMENT COMMENT '主键ID',
  `user_id` BIGINT NOT NULL COMMENT '用户ID',
  `diary_id` BIGINT NOT NULL COMMENT '日记ID',
  `chunk_index` INT NOT NULL COMMENT '分块序号，从0开始',
  `title` VARCHAR(255) DEFAULT NULL COMMENT '冗余标题，便于快速展示',
  `diary_date` DATE DEFAULT NULL COMMENT '日记日期',
  `mood` VARCHAR(32) DEFAULT NULL COMMENT '心情',
  `snippet` VARCHAR(255) DEFAULT NULL COMMENT '分块摘要',
  `chunk_text` MEDIUMTEXT NOT NULL COMMENT '分块原文',
  `embedding_json` LONGTEXT NOT NULL COMMENT '向量JSON数组',
  `embedding_dim` INT NOT NULL COMMENT '向量维度',
  `model` VARCHAR(100) DEFAULT NULL COMMENT '向量模型标识',
  `created_at` DATETIME DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
  `updated_at` DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '更新时间',
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_user_diary_chunk` (`user_id`, `diary_id`, `chunk_index`),
  KEY `idx_user_updated` (`user_id`, `updated_at`),
  KEY `idx_user_diary` (`user_id`, `diary_id`),
  KEY `idx_user_diary_date` (`user_id`, `diary_date`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='日记向量分块索引';

-- 可选：查看索引状态
-- SELECT user_id, COUNT(*) AS chunks, COUNT(DISTINCT diary_id) AS indexed_diaries
-- FROM ai_diary_embeddings
-- GROUP BY user_id;
