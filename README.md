# Memory-Box

记忆盒子（Memory Box）是一个面向个人回忆记录的全栈毕设项目，支持 Web 与移动端双端使用，围绕“写日记、查回忆、看统计、AI辅助创作”构建完整业务闭环。

## 项目亮点

- 三端协同：`backend`（Spring Boot）+ `web`（React）+ `app`（React Native + Expo）
- 业务完整：认证、日记、标签、收藏、回收站、搜索、统计、导出、管理后台
- AI 特色：文案润色、情绪识别、智能标签、总结、对话回忆
- 安全能力：JWT 鉴权、PIN 隐私锁、登录设备管理（支持设备下线）

## 功能模块

- 认证与用户：注册、登录、刷新令牌、找回密码、资料维护、PIN 状态
- 日记系统：新建/编辑/删除、时间轴、那年今日、收藏、回收站、恢复
- 内容辅助：AI 润色、情绪分析、标签建议、AI 总结、AI 聊天
- 数据能力：全文检索、统计总览、TXT/PDF 导出
- 管理后台：用户、标签、日记审核/管理、系统设置、日志、AI 统计
- 多端体验：Web 管理与创作、App 记录与查看

## 技术栈

- 后端：Java 21, Spring Boot 3.2.5, Spring Security, MyBatis-Plus, MySQL, JWT
- Web：React 19, Vite 7, Ant Design, Axios
- App：React Native 0.81, Expo SDK 54, Expo Router, Zustand, Axios

## 仓库结构

```text
Memory-Box/
├─ backend/   # Java 后端服务（API、鉴权、业务逻辑）
├─ web/       # Web 前端（创作、管理、后台）
├─ app/       # 移动端（Expo）
└─ README.md
```
## 快速开始

### 1) 启动后端

```bash
cd backend
mvn spring-boot:run
```

- 默认端口：`8081`
- 默认数据库：`memory_box`（MySQL）

### 2) 启动 Web

```bash
cd web
npm install
npm run dev
```

- 默认访问：`http://localhost:5173`
- Web 默认 API：`http://localhost:8081/api/v1`
- 可通过 `VITE_API_BASE_URL` 覆盖 API 地址

### 3) 启动 App

```bash
cd app
npm install
npm start
```

- Android 模拟器常用地址：`http://10.0.2.2:8081/api/v1`
- iOS 模拟器常用地址：`http://localhost:8081/api/v1`
- 真机需改为同局域网电脑 IP（例如 `http://192.168.x.x:8081/api/v1`）
- 复制 `app/.env.example` 为 `app/.env`，在 `EXPO_PUBLIC_API_BASE_URL` 中填写 API 地址

## 配置说明

- 后端主配置：`backend/src/main/resources/application.yml`，敏感项均从环境变量读取，仓库内不包含任何密钥
- 本地开发：复制 `application-local.example.yml` 为同目录下的 `application-local.yml`（已被 git 忽略）并填写
- 也可以直接设置环境变量：

| 环境变量 | 说明 | 是否必填 |
|---|---|---|
| `DB_URL` / `DB_USERNAME` / `DB_PASSWORD` | MySQL 连接 | 密码必填 |
| `JWT_SECRET` | JWT 签名密钥，至少 32 位 | 必填 |
| `DIARY_CRYPTO_KEY` | 日记内容加密密钥，至少 32 位，设定后不要更换 | 必填 |
| `AI_API_KEY` | 智谱 AI Key | 使用 AI 功能时 |
| `UPLOAD_PATH` / `UPLOAD_BASE_URL` | 上传目录与访问地址 | 否 |
| `ALIYUN_SMS_ENABLED` / `ALIYUN_ACCESS_KEY_ID` / `ALIYUN_ACCESS_KEY_SECRET` / `ALIYUN_SMS_SIGN_NAME` | 阿里云短信；未开启时验证码打印在后端日志 | 否 |

## 接口分组（节选）

- `/api/v1/auth`：登录注册、刷新令牌、资料更新、会话管理
- `/api/v1/diaries`：日记 CRUD、时间轴、那年今日、收藏、回收站
- `/api/v1/tags`：标签管理
- `/api/v1/search`：全文检索
- `/api/v1/stats`：统计总览
- `/api/v1/export`：TXT/PDF 导出
- `/api/v1/ai`：AI 润色/情绪/标签/总结/问答
- `/api/v1/admin`：后台管理能力

## 最近迭代

- Web 个人资料页：资料修改与密码修改流程解耦
- Web/API 错误提示：优先展示后端返回的业务错误信息
- 登录设备管理：新增会话列表、单设备下线、全设备下线
- 会话展示优化：后端按设备去重，仅显示每台设备最新记录；回环地址显示“本机登录（127.0.0.1/::1）”
- App 全局弹窗：统一主题化弹窗样式

## 可继续扩展方向（论文与答辩友好）

- 设备安全：当前设备标识、异地登录提醒、可疑设备风险评分
- 内容增强：智能草稿、写作模板、周期性回忆专题
- 运营能力：更细粒度行为埋点与可视化漏斗分析
- 性能优化：Web 大包拆分、接口缓存、图片压缩与懒加载

## 说明

- 新环境建库：执行 `backend/schema.sql` 即可创建全部表（含全文索引，需 MySQL 8.0+）
- `backend` 下其他 `*.sql` 为历史增量迁移，仅用于升级旧库；旧库升级到当前版本还需执行 `backend/升级SQL_v1.4.sql`
- 若从零部署，建议先建库，再启动后端，最后启动 Web/App

## 2026-03 算法扩展与 RAG 升级

### 新增能力

- 统计洞察（`GET /api/v1/stats/insights`）
  - 情绪趋势序列（含 7 日平滑值）
  - 情绪稳定指数 / 波动值
  - 近 90 天关键词主题（TF-IDF）
  - 高峰记录日识别（按字数和篇数）
- 完整向量检索 RAG
  - 新增向量分块索引表：`ai_diary_embeddings`
  - 日记新增/编辑/删除/恢复自动维护向量索引
  - AI 问答优先使用向量召回，失败自动降级关键词/时间窗/最近记录兜底
  - 返回检索方式、命中分块、相关日记相似度分数
- RAG 管理接口
  - `GET /api/v1/ai/rag/status`：查看索引覆盖率、分块数、维度
  - `POST /api/v1/ai/rag/rebuild`：一键重建当前用户索引

### 数据库变更

- 新增 SQL 文件：`backend/rag_vector_index_sql_v1.3.sql`
- 执行后可获得向量索引表结构与查询索引

### Web 可见效果

- `统计页`新增“算法洞察”区块（趋势、关键词、高峰日）
- `搜索页 -> AI问答`新增 RAG 状态卡与重建按钮
- AI 回答展示“检索方式/命中分块/相关日记相似度”