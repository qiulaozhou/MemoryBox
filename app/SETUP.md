# 🚀 记忆盒子移动端 - 安装与运行指南

## 📋 前置要求

### 必需软件

1. **Node.js** (v18+)
   - 下载: https://nodejs.org/

2. **开发工具**（选一种）
   - Android Studio (Android开发)
   - Xcode (iOS开发，仅macOS)

3. **Expo CLI**
   ```bash
   npm install -g expo-cli
   ```

## 📦 安装步骤

### 1. 安装项目依赖

```bash
cd Memory-Box/app
npm install
```

**可能遇到的问题**:
- 如果安装失败，尝试清除缓存: `npm cache clean --force`
- 删除 `node_modules` 和 `package-lock.json`，重新安装

### 2. 配置后端地址

编辑 `services/api.ts` 文件：

```typescript
const API_BASE_URL = __DEV__ 
  ? 'http://YOUR_IP:8080/api/v1'  // 修改这里
  : 'https://api.memorybox.com/api/v1';
```

**不同环境的配置**:

| 环境 | 地址 | 说明 |
|------|------|------|
| Android模拟器 | `http://10.0.2.2:8080/api/v1` | 模拟器专用地址 |
| iOS模拟器 | `http://localhost:8080/api/v1` | 本机地址 |
| 真机调试 | `http://192.168.1.100:8080/api/v1` | 替换为你的电脑IP |

**查看电脑IP**:
- Windows: 在CMD运行 `ipconfig`，查看 `IPv4 地址`
- Mac/Linux: 运行 `ifconfig` 或 `ip addr`

### 3. 启动后端服务

```bash
cd Memory-Box/backend
mvn spring-boot:run
```

确认后端启动成功后（端口8080），继续下一步。

### 4. 启动移动端

```bash
cd Memory-Box/app
npm start
```

这会启动 Expo开发服务器，显示二维码和选项：

```
› Press a │ open Android
› Press i │ open iOS simulator
› Press w │ open web

› Press r │ reload app
› Press m │ toggle menu
› Press ? │ show all commands
```

## 📱 在设备上运行

### 方式1: 模拟器

#### Android模拟器
```bash
npm run android
```

**首次运行**:
1. 打开 Android Studio
2. Tools → AVD Manager
3. 创建新的虚拟设备（推荐 Pixel 5）
4. 启动虚拟设备

#### iOS模拟器（仅macOS）
```bash
npm run ios
```

### 方式2: 真机调试

1. **安装 Expo Go**
   - Android: [Google Play](https://play.google.com/store/apps/details?id=host.exp.exponent)
   - iOS: [App Store](https://apps.apple.com/app/expo-go/id982107779)

2. **连接到同一WiFi**
   - 确保手机和电脑在同一局域网

3. **扫描二维码**
   - Android: 使用 Expo Go 扫描
   - iOS: 使用相机扫描

## 🐛 常见问题

### 1. 无法连接后端

**症状**: 登录时显示"网络错误"或"无法连接"

**解决方案**:
```bash
# 1. 检查后端是否启动
curl http://localhost:8080/api/v1/auth/login

# 2. 检查防火墙
# Windows: 允许Java通过防火墙
# Mac: 系统偏好设置 → 安全性与隐私 → 防火墙

# 3. 使用正确的IP地址
# 真机必须使用局域网IP，不能用localhost
```

### 2. Metro bundler错误

**症状**: "Unable to resolve module"

**解决方案**:
```bash
# 清除缓存
npm start -- --clear

# 或者
expo start -c
```

### 3. Android模拟器启动慢

**解决方案**:
- 在AVD Manager中启用硬件加速（Intel HAXM/AMD Hypervisor）
- 分配更多RAM（推荐4GB+）
- 使用Pixel 5或更新的设备模型

### 4. iOS模拟器找不到

**症状**: "No simulators found"

**解决方案**:
```bash
# 安装Xcode Command Line Tools
xcode-select --install

# 列出可用模拟器
xcrun simctl list devices
```

### 5. 依赖安装失败

**症状**: "npm ERR! code ERESOLVE"

**解决方案**:
```bash
# 使用 --legacy-peer-deps
npm install --legacy-peer-deps

# 或使用 --force
npm install --force
```

## 🔄 开发工作流

### 日常开发

1. 启动后端（一次）
   ```bash
   cd backend
   mvn spring-boot:run
   ```

2. 启动前端（每次开发）
   ```bash
   cd app
   npm start
   ```

3. 热重载
   - 保存文件后自动刷新
   - 按 `r` 手动重载

### 调试

#### 查看日志
- 在终端查看Expo输出
- 摇晃设备打开开发菜单
- 选择"Debug Remote JS"

#### React DevTools
```bash
npm install -g react-devtools
react-devtools
```

#### 查看网络请求

在 `services/api.ts` 添加日志：
```typescript
api.interceptors.request.use(config => {
  console.log('📤', config.method, config.url, config.data);
  return config;
});

api.interceptors.response.use(response => {
  console.log('📥', response.config.url, response.data);
  return response;
});
```

## 📚 有用的命令

```bash
# 清除缓存并重启
npm start -- --clear

# 仅运行Android
npm run android

# 仅运行iOS
npm run ios

# 在浏览器运行
npm run web

# 检查代码风格
npm run lint

# 构建生产版本
eas build --platform android
eas build --platform ios
```

## 🎯 测试账号

开发测试可使用以下账号：

```
邮箱: test@memorybox.com
密码: Test123456
```

或者注册新账号进行测试。

## 📞 获取帮助

遇到问题？

1. 查看 [README.md](./README.md)
2. 查看 [Expo文档](https://docs.expo.dev/)
3. 查看终端错误日志
4. 在开发菜单查看"Show Performance Monitor"

---

**准备好了吗？**

```bash
npm start
```

然后按 `a`（Android）或 `i`（iOS）开始开发！🚀
