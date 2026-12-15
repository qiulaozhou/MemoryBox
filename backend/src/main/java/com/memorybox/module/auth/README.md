# 用户认证与账号管理模块 API 文档

## 概述
本模块提供用户注册、登录、Token刷新、登出、PIN码验证、密码找回和个人信息管理等功能。

## API 接口列表

### 1. 用户注册
**接口**: `POST /api/v1/auth/register`  
**认证**: 无需  
**请求体**:
```json
{
  "email": "user@example.com",     // 邮箱（与phone二选一）
  "phone": "13800138000",           // 手机号（与email二选一）
  "password": "Password123",        // 密码（6-20位，包含字母和数字）
  "nickname": "用户昵称"             // 可选，默认"记录者"
}
```
**响应**:
```json
{
  "code": 200,
  "message": "success",
  "data": {
    "accessToken": "eyJhbGc...",
    "refreshToken": "eyJhbGc...",
    "userId": 1,
    "nickname": "用户昵称",
    "avatarUrl": null
  }
}
```

---

### 2. 用户登录
**接口**: `POST /api/v1/auth/login`  
**认证**: 无需  
**请求体**:
```json
{
  "account": "user@example.com",    // 邮箱或手机号
  "password": "Password123"
}
```
**响应**: 同注册接口

**说明**: 
- 登录成功后会将 refreshToken 存储到数据库的 `refresh_tokens` 表
- 记录登录设备信息（IP、User-Agent、设备类型等）

---

### 3. 刷新 Access Token
**接口**: `POST /api/v1/auth/refresh`  
**认证**: 无需（使用refreshToken）  
**请求体**:
```json
{
  "refreshToken": "eyJhbGc..."
}
```
**响应**:
```json
{
  "code": 200,
  "message": "success",
  "data": {
    "accessToken": "eyJhbGc...",     // 新的accessToken
    "refreshToken": "eyJhbGc...",    // 原refreshToken保持不变
    "userId": 1,
    "nickname": "用户昵称",
    "avatarUrl": null
  }
}
```

**说明**:
- 验证 refreshToken 的有效性（签名、过期时间、是否被撤销）
- 更新数据库中该 token 的最后使用时间

---

### 4. 登出
**接口**: `POST /api/v1/auth/logout`  
**认证**: JWT (需要 Authorization header)  
**请求头**:
```
Authorization: Bearer {accessToken}
```
**响应**:
```json
{
  "code": 200,
  "message": "登出成功",
  "data": null
}
```

**说明**:
- 撤销当前用户所有未过期的 refreshToken（设置 `is_revoked=true`）
- 前端需要清除本地存储的 token

---

### 5. 验证隐私锁 PIN 码
**接口**: `POST /api/v1/auth/verify-pin`  
**认证**: JWT  
**请求头**:
```
Authorization: Bearer {accessToken}
```
**请求体**:
```json
{
  "pin": "123456"    // 4-6位数字
}
```
**响应**:
```json
{
  "code": 200,
  "message": "success",
  "data": {
    "verified": true,
    "message": "验证成功"
  }
}
```

**可能的响应消息**:
- `"验证成功"` - PIN码正确
- `"PIN码错误"` - PIN码不匹配
- `"未启用隐私锁"` - 用户未开启隐私锁功能
- `"未设置PIN码"` - 用户已启用隐私锁但未设置PIN

---

### 6. 忘记密码
**接口**: `POST /api/v1/auth/forgot-password`  
**认证**: 无需  
**请求体**:
```json
{
  "account": "user@example.com"    // 邮箱或手机号
}
```
**响应**:
```json
{
  "code": 200,
  "message": "验证码已发送，请查收",
  "data": null
}
```

**说明**:
- **当前状态**: 待实现（需要集成邮件或短信服务）
- 功能流程：
  1. 验证账号是否存在
  2. 生成6位随机验证码
  3. 存储到 Redis（有效期5分钟）
  4. 发送到用户邮箱或手机

---

### 7. 重置密码
**接口**: `POST /api/v1/auth/reset-password`  
**认证**: 无需（通过验证码验证）  
**请求体**:
```json
{
  "account": "user@example.com",
  "verifyCode": "123456",          // 从邮箱或短信获取的验证码
  "newPassword": "NewPass123"
}
```
**响应**:
```json
{
  "code": 200,
  "message": "密码重置成功",
  "data": null
}
```

**说明**:
- 验证码校验待实现（需要 Redis）
- 密码重置成功后，撤销该用户所有 refreshToken，强制重新登录

---

### 8. 修改个人信息
**接口**: `PUT /api/v1/auth/profile`  
**认证**: JWT  
**请求头**:
```
Authorization: Bearer {accessToken}
```
**请求体** (所有字段均为可选):
```json
{
  "nickname": "新昵称",
  "avatarUrl": "https://example.com/avatar.jpg",
  "bio": "个人签名",
  "email": "newemail@example.com",
  "phone": "13900139000",
  "oldPassword": "OldPass123",     // 修改密码时必填
  "newPassword": "NewPass123",     // 修改密码时必填
  "privacyLock": true,             // 是否启用隐私锁
  "pin": "654321"                  // 设置或修改PIN码（4-6位数字）
}
```
**响应**:
```json
{
  "code": 200,
  "message": "个人信息更新成功",
  "data": null
}
```

**说明**:
- 修改邮箱/手机号时会检查唯一性
- 修改密码需提供旧密码验证
- 修改密码后撤销所有 refreshToken
- 设置 PIN 码时自动启用隐私锁
- PIN 码必须为4-6位数字

---

## 数据模型

### User 表 (`users`)
| 字段 | 类型 | 说明 |
|------|------|------|
| id | BIGINT | 用户ID |
| email | VARCHAR(100) | 邮箱（唯一） |
| phone | VARCHAR(20) | 手机号（唯一） |
| password_hash | VARCHAR(255) | BCrypt加密密码 |
| nickname | VARCHAR(50) | 昵称 |
| avatar_url | VARCHAR(500) | 头像URL |
| bio | VARCHAR(200) | 个人签名 |
| privacy_lock | TINYINT(1) | 是否启用隐私锁 |
| pin_hash | VARCHAR(255) | PIN码 BCrypt哈希 |
| status | TINYINT(1) | 账号状态 1正常 0禁用 |

### RefreshToken 表 (`refresh_tokens`)
| 字段 | 类型 | 说明 |
|------|------|------|
| id | BIGINT | 主键 |
| user_id | BIGINT | 用户ID |
| token_hash | VARCHAR(64) | Token的MD5哈希 |
| device_name | VARCHAR(100) | 设备名称 |
| device_type | VARCHAR(20) | 设备类型 mobile/web/desktop |
| ip_address | VARCHAR(45) | 登录IP |
| user_agent | VARCHAR(500) | User-Agent |
| is_revoked | TINYINT(1) | 是否已撤销 |
| expire_at | DATETIME | 过期时间 |
| last_used_at | DATETIME | 最后使用时间 |

---

## 安全配置

### 白名单接口（无需认证）
- `/api/v1/auth/register` - 注册
- `/api/v1/auth/login` - 登录
- `/api/v1/auth/refresh` - 刷新token
- `/api/v1/auth/forgot-password` - 忘记密码
- `/api/v1/auth/reset-password` - 重置密码

### JWT 配置
- **Access Token**: 短期有效（建议2小时）
- **Refresh Token**: 长期有效（建议30天）
- 通过 `application.yml` 中的 `jwt.access-token-expiration` 和 `jwt.refresh-token-expiration` 配置

### 密码策略
- 长度: 6-20位
- 复杂度: 必须包含字母和数字
- 存储: BCrypt加密（强度12）

### PIN 码策略
- 格式: 4-6位纯数字
- 存储: BCrypt加密
- 用途: 隐私内容二次验证

---

## 待实现功能

1. **验证码服务**
   - 邮件验证码发送
   - 短信验证码发送
   - Redis 缓存验证码

2. **Token 管理优化**
   - 设备管理（查看所有登录设备）
   - 单设备登出（撤销指定设备的token）
   - Token 自动清理（定时删除过期token）

3. **安全增强**
   - 登录失败次数限制
   - IP 黑名单
   - 验证码图形验证

---

## 使用示例

### 完整登录流程
```javascript
// 1. 登录
const loginRes = await fetch('/api/v1/auth/login', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    account: 'user@example.com',
    password: 'Password123'
  })
});
const { accessToken, refreshToken } = await loginRes.json();

// 2. 使用 accessToken 访问受保护接口
const dataRes = await fetch('/api/v1/diaries', {
  headers: { 'Authorization': `Bearer ${accessToken}` }
});

// 3. accessToken 过期时，使用 refreshToken 刷新
const refreshRes = await fetch('/api/v1/auth/refresh', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ refreshToken })
});
const { accessToken: newAccessToken } = await refreshRes.json();

// 4. 登出
await fetch('/api/v1/auth/logout', {
  method: 'POST',
  headers: { 'Authorization': `Bearer ${accessToken}` }
});
```

---

## 错误处理

所有接口遵循统一的错误响应格式：
```json
{
  "code": 400,
  "message": "具体错误信息",
  "data": null
}
```

常见错误码：
- `400` - 请求参数错误
- `401` - 未认证或Token失效
- `403` - 无权限
- `500` - 服务器内部错误
