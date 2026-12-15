-- ===================================
-- 全文索引检查和创建脚本
-- ===================================

-- 1. 检查 diaries 表是否存在全文索引
SHOW INDEX FROM diaries WHERE Index_type = 'FULLTEXT';

-- 2. 如果索引已存在，可以跳过创建
-- 如果看到 ft_title_content 索引，说明已经创建好了，不需要再执行下面的语句

-- 3. 如果没有全文索引，执行以下语句创建
-- 注意：使用 ngram 分词器支持中文分词（MySQL 5.7.6+ 支持）
-- 如果提示索引已存在，直接忽略即可
ALTER TABLE diaries 
ADD FULLTEXT INDEX ft_title_content (title, content) WITH PARSER ngram;

-- 4. 再次检查索引是否创建成功
SHOW INDEX FROM diaries WHERE Key_name = 'ft_title_content';

-- 4. 测试全文搜索是否工作
-- 替换 YOUR_USER_ID 为实际用户ID
SELECT id, title, 
       MATCH(title, content) AGAINST('开心' IN BOOLEAN MODE) as relevance
FROM diaries
WHERE user_id = YOUR_USER_ID
  AND deleted_at IS NULL
  AND MATCH(title, content) AGAINST('开心' IN BOOLEAN MODE)
ORDER BY relevance DESC
LIMIT 10;

-- ===================================
-- 注意事项
-- ===================================
-- 1. ngram 分词器默认最小词长度为2个字符
--    如果需要搜索单个字符，可以修改 MySQL 配置：
--    在 my.cnf 或 my.ini 中添加：
--    [mysqld]
--    ngram_token_size=1
--    然后重启 MySQL 服务器
--
-- 2. 创建全文索引可能需要较长时间（取决于表数据量）
--
-- 3. 如果索引已存在但想重建，先删除再创建：
--    ALTER TABLE diaries DROP INDEX ft_title_content;
--    然后执行第2步
--
-- 4. 全文搜索性能建议：
--    - 避免搜索过短的关键词（< 2个字符）
--    - 合理使用 IN BOOLEAN MODE 模式
--    - 定期优化表：OPTIMIZE TABLE diaries;
