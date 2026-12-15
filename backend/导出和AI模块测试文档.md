# 导出模块 + AI模块 测试文档

## 前置准备

### 1. 创建 ai_results 表
```bash
mysql -u root -p memory_box < backend/AI模块建表SQL.sql
```

或手动执行：
```sql
CREATE TABLE `ai_results` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `user_id` BIGINT NOT NULL,
  `type` VARCHAR(30) NOT NULL,
  `ref_id` BIGINT DEFAULT NULL,
  `ref_type` VARCHAR(20) DEFAULT NULL,
  `period_key` VARCHAR(20) DEFAULT NULL,
  `input_hash` VARCHAR(32) DEFAULT NULL,
  `result` LONGTEXT NOT NULL,
  `model` VARCHAR(50) DEFAULT NULL,
  `tokens_used` INT DEFAULT NULL,
  `created_at` DATETIME DEFAULT CURRENT_TIMESTAMP,
  `expire_at` DATETIME DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `idx_user_type_hash` (`user_id`, `type`, `input_hash`),
  KEY `idx_user_type_period` (`user_id`, `type`, `period_key`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
```

### 2. 配置 AI API Key

编辑 `backend/src/main/resources/application.yml`：

```yaml
ai:
  base-url: https://api.openai.com/v1
  api-key: sk-your-real-api-key-here    # 替换为真实Key
  model: gpt-4o-mini
  timeout: 30
```

**国内模型配置示例**：

```yaml
# 使用智谱 GLM
ai:
  base-url: https://open.bigmodel.cn/api/paas/v4
  api-key: your-zhipu-api-key
  model: glm-4-flash

# 使用通义千问
ai:
  base-url: https://dashscope.aliyuncs.com/compatible-mode/v1
  api-key: your-aliyun-api-key
  model: qwen-turbo
```

### 3. 准备测试数据
确保数据库中有一些测试日记，包含：
- 不同日期的日记（用于导出和总结）
- 有内容的日记（用于AI功能）
- 不同心情的日记（用于情感分析）

### 4. 获取 JWT Token
```bash
# 登录获取token
curl -X POST "http://localhost:8080/api/v1/auth/login" \
  -H "Content-Type: application/json" \
  -d '{"email":"test@example.com","password":"password123"}'
```

---

# 第一部分：导出模块测试

## 接口1：导出为 TXT

### 基本信息
- **接口地址**：`GET /api/v1/export/txt`
- **功能说明**：导出日记为纯文本格式
- **响应类型**：文件下载（text/plain）

### 请求参数
| 参数名 | 类型 | 必填 | 说明 |
|--------|------|------|------|
| startDate | String | 否 | 开始日期（yyyy-MM-dd） |
| endDate | String | 否 | 结束日期（yyyy-MM-dd） |

### 测试场景

#### 场景1：导出全部日记
**请求示例**：
```bash
curl -X GET "http://localhost:8080/api/v1/export/txt" \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -o diaries.txt
```

**验证点**：
- ✅ 文件成功下载
- ✅ 文件名为 `memory-box-diaries.txt`
- ✅ 文件编码为 UTF-8（中文正常显示）
- ✅ 包含封面信息（记忆盒子、导出时间）
- ✅ 每篇日记包含：日期、标题、心情、天气、位置、标签、正文
- ✅ 日记之间用分隔线分开
- ✅ 底部显示总篇数

**预期文件内容**：
```
═══════════════════════════════════
       记忆盒子 · Memory Box
       我的日记导出文件
       导出时间：2026-03-04
═══════════════════════════════════

【2026-01-15】 今天的心情
心情：happy  天气：晴  位置：北京
标签：生活 · 工作

今天是美好的一天，完成了很多工作...

───────────────────────────────────

【2026-01-16】 周末时光
心情：calm  
标签：周末 · 休息

周末在家休息，看了一本书...

───────────────────────────────────

共导出 25 篇日记
```

#### 场景2：按日期范围导出
**请求示例**：
```bash
curl -X GET "http://localhost:8080/api/v1/export/txt?startDate=2026-01-01&endDate=2026-01-31" \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -o january-diaries.txt
```

**验证点**：
- ✅ 只导出 2026年1月的日记
- ✅ 日期范围边界正确（包含1月1日和1月31日）

#### 场景3：导出单个月份
**请求示例**：
```bash
curl -X GET "http://localhost:8080/api/v1/export/txt?startDate=2026-02-01&endDate=2026-02-29" \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -o february-diaries.txt
```

#### 场景4：无日记时导出
**前置条件**：新用户或指定日期范围内无日记

**预期结果**：
```
═══════════════════════════════════
       记忆盒子 · Memory Box
       我的日记导出文件
       导出时间：2026-03-04
═══════════════════════════════════

共导出 0 篇日记
```

---

## 接口2：导出为 PDF

### 基本信息
- **接口地址**：`GET /api/v1/export/pdf`
- **功能说明**：导出日记为PDF格式，支持中文
- **响应类型**：文件下载（application/pdf）

### 请求参数
同 TXT 导出

### 测试场景

#### 场景1：导出全部日记为PDF
**请求示例**：
```bash
curl -X GET "http://localhost:8080/api/v1/export/pdf" \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -o diaries.pdf
```

**验证点**：
- ✅ PDF文件成功生成
- ✅ 文件名为 `memory-box-diaries.pdf`
- ✅ 中文正常显示（使用 STSongStd-Light 字体）
- ✅ 包含精美封面（标题居中、日期）
- ✅ 每篇日记排版美观：
  - 日期和标题加粗
  - 元信息（心情、天气、位置）用灰色小字
  - 标签用 # 符号标记
  - 正文行距适中
  - 日记之间用 "· · ·" 分隔
- ✅ 底部统计信息

**用 PDF 阅读器打开验证**：
- 字体清晰
- 排版整齐
- 分页合理
- 可复制文本

#### 场景2：按日期范围导出PDF
**请求示例**：
```bash
curl -X GET "http://localhost:8080/api/v1/export/pdf?startDate=2026-01-01&endDate=2026-03-31" \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -o q1-diaries.pdf
```

#### 场景3：大量日记导出（性能测试）
**前置条件**：有100+篇日记

**验证点**：
- ✅ 能成功生成大文件
- ✅ 不会超时或内存溢出
- ✅ PDF 页数正确

---

## 使用浏览器测试

### 方法1：直接访问URL（会自动下载）
```
http://localhost:8080/api/v1/export/txt?startDate=2026-01-01&endDate=2026-12-31
```
（需要在浏览器中先登录，或使用 Postman 等工具）

### 方法2：使用 Postman/Apifox

**请求配置**：
```
GET http://localhost:8080/api/v1/export/txt
Headers:
  Authorization: Bearer YOUR_TOKEN
Query Params:
  startDate: 2026-01-01
  endDate: 2026-12-31
```

点击 **Send and Download** 按钮。

---

# 第二部分：AI模块测试

## 接口1：AI润色

### 基本信息
- **接口地址**：`POST /api/v1/ai/polish`
- **功能说明**：对日记内容进行AI润色，支持4种风格×3种程度

### 请求参数
| 参数名 | 类型 | 必填 | 默认值 | 说明 |
|--------|------|------|--------|------|
| content | String | 是 | - | 原始内容 |
| style | String | 否 | literary | 风格：literary/casual/concise/classical |
| level | String | 否 | moderate | 程度：light/moderate/rewrite |

### 风格说明
| 风格 | 说明 |
|------|------|
| literary | 文学散文风，细腻优美，富有意境与画面感 |
| casual | 自然口语风，贴近原文语气，轻松自然 |
| concise | 简洁克制风，去除冗余，保留核心情感 |
| classical | 古典诗意风，融入古风意象，典雅含蓄 |

### 程度说明
| 程度 | 说明 |
|------|------|
| light | 微调，保持原文结构，仅优化表达 |
| moderate | 适中润色，可调整句式，提升整体质感 |
| rewrite | 大幅重写，在保留核心内容前提下全面提升 |

### 测试场景

#### 场景1：文学风格 + 适度润色
**请求示例**：
```bash
curl -X POST "http://localhost:8080/api/v1/ai/polish" \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "content": "今天天气很好，我去公园散步了，看到很多花开了，心情很好。",
    "style": "literary",
    "level": "moderate"
  }'
```

**预期响应**：
```json
{
  "code": 200,
  "message": "操作成功",
  "data": {
    "original": "今天天气很好，我去公园散步了，看到很多花开了，心情很好。",
    "polished": "今日天朗气清，我漫步于公园之中。春花烂漫，姹紫嫣红，映入眼帘的是一片生机盎然的景象。这样的美景让我心情愉悦，仿佛连呼吸都变得轻盈起来。"
  }
}
```

**验证点**：
- ✅ 返回原文和润色后的文本
- ✅ 润色后的文本更优美、有画面感
- ✅ 保留了原文的核心内容（天气好、公园、花、心情好）
- ✅ 没有添加原文中没有的信息

#### 场景2：口语风格 + 轻度润色
**请求示例**：
```bash
curl -X POST "http://localhost:8080/api/v1/ai/polish" \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "content": "今天工作很累，加班到很晚，回家路上买了点吃的。",
    "style": "casual",
    "level": "light"
  }'
```

**预期响应**：
```json
{
  "data": {
    "original": "今天工作很累，加班到很晚，回家路上买了点吃的。",
    "polished": "今天工作真的挺累的，加班到挺晚才下班。回家路上顺便买了点吃的，总算能歇歇了。"
  }
}
```

#### 场景3：古典风格 + 大幅重写
**请求示例**：
```bash
curl -X POST "http://localhost:8080/api/v1/ai/polish" \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "content": "今天下雨了，我在家里看书，觉得很安静。",
    "style": "classical",
    "level": "rewrite"
  }'
```

**预期响应**：
```json
{
  "data": {
    "polished": "今日细雨霏霏，我独坐窗前，手捧一卷书册。雨声淅沥，如琴音低吟，心境渐趋澄明。此刻的宁静，恰似古人所言'结庐在人境，而无车马喧'。"
  }
}
```

#### 场景4：缓存测试（相同内容二次请求）
**步骤**：
1. 第一次请求（会调用AI API）
2. 第二次用完全相同的参数请求

**验证点**：
- ✅ 第二次请求返回速度更快
- ✅ 返回结果与第一次完全一致
- ✅ 数据库 `ai_results` 表中只有一条记录

**查询缓存**：
```sql
SELECT * FROM ai_results WHERE type = 'polish' ORDER BY created_at DESC LIMIT 5;
```

#### 场景5：内容为空（校验失败）
**请求示例**：
```bash
curl -X POST "http://localhost:8080/api/v1/ai/polish" \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "content": "",
    "style": "literary"
  }'
```

**预期响应**：
```json
{
  "code": 40001,
  "message": "内容不能为空"
}
```

---

## 接口2：情感识别

### 基本信息
- **接口地址**：`POST /api/v1/ai/emotion`
- **功能说明**：识别日记内容的主要情绪

### 支持的情绪（10种）
| 英文 | 中文 | 说明 |
|------|------|------|
| happy | 快乐 | 开心、愉快的情绪 |
| calm | 平静 | 平和、淡定的状态 |
| moved | 感动 | 被触动、感慨的情绪 |
| sad | 难过 | 悲伤、失落的情绪 |
| annoyed | 烦躁 | 烦闷、不耐烦 |
| excited | 兴奋 | 激动、期待的情绪 |
| tired | 疲惫 | 劳累、疲乏 |
| thinking | 思考 | 沉思、反思的状态 |
| anxious | 焦虑 | 担心、不安 |
| bliss | 幸福 | 满足、幸福感 |

### 测试场景

#### 场景1：识别快乐情绪
**请求示例**：
```bash
curl -X POST "http://localhost:8080/api/v1/ai/emotion" \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "content": "今天收到了心仪已久的礼物，太开心了！和朋友们一起吃饭聊天，笑得停不下来。"
  }'
```

**预期响应**：
```json
{
  "code": 200,
  "data": {
    "mood": "happy",
    "confidence": 0.85
  }
}
```

#### 场景2：识别疲惫情绪
**请求示例**：
```bash
curl -X POST "http://localhost:8080/api/v1/ai/emotion" \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "content": "连续加班一周了，身体和精神都快撑不住了。今天回家倒头就睡，什么都不想做。"
  }'
```

**预期响应**：
```json
{
  "data": {
    "mood": "tired",
    "confidence": 0.85
  }
}
```

#### 场景3：识别焦虑情绪
**请求示例**：
```bash
curl -X POST "http://localhost:8080/api/v1/ai/emotion" \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "content": "明天要面试了，心里很紧张，一直睡不着。担心自己表现不好，不知道能不能通过。"
  }'
```

**预期响应**：
```json
{
  "data": {
    "mood": "anxious",
    "confidence": 0.85
  }
}
```

#### 场景4：缓存测试
**验证点**：
- ✅ 相同内容第二次请求直接返回缓存结果
- ✅ 数据库中 `type='emotion'` 的记录增加

---

## 接口3：智能标签推荐

### 基本信息
- **接口地址**：`POST /api/v1/ai/tag-suggest`
- **功能说明**：根据日记内容推荐标签，包括从已有标签中选择和建议新标签

### 请求参数
| 参数名 | 类型 | 必填 | 说明 |
|--------|------|------|------|
| content | String | 是 | 日记内容 |
| existingTags | List<String> | 否 | 用户已有的标签列表 |

### 测试场景

#### 场景1：有已有标签时推荐
**请求示例**：
```bash
curl -X POST "http://localhost:8080/api/v1/ai/tag-suggest" \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "content": "今天去健身房锻炼了一小时，然后去超市买了很多健康食材，准备开始健康饮食计划。",
    "existingTags": ["运动", "健身", "美食", "工作", "旅行", "学习", "读书", "电影"]
  }'
```

**预期响应**：
```json
{
  "code": 200,
  "data": {
    "recommended": ["运动", "健身", "美食"],
    "newSuggestions": ["健康生活", "自律"]
  }
}
```

**验证点**：
- ✅ `recommended` 从已有标签中选出最匹配的
- ✅ `newSuggestions` 建议新标签（简短，2-4字）
- ✅ 推荐的标签与内容高度相关

#### 场景2：无已有标签时推荐
**请求示例**：
```bash
curl -X POST "http://localhost:8080/api/v1/ai/tag-suggest" \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "content": "周末和家人一起去郊外爬山，风景很美，拍了很多照片。晚上在农家乐吃饭，很开心。",
    "existingTags": []
  }'
```

**预期响应**：
```json
{
  "data": {
    "recommended": [],
    "newSuggestions": ["周末", "家人", "爬山", "旅行"]
  }
}
```

#### 场景3：工作相关内容
**请求示例**：
```bash
curl -X POST "http://localhost:8080/api/v1/ai/tag-suggest" \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "content": "今天完成了一个重要项目的代码审查，发现了几个潜在的性能问题并优化了。团队开会讨论了下一阶段的技术方案。",
    "existingTags": ["工作", "编程", "学习", "生活"]
  }'
```

**预期响应**：
```json
{
  "data": {
    "recommended": ["工作", "编程"],
    "newSuggestions": ["代码", "团队"]
  }
}
```

---

## 接口4：周期时光总结

### 基本信息
- **接口地址**：`POST /api/v1/ai/summary`
- **功能说明**：生成周/月/年的时光总结，包括叙事总结、关键事件、心情分布

### 请求参数
| 参数名 | 类型 | 必填 | 说明 |
|--------|------|------|------|
| periodType | String | 是 | 周期类型：week/month/year |
| periodKey | String | 是 | 周期标识 |
| forceRegenerate | Boolean | 否 | 是否强制重新生成（忽略缓存） |

### periodKey 格式
| periodType | periodKey 格式 | 示例 |
|------------|----------------|------|
| week | YYYY-Www | 2026-W09（2026年第9周） |
| month | YYYY-MM | 2026-02（2026年2月） |
| year | YYYY | 2026（2026年） |

### 测试场景

#### 场景1：生成周总结
**请求示例**：
```bash
curl -X POST "http://localhost:8080/api/v1/ai/summary" \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "periodType": "week",
    "periodKey": "2026-W09"
  }'
```

**预期响应**：
```json
{
  "code": 200,
  "data": {
    "narrative": "这一周是充实而忙碌的。工作上完成了几个重要项目，虽然过程中遇到了一些挑战，但最终都顺利解决了。周末和朋友们聚会，放松了心情。整体来说，这周在忙碌中找到了平衡，既有收获也有快乐。",
    "keyEvents": [
      {
        "date": "2026-02-24",
        "title": "项目上线成功",
        "mood": "excited",
        "diaryId": 123
      },
      {
        "date": "2026-02-26",
        "title": "周末聚会",
        "mood": "happy",
        "diaryId": 125
      },
      {
        "date": "2026-02-27",
        "title": "读完一本书",
        "mood": "calm",
        "diaryId": 126
      }
    ],
    "moodDistribution": {
      "happy": 3,
      "calm": 2,
      "excited": 1,
      "tired": 1
    },
    "totalCount": 7,
    "periodKey": "2026-W09"
  }
}
```

**验证点**：
- ✅ `narrative` 是温暖的叙事总结（150-200字）
- ✅ `keyEvents` 是字数最多的3篇日记
- ✅ `moodDistribution` 统计了这周的心情分布
- ✅ `totalCount` 等于这周的日记总数

#### 场景2：生成月总结
**请求示例**：
```bash
curl -X POST "http://localhost:8080/api/v1/ai/summary" \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "periodType": "month",
    "periodKey": "2026-02"
  }'
```

**验证点**：
- ✅ 返回2月1日到2月29日的日记总结
- ✅ 叙事更宏观，涵盖整个月的主题

#### 场景3：生成年总结
**请求示例**：
```bash
curl -X POST "http://localhost:8080/api/v1/ai/summary" \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "periodType": "year",
    "periodKey": "2025"
  }'
```

**验证点**：
- ✅ 返回2025年全年的总结
- ✅ 关键事件是全年最重要的3篇

#### 场景4：无日记时的总结
**前置条件**：指定周期内没有日记

**预期响应**：
```json
{
  "data": {
    "narrative": "这段时间还没有日记记录，快去写下第一篇吧 ✨",
    "keyEvents": [],
    "moodDistribution": {},
    "totalCount": 0,
    "periodKey": "2026-W10"
  }
}
```

#### 场景5：强制重新生成
**请求示例**：
```bash
curl -X POST "http://localhost:8080/api/v1/ai/summary" \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "periodType": "week",
    "periodKey": "2026-W09",
    "forceRegenerate": true
  }'
```

**验证点**：
- ✅ 即使有缓存也会重新调用AI生成
- ✅ 旧缓存被删除，新结果被保存
- ✅ 返回的总结可能与之前不同

**查询缓存**：
```sql
SELECT * FROM ai_results 
WHERE type = 'summary' AND period_key = '2026-W09'
ORDER BY created_at DESC;
```

#### 场景6：缓存命中测试
**步骤**：
1. 第一次请求（会调用AI）
2. 第二次请求（不传 `forceRegenerate`）

**验证点**：
- ✅ 第二次请求秒返回
- ✅ 结果完全一致

---

## 接口5：AI对话式记忆检索

### 基本信息
- **接口地址**：`POST /api/v1/ai/chat`
- **功能说明**：与AI助手对话，检索和回顾日记内容

### 请求参数
| 参数名 | 类型 | 必填 | 说明 |
|--------|------|------|------|
| message | String | 是 | 用户的问题 |
| history | List<ChatMessage> | 否 | 历史对话（最多10条） |

### ChatMessage 结构
```json
{
  "role": "user",      // 或 "assistant"
  "content": "消息内容"
}
```

### 测试场景

#### 场景1：询问特定事件
**请求示例**：
```bash
curl -X POST "http://localhost:8080/api/v1/ai/chat" \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "message": "我上次去旅行是什么时候？"
  }'
```

**预期响应**：
```json
{
  "code": 200,
  "data": {
    "answer": "根据你的日记记录，你上次旅行是在2月15日，去了杭州西湖。你在日记中写道当天天气很好，拍了很多美丽的照片，还品尝了当地美食。",
    "relatedDiaries": [
      {
        "id": 85,
        "title": "杭州西湖一日游",
        "diaryDate": "2026-02-15",
        "mood": "happy",
        "snippet": "今天去了杭州西湖，天气特别好。湖边的柳树已经发芽了，春天的气息..."
      }
    ]
  }
}
```

**验证点**：
- ✅ `answer` 是自然温暖的回答
- ✅ 引用了具体的日期和事件
- ✅ `relatedDiaries` 包含相关日记的摘要
- ✅ 回答不超过150字

#### 场景2：询问心情变化
**请求示例**：
```bash
curl -X POST "http://localhost:8080/api/v1/ai/chat" \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "message": "最近我的心情怎么样？"
  }'
```

**预期响应**：
```json
{
  "data": {
    "answer": "从最近的日记来看，你的心情整体是不错的。2月28日你写道工作很顺利，心情愉快。3月1日周末和朋友聚会也很开心。不过2月26日那天你提到有点累，建议多注意休息哦。",
    "relatedDiaries": [...]
  }
}
```

#### 场景3：询问工作相关
**请求示例**：
```bash
curl -X POST "http://localhost:8080/api/v1/ai/chat" \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "message": "我最近在工作上有什么进展吗？"
  }'
```

#### 场景4：找不到相关记录
**请求示例**：
```bash
curl -X POST "http://localhost:8080/api/v1/ai/chat" \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "message": "我上次去爬珠穆朗玛峰是什么时候？"
  }'
```

**预期响应**：
```json
{
  "data": {
    "answer": "在你的日记中，我没有找到关于爬珠穆朗玛峰的记录。如果这是一个重要的经历，不妨现在就记录下来吧！记忆盒子会帮你好好保存。",
    "relatedDiaries": []
  }
}
```

**验证点**：
- ✅ 诚实告知没有找到
- ✅ 鼓励用户记录
- ✅ 语气温暖友好

#### 场景5：带历史对话的多轮对话
**请求示例**：
```bash
curl -X POST "http://localhost:8080/api/v1/ai/chat" \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "message": "那次旅行我还去了哪些地方？",
    "history": [
      {
        "role": "user",
        "content": "我上次去旅行是什么时候？"
      },
      {
        "role": "assistant",
        "content": "根据你的日记记录，你上次旅行是在2月15日，去了杭州西湖..."
      }
    ]
  }'
```

**预期响应**：
```json
{
  "data": {
    "answer": "那次杭州之行，你除了西湖，还去了灵隐寺和宋城。在日记中你提到灵隐寺很清净，宋城的演出也很精彩。",
    "relatedDiaries": [...]
  }
}
```

**验证点**：
- ✅ AI理解了上下文（"那次旅行"指的是之前提到的杭州）
- ✅ 回答连贯自然

#### 场景6：全文搜索失败时的降级
**前置条件**：全文索引未创建或搜索失败

**验证点**：
- ✅ 不会报错崩溃
- ✅ 返回友好提示
- ✅ 日志中有警告信息

---

## 综合测试场景

### 场景1：完整的日记创建 + AI辅助流程

**步骤**：
1. 写日记草稿
2. 使用AI润色
3. 使用AI识别情感
4. 使用AI推荐标签
5. 保存日记
6. 一周后生成周总结

**测试脚本**：
```bash
# 1. AI润色
POLISHED=$(curl -X POST "http://localhost:8080/api/v1/ai/polish" \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"content":"今天天气不错，去公园走了走"}' | jq -r '.data.polished')

# 2. 情感识别
MOOD=$(curl -X POST "http://localhost:8080/api/v1/ai/emotion" \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d "{\"content\":\"$POLISHED\"}" | jq -r '.data.mood')

# 3. 标签推荐
TAGS=$(curl -X POST "http://localhost:8080/api/v1/ai/tag-suggest" \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d "{\"content\":\"$POLISHED\",\"existingTags\":[\"生活\",\"工作\"]}")

# 4. 创建日记（使用润色后的内容、识别的心情、推荐的标签）
curl -X POST "http://localhost:8080/api/v1/diaries" \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d "{\"title\":\"公园散步\",\"content\":\"$POLISHED\",\"mood\":\"$MOOD\",\"diaryDate\":\"2026-03-04\"}"
```

### 场景2：导出 + AI总结组合

**步骤**：
1. 生成2月的月总结
2. 导出2月的所有日记为PDF
3. 对比总结和实际日记内容

### 场景3：AI对话 + 导出特定日记

**步骤**：
1. 通过AI对话找到某次旅行的日记
2. 记录返回的日记ID
3. 使用日期范围导出那段时间的日记

---

## 性能测试

### 1. AI接口响应时间
**测试方法**：
```bash
time curl -X POST "http://localhost:8080/api/v1/ai/polish" \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"content":"测试内容"}'
```

**预期**：
- 首次请求：5-15秒（取决于AI API响应速度）
- 缓存命中：< 100ms

### 2. 导出大量日记
**测试数据**：100+ 篇日记

**验证点**：
- ✅ TXT导出：< 5秒
- ✅ PDF导出：< 30秒
- ✅ 不会内存溢出

### 3. 并发测试
使用 Apache Bench 或 JMeter 测试：
```bash
ab -n 100 -c 10 -H "Authorization: Bearer $TOKEN" \
  http://localhost:8080/api/v1/ai/emotion
```

---

## 错误处理测试

### 1. AI API Key 未配置
**配置**：
```yaml
ai:
  api-key: invalid-key
```

**预期**：
```json
{
  "code": 50002,
  "message": "AI服务暂时不可用，请稍后重试"
}
```

### 2. AI API 超时
**配置**：
```yaml
ai:
  timeout: 1  # 设置很短的超时
```

**预期**：
- ✅ 返回友好错误提示
- ✅ 不会崩溃

### 3. 导出无权限日记
**测试**：尝试导出其他用户的日记

**预期**：
- ✅ 只导出当前用户的日记
- ✅ 不会泄露其他用户数据

---

## 数据库验证

### 查看AI缓存
```sql
-- 查看所有AI缓存
SELECT id, user_id, type, period_key, 
       LEFT(result, 50) as result_preview,
       created_at
FROM ai_results
ORDER BY created_at DESC
LIMIT 20;

-- 查看各类型缓存数量
SELECT type, COUNT(*) as count
FROM ai_results
GROUP BY type;

-- 查看某用户的缓存
SELECT * FROM ai_results 
WHERE user_id = 1
ORDER BY created_at DESC;
```

---

## 测试检查清单

### 导出模块
- [ ] TXT导出全部日记成功
- [ ] TXT导出按日期范围成功
- [ ] TXT文件中文正常显示
- [ ] PDF导出全部日记成功
- [ ] PDF导出按日期范围成功
- [ ] PDF中文字体正常显示
- [ ] PDF排版美观
- [ ] 导出无日记时正常处理
- [ ] 导出大量日记不超时

### AI模块 - 润色
- [ ] 4种风格都能正常工作
- [ ] 3种程度都能正常工作
- [ ] 润色结果保留原文核心内容
- [ ] 缓存机制正常工作
- [ ] 内容为空时校验失败

### AI模块 - 情感识别
- [ ] 能正确识别10种情绪
- [ ] 返回的情绪与内容匹配
- [ ] 缓存机制正常工作

### AI模块 - 标签推荐
- [ ] 能从已有标签中推荐
- [ ] 能建议新标签
- [ ] 推荐的标签与内容相关
- [ ] JSON解析失败时优雅降级

### AI模块 - 时光总结
- [ ] 周总结正常生成
- [ ] 月总结正常生成
- [ ] 年总结正常生成
- [ ] 无日记时返回友好提示
- [ ] 关键事件选择正确（字数最多的3篇）
- [ ] 心情分布统计正确
- [ ] 强制重新生成功能正常
- [ ] 缓存机制正常工作

### AI模块 - 对话检索
- [ ] 能找到相关日记
- [ ] 回答自然温暖
- [ ] 找不到时诚实告知
- [ ] 多轮对话理解上下文
- [ ] 全文搜索失败时优雅降级
- [ ] 返回相关日记摘要

### 通用
- [ ] 所有接口需要JWT认证
- [ ] 未登录时返回401
- [ ] AI API失败时返回友好错误
- [ ] 缓存数据正确保存到数据库
- [ ] 响应速度可接受

---

祝测试顺利！🎉
