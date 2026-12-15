# Auth 模块更新日志

## 2026-03-01 新增功能

### 🎉 新增接口

1. **POST /api/v1/auth/refresh** - 刷新Access Token
   - 验证refreshToken有效性
   - 从数据库验证token状态
   - 返回新的accessToken

2. **POST /api/v1/auth/logout** - 用户登出
   - 撤销当前用户所有refreshToken
   - 强制客户端清除本地token

3. **POST /api/v1/auth/verify-pin** - 验证隐私锁PIN码
   - 验证4-6位数字PIN码
   - 支持隐私内容二次验证

4. **POST /api/v1/auth/forgot-password** - 忘记密码
   - 发送验证码（待实现邮件/短信服务）

5. **POST /api/v1/auth/reset-password** - 重置密码
   - 通过验证码重置密码
   - 重置后撤销所有token

6. **PUT /api/v1/auth/profile** - 修改个人信息
   - 更新昵称、头像、签名
   - 修改邮箱、手机号（检查唯一性）
   - 修改密码（需要旧密码验证）
   - 设置/修改PIN码
   - 启用/关闭隐私锁

### 📁 新增文件

#### DTO (数据传输对象)
- `RefreshTokenRequest.java` - 刷新token请求
- `VerifyPinRequest.java` - PIN码验证请求
- `VerifyPinResponse.java` - PIN码验证响应
- `ForgotPasswordRequest.java` - 忘记密码请求
- `ResetPasswordRequest.java` - 重置密码请求
- `UpdateProfileRequest.java` - 更新个人信息请求

#### Entity (实体类)
- `RefreshToken.java` - RefreshToken数据库实体

#### Mapper (数据访问层)
- `RefreshTokenMapper.java` - RefreshToken表操作接口

#### Utils (工具类)
- `SecurityUtil.java` - 获取当前登录用户工具类

#### 文档
- `README.md` - 完整的API接口文档

### 🔧 修改文件

#### Service Layer
- `AuthService.java` - 新增6个接口方法声明
- `AuthServiceImpl.java` - 实现所有新增方法
  - 集成refreshToken数据库管理
  - 实现PIN码验证逻辑
  - 实现密码重置流程
  - 实现个人信息更新（包含密码修改、PIN码设置）

#### Controller Layer
- `AuthController.java` - 新增6个RESTful接口端点
  - 使用`SecurityUtil`获取当前用户ID
  - 统一错误处理和响应格式

#### Security Config
- `SecurityConfig.java` - 更新白名单
  - 新增 `/forgot-password` 和 `/reset-password` 到白名单

### 🔐 安全特性

1. **Token 管理**
   - RefreshToken 持久化到数据库
   - 记录设备信息（IP、User-Agent、设备类型）
   - 支持token撤销和过期管理
   - 密码修改后自动撤销所有token

2. **PIN 码功能**
   - BCrypt 加密存储
   - 支持4-6位数字
   - 可独立启用/禁用隐私锁

3. **密码策略**
   - 6-20位，必须包含字母和数字
   - BCrypt 加密（强度12）
   - 修改密码需要验证旧密码

### ⚠️ 待实现功能

1. **验证码服务**
   - 需要集成邮件服务（如阿里云邮件推送、SendGrid）
   - 需要集成短信服务（如阿里云短信、腾讯云短信）
   - 需要 Redis 存储验证码（有效期5分钟）

2. **Token 管理优化**
   - 设备列表查询接口
   - 单设备登出功能
   - 定时清理过期token

3. **安全增强**
   - 登录失败次数限制（防暴力破解）
   - IP 黑名单机制
   - 图形验证码

### 📊 数据库变更

使用现有的 `refresh_tokens` 表（已在SQL中定义）：
```sql
CREATE TABLE `refresh_tokens` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `user_id` BIGINT NOT NULL,
  `token_hash` VARCHAR(64) NOT NULL,
  `device_name` VARCHAR(100) DEFAULT NULL,
  `device_type` VARCHAR(20) DEFAULT NULL,
  `ip_address` VARCHAR(45) DEFAULT NULL,
  `user_agent` VARCHAR(500) DEFAULT NULL,
  `is_revoked` TINYINT(1) NOT NULL DEFAULT 0,
  `expire_at` DATETIME NOT NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `last_used_at` DATETIME DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_token_hash` (`token_hash`),
  KEY `idx_user_id` (`user_id`),
  CONSTRAINT `fk_tokens_user` FOREIGN KEY (`user_id`)
    REFERENCES `users` (`id`) ON DELETE CASCADE
);
```

### 🧪 测试建议

1. **注册登录流程**
   - 测试邮箱注册
   - 测试手机号注册
   - 测试登录返回双token

2. **Token 刷新流程**
   - 测试正常刷新
   - 测试过期token刷新（应失败）
   - 测试已撤销token刷新（应失败）

3. **PIN 码功能**
   - 测试设置PIN码
   - 测试验证正确/错误PIN
   - 测试未设置PIN时验证

4. **登出流程**
   - 测试登出后token失效
   - 测试多设备登出

5. **个人信息修改**
   - 测试修改基本信息
   - 测试修改密码
   - 测试邮箱/手机号唯一性检查

### 📝 配置要求

确保 `application.yml` 中配置了JWT参数：
```yaml
jwt:
  secret: your-256-bit-secret-key-here-minimum-32-characters
  access-token-expiration: 7200      # Access Token 有效期（秒），建议2小时
  refresh-token-expiration: 2592000  # Refresh Token 有效期（秒），建议30天
```

### 🎯 使用方式

详细的API使用文档请参考：
`backend/src/main/java/com/memorybox/module/auth/README.md`
