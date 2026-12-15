# MemoryBox

记忆盒子（MemoryBox）是一个个人日记与回忆记录应用，包含 Web 端、移动端和后端服务，并集成 AI 辅助写作与基于 RAG 的回忆问答。

## 功能

- **日记**：富内容记录（心情、天气、位置、图片、标签），时间轴、那年今日、收藏、回收站
- **检索与统计**：全文检索、统计总览、情绪趋势与关键词洞察
- **AI**：润色、情绪识别、标签建议、阶段总结，以及基于向量检索（RAG）的回忆问答
- **隐私与安全**：JWT 鉴权、日记内容加密、App PIN 隐私锁、登录设备管理
- **导出**：TXT / PDF
- **管理后台**：用户、日记、标签、系统设置、审计日志

## 技术栈

| 模块 | 技术 |
|---|---|
| backend | Java 21、Spring Boot 3、Spring Security、MyBatis-Plus、MySQL 8、JWT |
| web | React 19、Vite、Ant Design、Axios |
| app | React Native、Expo、Expo Router、Zustand |
| AI | 智谱 GLM（对话）、Embedding（向量检索） |

## 目录结构

```text
MemoryBox/
├─ backend/   # 后端服务（REST API），建表脚本在 backend/db/
├─ web/       # Web 端（用户端 + 管理后台）
└─ app/       # 移动端（Expo）
```

## 快速开始

### 环境要求

- JDK 21、Maven 3.9+
- MySQL 8.0+
- Node.js 18+

### 1. 初始化数据库

```bash
mysql -u root -p < backend/db/schema.sql
```

### 2. 配置并启动后端

复制 `backend/src/main/resources/application-local.example.yml` 为同目录下的 `application-local.yml`，填写数据库密码、`jwt.secret`、`diary.crypto-key` 等配置（该文件已被 git 忽略），然后：

```bash
cd backend
mvn spring-boot:run
```

服务默认运行在 `http://localhost:8081`，接口文档（Swagger UI）在 `http://localhost:8081/swagger-ui.html`。

### 3. 启动 Web

```bash
cd web
npm install
npm run dev
```

访问 `http://localhost:5173`。API 地址默认为 `http://localhost:8081/api/v1`，可通过环境变量 `VITE_API_BASE_URL` 修改。

### 4. 启动 App

复制 `app/.env.example` 为 `app/.env`，按运行环境设置 `EXPO_PUBLIC_API_BASE_URL`（Android 模拟器 `http://10.0.2.2:8081/api/v1`，iOS 模拟器 `http://localhost:8081/api/v1`，真机填电脑局域网 IP），然后：

```bash
cd app
npm install
npm start
```

### 设置管理员

注册账号后，在数据库中执行：

```sql
UPDATE users SET role = 'ADMIN' WHERE email = 'your@email.com';
```

## 配置

后端敏感配置均通过 `application-local.yml` 或环境变量注入，仓库中不包含任何密钥。

| 环境变量 | 说明 | 必填 |
|---|---|---|
| `DB_URL` / `DB_USERNAME` / `DB_PASSWORD` | MySQL 连接 | 密码必填 |
| `JWT_SECRET` | JWT 签名密钥，至少 32 位 | 是 |
| `DIARY_CRYPTO_KEY` | 日记加密密钥，至少 32 位，设定后不要更换 | 是 |
| `AI_API_KEY` | 智谱 AI API Key | 使用 AI 功能时 |
| `UPLOAD_PATH` / `UPLOAD_BASE_URL` | 上传目录与访问地址 | 否 |
| `ALIYUN_SMS_ENABLED` / `ALIYUN_ACCESS_KEY_ID` / `ALIYUN_ACCESS_KEY_SECRET` / `ALIYUN_SMS_SIGN_NAME` | 阿里云短信；未开启时验证码输出到后端日志 | 否 |
| `SPRINGDOC_ENABLED` | 是否开启接口文档，默认 `true`，生产环境建议关闭 | 否 |

## 数据库升级

`backend/db/schema.sql` 用于新建数据库；已有的旧版本数据库执行 `backend/db/upgrade_v1.4.sql` 升级到当前结构。

## License

[MIT](LICENSE)
