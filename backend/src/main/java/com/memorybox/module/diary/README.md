# 日记模块 API 文档

## 目录
- [日记接口](#日记接口)
- [标签接口](#标签接口)
- [图片上传接口](#图片上传接口)

---

## 日记接口

### 1. 创建日记

**POST** `/api/v1/diaries`

**Headers:**
```
Authorization: Bearer {access_token}
Content-Type: application/json
```

**Request Body:**
```json
{
  "title": "我的第一篇日记",
  "content": "今天天气很好，心情也不错...",
  "diaryDate": "2026-03-01",
  "mood": "happy",
  "weather": "sunny",
  "locationCity": "北京",
  "locationLat": 39.9042,
  "locationLng": 116.4074,
  "isPrivate": false,
  "isEncrypted": false,
  "tagIds": [1, 2],
  "imageUrls": [
    "http://localhost:8080/uploads/images/2026/03/01/xxx.jpg"
  ]
}
```

**Response:**
```json
{
  "code": 200,
  "message": "success",
  "data": {
    "id": 1,
    "title": "我的第一篇日记",
    "content": "今天天气很好，心情也不错...",
    "diaryDate": "2026-03-01",
    "mood": "happy",
    "weather": "sunny",
    "locationCity": "北京",
    "locationLat": 39.9042,
    "locationLng": 116.4074,
    "wordCount": 15,
    "isPrivate": false,
    "isFavorited": false,
    "isEncrypted": false,
    "createdAt": "2026-03-01T10:30:00",
    "updatedAt": "2026-03-01T10:30:00",
    "images": [
      {
        "id": 1,
        "url": "http://localhost:8080/uploads/images/2026/03/01/xxx.jpg",
        "thumbnailUrl": null,
        "originalName": "photo.jpg",
        "fileSize": 1024000,
        "width": null,
        "height": null,
        "sortOrder": 0
      }
    ],
    "tags": [
      {
        "id": 1,
        "name": "生活",
        "color": "#3B82F6",
        "icon": "🏠",
        "sortOrder": 0,
        "isPreset": false,
        "diaryCount": null
      }
    ]
  }
}
```

---

### 2. 获取日记详情

**GET** `/api/v1/diaries/{id}`

**Headers:**
```
Authorization: Bearer {access_token}
```

**Response:** 同创建日记返回格式

---

### 3. 获取日记列表（分页）

**GET** `/api/v1/diaries?page=1&size=20`

**Headers:**
```
Authorization: Bearer {access_token}
```

**Query Parameters:**
| 参数 | 类型 | 必填 | 说明 |
|-----|------|------|------|
| page | Integer | 否 | 页码，默认1 |
| size | Integer | 否 | 每页条数，默认20 |
| startDate | Date | 否 | 开始日期 (格式: 2026-01-01) |
| endDate | Date | 否 | 结束日期 |
| mood | String | 否 | 心情筛选 |
| tagId | Long | 否 | 标签ID筛选 |
| isFavorited | Boolean | 否 | 是否收藏 |
| keyword | String | 否 | 关键词搜索 |
| orderBy | String | 否 | 排序字段 (diary_date, created_at, updated_at)，默认diary_date |
| orderDir | String | 否 | 排序方向 (asc, desc)，默认desc |

**Response:**
```json
{
  "code": 200,
  "message": "success",
  "data": {
    "records": [
      {
        "id": 1,
        "title": "我的第一篇日记",
        "content": "今天天气很好...",
        "diaryDate": "2026-03-01",
        "mood": "happy",
        "weather": "sunny",
        "locationCity": "北京",
        "wordCount": 15,
        "isPrivate": false,
        "isFavorited": false,
        "isEncrypted": false,
        "createdAt": "2026-03-01T10:30:00",
        "updatedAt": "2026-03-01T10:30:00",
        "images": [...],
        "tags": [...]
      }
    ],
    "total": 100,
    "size": 20,
    "current": 1,
    "pages": 5
  }
}
```

---

### 4. 更新日记

**PUT** `/api/v1/diaries/{id}`

**Headers:**
```
Authorization: Bearer {access_token}
Content-Type: application/json
```

**Request Body:**
```json
{
  "title": "更新后的标题",
  "content": "更新后的内容...",
  "diaryDate": "2026-03-02",
  "mood": "excited",
  "weather": "cloudy",
  "locationCity": "上海",
  "isPrivate": true,
  "isFavorited": true,
  "tagIds": [1, 3],
  "imageUrls": []
}
```

**Response:** 同创建日记返回格式

---

### 5. 删除日记（软删除）

**DELETE** `/api/v1/diaries/{id}`

**Headers:**
```
Authorization: Bearer {access_token}
```

**Response:**
```json
{
  "code": 200,
  "message": "success",
  "data": "删除成功"
}
```

---

### 6. 永久删除日记

**DELETE** `/api/v1/diaries/{id}/permanent`

**Headers:**
```
Authorization: Bearer {access_token}
```

**Response:**
```json
{
  "code": 200,
  "message": "success",
  "data": "永久删除成功"
}
```

---

### 7. 切换收藏状态

**POST** `/api/v1/diaries/{id}/favorite`

**Headers:**
```
Authorization: Bearer {access_token}
```

**Response:**
```json
{
  "code": 200,
  "message": "success",
  "data": "收藏状态已切换"
}
```

---

## 标签接口

### 1. 创建标签

**POST** `/api/v1/tags`

**Headers:**
```
Authorization: Bearer {access_token}
Content-Type: application/json
```

**Request Body:**
```json
{
  "name": "旅行",
  "color": "#10B981",
  "icon": "✈️",
  "sortOrder": 1
}
```

**Response:**
```json
{
  "code": 200,
  "message": "success",
  "data": {
    "id": 1,
    "name": "旅行",
    "color": "#10B981",
    "icon": "✈️",
    "sortOrder": 1,
    "isPreset": false,
    "diaryCount": null
  }
}
```

---

### 2. 获取所有标签

**GET** `/api/v1/tags`

**Headers:**
```
Authorization: Bearer {access_token}
```

**Response:**
```json
{
  "code": 200,
  "message": "success",
  "data": [
    {
      "id": 1,
      "name": "旅行",
      "color": "#10B981",
      "icon": "✈️",
      "sortOrder": 1,
      "isPreset": false,
      "diaryCount": 5
    }
  ]
}
```

---

### 3. 更新标签

**PUT** `/api/v1/tags/{id}`

**Headers:**
```
Authorization: Bearer {access_token}
Content-Type: application/json
```

**Request Body:**
```json
{
  "name": "旅行✈️",
  "color": "#EF4444",
  "icon": "🌍",
  "sortOrder": 2
}
```

**Response:** 同创建标签返回格式

---

### 4. 删除标签

**DELETE** `/api/v1/tags/{id}`

**Headers:**
```
Authorization: Bearer {access_token}
```

**Response:**
```json
{
  "code": 200,
  "message": "success",
  "data": "删除成功"
}
```

---

## 图片上传接口

### 1. 上传单张图片

**POST** `/api/v1/upload/image`

**Headers:**
```
Authorization: Bearer {access_token}
Content-Type: multipart/form-data
```

**Request Body (form-data):**
- `file`: 图片文件

**Response:**
```json
{
  "code": 200,
  "message": "success",
  "data": {
    "url": "http://localhost:8080/uploads/images/2026/03/01/xxx.jpg",
    "fileName": "photo.jpg",
    "fileSize": 1024000
  }
}
```

---

### 2. 批量上传图片

**POST** `/api/v1/upload/images`

**Headers:**
```
Authorization: Bearer {access_token}
Content-Type: multipart/form-data
```

**Request Body (form-data):**
- `files`: 多个图片文件（最多9张）

**Response:**
```json
{
  "code": 200,
  "message": "success",
  "data": [
    {
      "url": "http://localhost:8080/uploads/images/2026/03/01/xxx1.jpg",
      "fileName": "photo1.jpg",
      "fileSize": 1024000
    },
    {
      "url": "http://localhost:8080/uploads/images/2026/03/01/xxx2.jpg",
      "fileName": "photo2.jpg",
      "fileSize": 2048000
    }
  ]
}
```

---

## 错误响应格式

```json
{
  "code": 400,
  "message": "日记内容不能为空",
  "data": null
}
```

常见错误码：
- `400`: 请求参数错误
- `401`: 未授权（Token无效或过期）
- `403`: 无权限访问
- `404`: 资源不存在
- `500`: 服务器内部错误

---

## 测试流程建议

1. **登录获取Token**
   ```bash
   POST /api/v1/auth/login
   ```

2. **创建标签**
   ```bash
   POST /api/v1/tags
   ```

3. **上传图片**
   ```bash
   POST /api/v1/upload/image
   ```

4. **创建日记**（使用步骤2和3的结果）
   ```bash
   POST /api/v1/diaries
   ```

5. **查询日记列表**
   ```bash
   GET /api/v1/diaries
   ```

6. **查询日记详情**
   ```bash
   GET /api/v1/diaries/{id}
   ```

7. **更新日记**
   ```bash
   PUT /api/v1/diaries/{id}
   ```

8. **收藏日记**
   ```bash
   POST /api/v1/diaries/{id}/favorite
   ```

9. **删除日记**
   ```bash
   DELETE /api/v1/diaries/{id}
   ```
