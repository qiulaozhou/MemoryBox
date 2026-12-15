# 日记模块开发日志

## 版本: v1.0.0
## 日期: 2026-03-01

---

## 📝 新增功能

### 1. 日记管理模块

#### 实体类 (Entity)
- `Diary`: 日记实体，包含标题、内容、日期、心情、天气、地理位置等字段
- `DiaryImage`: 日记图片实体，支持多图片上传
- `Tag`: 标签实体，支持自定义标签

#### DTO类
- `CreateDiaryRequest`: 创建日记请求
- `UpdateDiaryRequest`: 更新日记请求
- `DiaryListRequest`: 日记列表查询请求（支持分页和多条件筛选）
- `DiaryResponse`: 日记响应（包含图片和标签信息）
- `DiaryImageResponse`: 日记图片响应
- `TagResponse`: 标签响应

#### Mapper层
- `DiaryMapper`: 日记数据访问层
  - `selectDiaryPage`: 分页查询日记（支持多条件筛选）
- `DiaryImageMapper`: 日记图片数据访问层
- `TagMapper`: 标签数据访问层
  - `selectByDiaryId`: 查询日记的所有标签
  - `selectUserTagsWithCount`: 查询用户标签（带日记数量）

#### XML配置
- `DiaryMapper.xml`: 日记复杂查询SQL配置
- `TagMapper.xml`: 标签查询SQL配置

#### Service层
- `DiaryService`: 日记服务接口
  - `createDiary`: 创建日记
  - `getDiaryById`: 获取日记详情
  - `getDiaryList`: 分页查询日记列表
  - `updateDiary`: 更新日记
  - `deleteDiary`: 软删除日记
  - `permanentlyDeleteDiary`: 永久删除日记
  - `toggleFavorite`: 切换收藏状态

- `DiaryServiceImpl`: 日记服务实现
  - 支持关联保存日记标签和图片
  - 支持级联查询日记的标签和图片
  - 支持软删除和永久删除

#### Controller层
- `DiaryController`: 日记控制器
  - `POST /api/v1/diaries`: 创建日记
  - `GET /api/v1/diaries/{id}`: 获取日记详情
  - `GET /api/v1/diaries`: 分页查询日记列表
  - `PUT /api/v1/diaries/{id}`: 更新日记
  - `DELETE /api/v1/diaries/{id}`: 软删除日记
  - `DELETE /api/v1/diaries/{id}/permanent`: 永久删除日记
  - `POST /api/v1/diaries/{id}/favorite`: 切换收藏状态

---

### 2. 标签管理模块

#### DTO类
- `CreateTagRequest`: 创建标签请求
- `UpdateTagRequest`: 更新标签请求

#### Service层
- `TagService`: 标签服务接口
  - `createTag`: 创建标签
  - `getUserTags`: 获取用户所有标签（带日记数量）
  - `updateTag`: 更新标签
  - `deleteTag`: 删除标签（级联删除日记关联）

- `TagServiceImpl`: 标签服务实现
  - 支持标签名称唯一性校验
  - 支持查询标签关联的日记数量

#### Controller层
- `TagController`: 标签控制器
  - `POST /api/v1/tags`: 创建标签
  - `GET /api/v1/tags`: 获取所有标签
  - `PUT /api/v1/tags/{id}`: 更新标签
  - `DELETE /api/v1/tags/{id}`: 删除标签

---

### 3. 图片上传模块

#### DTO类
- `UploadResponse`: 上传响应（包含URL、文件名、文件大小）

#### Service层
- `UploadService`: 上传服务接口
  - `uploadImage`: 上传单张图片
  - `uploadImages`: 批量上传图片

- `LocalUploadServiceImpl`: 本地存储上传实现
  - 支持的格式：jpg, jpeg, png, gif, webp
  - 文件大小限制：10MB
  - 批量上传限制：最多9张
  - 自动按日期分文件夹存储

#### Controller层
- `UploadController`: 上传控制器
  - `POST /api/v1/upload/image`: 上传单张图片
  - `POST /api/v1/upload/images`: 批量上传图片

---

### 4. 配置更新

#### WebConfig
- 新增静态资源映射配置
- 允许通过 `/uploads/**` 访问上传的文件

#### application.yml
- 新增上传配置：
  - `upload.path`: 文件存储路径
  - `upload.base-url`: 文件访问基础URL
  - `spring.servlet.multipart.max-file-size`: 最大文件大小
  - `spring.servlet.multipart.max-request-size`: 最大请求大小

#### SecurityConfig
- 白名单添加 `/uploads/**`，允许未登录用户访问上传的图片

---

## 🔧 技术实现

### 数据库操作
- 使用 MyBatis-Plus 的 `LambdaQueryWrapper` 和 `LambdaUpdateWrapper` 进行查询和更新
- 使用 MyBatis XML 编写复杂查询（分页、多条件筛选）
- 使用 `JdbcTemplate` 处理多对多关联表操作

### 事务管理
- 使用 `@Transactional` 保证数据一致性
- 日记创建、更新、删除操作支持事务回滚

### 软删除
- 日记支持软删除（设置 `deleted_at` 字段）
- 软删除后的日记不会在列表中显示
- 支持永久删除功能

### 文件上传
- 本地文件系统存储
- 按日期自动分文件夹（格式：images/yyyy/MM/dd/）
- UUID生成唯一文件名
- 支持格式和大小校验

### 分页查询
- 使用 MyBatis-Plus 的 `Page` 分页插件
- 支持多条件筛选：日期范围、心情、标签、收藏状态、关键词搜索
- 支持自定义排序

---

## 📦 文件结构

```
backend/
├── src/main/java/com/memorybox/
│   ├── common/
│   │   └── config/
│   │       └── WebConfig.java          # 静态资源配置
│   └── module/
│       ├── diary/
│       │   ├── controller/
│       │   │   ├── DiaryController.java
│       │   │   └── TagController.java
│       │   ├── dto/
│       │   │   ├── CreateDiaryRequest.java
│       │   │   ├── UpdateDiaryRequest.java
│       │   │   ├── DiaryListRequest.java
│       │   │   ├── DiaryResponse.java
│       │   │   ├── DiaryImageResponse.java
│       │   │   ├── TagResponse.java
│       │   │   ├── CreateTagRequest.java
│       │   │   └── UpdateTagRequest.java
│       │   ├── entity/
│       │   │   ├── Diary.java
│       │   │   ├── DiaryImage.java
│       │   │   └── Tag.java
│       │   ├── mapper/
│       │   │   ├── DiaryMapper.java
│       │   │   ├── DiaryImageMapper.java
│       │   │   └── TagMapper.java
│       │   ├── service/
│       │   │   ├── DiaryService.java
│       │   │   ├── TagService.java
│       │   │   └── impl/
│       │   │       ├── DiaryServiceImpl.java
│       │   │       └── TagServiceImpl.java
│       │   └── README.md               # API文档
│       └── upload/
│           ├── controller/
│           │   └── UploadController.java
│           ├── dto/
│           │   └── UploadResponse.java
│           └── service/
│               ├── UploadService.java
│               └── impl/
│                   └── LocalUploadServiceImpl.java
└── src/main/resources/
    └── mapper/
        ├── DiaryMapper.xml
        └── TagMapper.xml
```

---

## 🎯 核心特性

1. **完整的CRUD操作**: 日记和标签的创建、查询、更新、删除
2. **高级查询功能**: 多条件筛选、分页、排序、关键词搜索
3. **多对多关联**: 日记和标签的关联管理
4. **图片管理**: 支持多图片上传和关联
5. **软删除机制**: 日记支持逻辑删除和物理删除
6. **收藏功能**: 快速标记重要日记
7. **权限控制**: 基于用户ID的数据隔离
8. **文件上传**: 本地存储方案，支持批量上传

---

## 🧪 测试建议

1. 使用 Postman 或类似工具测试所有接口
2. 测试流程：
   - 登录获取Token
   - 创建标签
   - 上传图片
   - 创建日记（关联标签和图片）
   - 查询日记列表（测试各种筛选条件）
   - 更新日记
   - 切换收藏状态
   - 删除日记

3. 边界条件测试：
   - 图片格式和大小限制
   - 分页边界值
   - 标签名称唯一性
   - 删除已关联标签的日记

---

## 📚 相关文档

- [日记模块 API 文档](./src/main/java/com/memorybox/module/diary/README.md)
- [认证模块 API 文档](./src/main/java/com/memorybox/module/auth/README.md)

---

## 🚀 下一步计划

1. [ ] 添加日记加密功能
2. [ ] 实现图片缩略图生成
3. [ ] 添加日记导出功能（PDF/Word）
4. [ ] 实现日记备份和恢复
5. [ ] 添加日记统计功能（字数统计、心情分析等）
6. [ ] 云存储集成（七牛云/阿里云OSS）
