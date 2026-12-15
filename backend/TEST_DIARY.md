# 日记模块接口测试指南

## 前置条件

1. 确保后端服务已启动（端口：8080）
2. 已有注册用户并获取到 Access Token
3. 安装 Postman 或类似的 API 测试工具

---

## 测试步骤

### 1. 登录获取Token

**POST** `http://localhost:8080/api/v1/auth/login`

```json
{
  "email": "test@example.com",
  "password": "password123"
}
```

**响应示例：**

```json
{
  "code": 200,
  "data": {
    "accessToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
    "refreshToken": "xxx",
    "user": {
      "id": 1,
      "username": "测试用户",
      "email": "test@example.com"
    }
  }
}
```

> 将获取到的 `accessToken` 复制，后续请求都需要在 Header 中添加：
> `Authorization: Bearer {accessToken}`

---

### 2. 创建标签

#### 2.1 创建"生活"标签

**POST** `http://localhost:8080/api/v1/tags`

**Headers:**

```
Authorization: Bearer {your_access_token}
Content-Type: application/json
```

**Body:**

```json
{
  "name": "生活",
  "color": "#3B82F6",
  "icon": "🏠",
  "sortOrder": 1
}
```

#### 2.2 创建"旅行"标签

```json
{
  "name": "旅行",
  "color": "#10B981",
  "icon": "✈️",
  "sortOrder": 2
}
```

#### 2.3 创建"工作"标签

```json
{
  "name": "工作",
  "color": "#EF4444",
  "icon": "💼",
  "sortOrder": 3
}
```

#### 2.4 查询所有标签

**GET** `http://localhost:8080/api/v1/tags`

**响应示例：**

```json
{
  "code": 200,
  "data": [
    {
      "id": 1,
      "name": "生活",
      "color": "#3B82F6",
      "icon": "🏠",
      "sortOrder": 1,
      "isPreset": false,
      "diaryCount": 0
    },
    {
      "id": 2,
      "name": "旅行",
      "color": "#10B981",
      "icon": "✈️",
      "sortOrder": 2,
      "isPreset": false,
      "diaryCount": 0
    }
  ]
}
```

> 记录标签的 ID，创建日记时会用到

---

### 3. 上传图片（可选）

#### 3.1 上传单张图片

**POST** `http://localhost:8080/api/v1/upload/image`

**Headers:**

```
Authorization: Bearer {your_access_token}
Content-Type: multipart/form-data
```

**Body (form-data):**

- Key: `file`
- Value: 选择一张图片文件

**响应示例：**

```json
{
  "code": 200,
  "data": {
    "url": "http://localhost:8080/uploads/images/2026/03/01/uuid-xxx.jpg",
    "fileName": "photo.jpg",
    "fileSize": 1024000
  }
}
```

> 保存返回的 `url`，创建日记时会用到

#### 3.2 批量上传图片

**POST** `http://localhost:8080/api/v1/upload/images`

**Body (form-data):**

- Key: `files` (注意是复数)
- Value: 选择多张图片（最多9张）

---

### 4. 创建日记

#### 4.1 创建完整日记（含标签和图片）

**POST** `http://localhost:8080/api/v1/diaries`

**Headers:**

```
Authorization: Bearer {your_access_token}
Content-Type: application/json
```

**Body:**

```json
{
  "title": "周末去公园",
  "content": "今天天气晴朗，和家人一起去了公园。看到了很多花，心情特别好。孩子们在草地上玩得很开心，度过了美好的一天。",
  "diaryDate": "2026-03-01",
  "mood": "happy",
  "weather": "sunny",
  "locationCity": "北京",
  "locationLat": 39.9042,
  "locationLng": 116.4074,
  "isPrivate": false,
  "isEncrypted": false,
  "tagIds": [1],
  "imageUrls": ["http://localhost:8080/uploads/images/2026/03/01/uuid-xxx.jpg"]
}
```

#### 4.2 创建简单日记（仅标题和内容）

```json
{
  "title": "工作小结",
  "content": "今天完成了项目的重要功能，感觉很有成就感。团队配合很默契，进度超出预期。",
  "diaryDate": "2026-03-02",
  "tagIds": [3]
}
```

#### 4.3 创建旅行日记

```json
{
  "title": "杭州西湖游",
  "content": "第一次来杭州，西湖真的很美。租了一辆自行车绕湖骑行，看到了断桥、雷峰塔。晚上在湖边散步，感受这座城市的韵味。",
  "diaryDate": "2026-02-28",
  "mood": "excited",
  "weather": "cloudy",
  "locationCity": "杭州",
  "locationLat": 30.2489,
  "locationLng": 120.1494,
  "isPrivate": false,
  "tagIds": [2]
}
```

#### 4.4 创建私密日记

```json
{
  "title": "心情随笔",
  "content": "今天遇到了一些困难，但我相信自己能够克服。写下这些话是为了记录当下的感受...",
  "diaryDate": "2026-03-03",
  "mood": "calm",
  "isPrivate": true,
  "tagIds": [1]
}
```

---

### 5. 查询日记

#### 5.1 查询所有日记（分页）

**GET** `http://localhost:8080/api/v1/diaries?page=1&size=10`

#### 5.2 按日期范围查询

**GET** `http://localhost:8080/api/v1/diaries?startDate=2026-02-01&endDate=2026-02-28`

#### 5.3 按心情筛选

**GET** `http://localhost:8080/api/v1/diaries?mood=happy`

#### 5.4 按标签筛选

**GET** `http://localhost:8080/api/v1/diaries?tagId=1`

#### 5.5 查询收藏的日记

**GET** `http://localhost:8080/api/v1/diaries?isFavorited=true`

#### 5.6 关键词搜索

**GET** `http://localhost:8080/api/v1/diaries?keyword=公园`

#### 5.7 组合查询（日期+标签+排序）

**GET** `http://localhost:8080/api/v1/diaries?startDate=2026-02-01&tagId=2&orderBy=created_at&orderDir=desc`

#### 5.8 查询日记详情

**GET** `http://localhost:8080/api/v1/diaries/{id}`

例如：`http://localhost:8080/api/v1/diaries/1`

---

### 6. 更新日记

**PUT** `http://localhost:8080/api/v1/diaries/{id}`

**Headers:**

```
Authorization: Bearer {your_access_token}
Content-Type: application/json
```

**Body:**

```json
{
  "title": "周末去公园（更新）",
  "content": "今天天气晴朗，和家人一起去了公园。看到了很多花，心情特别好。孩子们在草地上玩得很开心，度过了美好的一天。补充：晚上还去吃了火锅！",
  "mood": "excited",
  "isFavorited": true
}
```

> 注意：`UpdateDiaryRequest` 中的所有字段都是可选的，只更新提供的字段

---

### 7. 收藏日记

**POST** `http://localhost:8080/api/v1/diaries/{id}/favorite`

**Headers:**

```
Authorization: Bearer {your_access_token}
```

> 这是一个切换操作：未收藏→收藏，已收藏→取消收藏

---

### 8. 删除日记

#### 8.1 软删除（可恢复）

**DELETE** `http://localhost:8080/api/v1/diaries/{id}`

**Headers:**

```
Authorization: Bearer {your_access_token}
```

#### 8.2 永久删除（不可恢复）

**DELETE** `http://localhost:8080/api/v1/diaries/{id}/permanent`

---

### 9. 更新标签

**PUT** `http://localhost:8080/api/v1/tags/{id}`

**Body:**

```json
{
  "name": "生活日常",
  "color": "#8B5CF6",
  "icon": "🌟"
}
```

---

### 10. 删除标签

**DELETE** `http://localhost:8080/api/v1/tags/{id}`

> 注意：删除标签会同时删除该标签与日记的关联关系

---

## 完整测试流程示例

### 场景：创建一篇带图片和标签的旅行日记

```bash
# 1. 登录
POST http://localhost:8080/api/v1/auth/login
Body: {"email": "test@example.com", "password": "password123"}
Response: {"data": {"accessToken": "xxx"}}

# 2. 创建"旅行"标签
POST http://localhost:8080/api/v1/tags
Header: Authorization: Bearer xxx
Body: {"name": "旅行", "color": "#10B981", "icon": "✈️"}
Response: {"data": {"id": 1}}

# 3. 上传风景照片
POST http://localhost:8080/api/v1/upload/image
Header: Authorization: Bearer xxx
Body (form-data): file=photo.jpg
Response: {"data": {"url": "http://localhost:8080/uploads/images/2026/03/01/uuid.jpg"}}

# 4. 创建日记
POST http://localhost:8080/api/v1/diaries
Header: Authorization: Bearer xxx
Body: {
  "title": "三亚之旅",
  "content": "第一次来三亚，海边的风景太美了...",
  "diaryDate": "2026-03-01",
  "mood": "happy",
  "weather": "sunny",
  "locationCity": "三亚",
  "tagIds": [1],
  "imageUrls": ["http://localhost:8080/uploads/images/2026/03/01/uuid.jpg"]
}
Response: {"data": {"id": 10, "title": "三亚之旅", ...}}

# 5. 查询日记详情
GET http://localhost:8080/api/v1/diaries/10
Header: Authorization: Bearer xxx

# 6. 收藏这篇日记
POST http://localhost:8080/api/v1/diaries/10/favorite
Header: Authorization: Bearer xxx

# 7. 查询所有收藏的日记
GET http://localhost:8080/api/v1/diaries?isFavorited=true
Header: Authorization: Bearer xxx
```

---

## 常见问题排查

### 1. 401 Unauthorized

**原因：** Token 无效或已过期

**解决：** 重新登录获取新的 Token

### 2. 400 Bad Request: "日记内容不能为空"

**原因：** `content` 字段缺失或为空

**解决：** 确保请求体中包含 `content` 字段且不为空

### 3. 文件上传失败

**原因：**

- 文件格式不支持
- 文件大小超过10MB
- 批量上传超过9张

**解决：** 检查文件格式和大小限制

### 4. 404 Not Found: "日记不存在"

**原因：**

- 日记ID错误
- 日记已被软删除
- 尝试访问其他用户的日记

**解决：** 检查日记ID，确保该日记存在且属于当前用户

### 5. 查询结果为空

**原因：** 筛选条件过于严格

**解决：** 放宽查询条件，或先创建测试数据

---

## Postman Collection 导入

可以将以下 JSON 保存为 `.json` 文件，然后在 Postman 中导入：

```json
{
  "info": {
    "name": "Memory Box - 日记模块",
    "schema": "https://schema.getpostman.com/json/collection/v2.1.0/collection.json"
  },
  "auth": {
    "type": "bearer",
    "bearer": [
      {
        "key": "token",
        "value": "{{accessToken}}",
        "type": "string"
      }
    ]
  },
  "variable": [
    {
      "key": "baseUrl",
      "value": "http://localhost:8080",
      "type": "string"
    },
    {
      "key": "accessToken",
      "value": "",
      "type": "string"
    }
  ]
}
```

---

## 测试数据清理

如果需要清空测试数据，可以执行以下 SQL：

```sql
-- 清空日记相关数据
DELETE FROM diary_tags WHERE diary_id > 0;
DELETE FROM diary_images WHERE diary_id > 0;
DELETE FROM diaries WHERE id > 0;

-- 清空标签
DELETE FROM tags WHERE id > 0;

-- 重置自增ID
ALTER TABLE diaries AUTO_INCREMENT = 1;
ALTER TABLE tags AUTO_INCREMENT = 1;
ALTER TABLE diary_images AUTO_INCREMENT = 1;
```

---

## 性能测试建议

1. **创建大量测试数据**
   - 创建 100+ 条日记记录
   - 测试分页查询性能

2. **并发测试**
   - 使用 JMeter 或类似工具
   - 模拟多用户同时创建日记

3. **大文件上传测试**
   - 上传接近10MB的图片
   - 测试批量上传9张图片

4. **复杂查询测试**
   - 组合多个筛选条件
   - 测试全文搜索性能

---

## 下一步

测试完成后，可以：

1. 检查数据库中的数据是否正确
2. 查看上传的文件是否存储在 `./uploads` 目录
3. 开始前端页面的开发和联调
