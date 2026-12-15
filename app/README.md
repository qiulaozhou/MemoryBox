# 记忆盒子 · Memory Box

React Native + Expo 移动端应用

## 📱 技术栈

- **框架**: React Native 0.81.5 + Expo SDK 54
- **路由**: Expo Router 6.0（基于文件系统的路由）
- **状态管理**: Zustand 5.0
- **持久化**: React Native MMKV 3.1（高性能键值存储）
- **UI组件**: React Native Paper 5.13
- **HTTP客户端**: Axios 1.7
- **TypeScript**: 5.9

## 🎨 设计风格

- **主题**: 温暖复古风格
- **色彩**: 琥珀金 (#C4872A) + 羊皮纸色调
- **字体**: 
  - 标题: Playfair Display (衬线体，斜体)
  - 正文: Noto Sans SC
  - 日记内容: Noto Serif SC

## 🚀 快速开始

### 1. 安装依赖

```bash
cd app
npm install
```

### 2. 配置后端地址

编辑 `services/api.ts`，修改 API_BASE_URL：

```typescript
const API_BASE_URL = __DEV__ 
  ? 'http://YOUR_IP:8080/api/v1'  // 开发环境（替换为你的电脑IP）
  : 'https://api.memorybox.com/api/v1'; // 生产环境
```

**注意**: 
- Android模拟器使用 `10.0.2.2:8080`
- iOS模拟器使用 `localhost:8080`
- 真机调试使用局域网IP（如 `192.168.1.100:8080`）

### 3. 启动项目

```bash
# 启动开发服务器
npm start

# 在Android模拟器运行
npm run android

# 在iOS模拟器运行（仅macOS）
npm run ios

# 在浏览器运行
npm run web
```

## 📁 项目结构

```
app/
├── app/                    # 路由页面（Expo Router）
│   ├── index.tsx          # 启动页
│   ├── auth/              # 认证相关页面
│   │   ├── login.tsx      # 登录/注册页
│   │   └── forgot-password.tsx
│   ├── pin-lock.tsx       # 隐私锁屏页
│   └── (tabs)/            # Tab导航组
│       ├── index.tsx      # 时间线首页
│       ├── search.tsx     # 搜索页
│       ├── add.tsx        # 写日记页
│       ├── memory.tsx     # 回忆页
│       └── profile.tsx    # 个人中心
├── store/                 # Zustand状态管理
│   └── auth.store.ts      # 认证状态
├── services/              # API服务层
│   ├── api.ts            # Axios配置
│   └── auth.service.ts    # 认证API
├── constants/             # 常量配置
│   ├── colors.ts         # 颜色主题
│   └── typography.ts      # 字体配置
└── components/            # 可复用组件
```

## 🔐 已实现功能

### ✅ 启动页 (01)
- 深色渐变背景
- Logo动画效果
- 自动检测登录状态
- 路由跳转逻辑

### ✅ 登录/注册页 (02)
- Tab切换（登录/注册）
- 邮箱或手机号登录
- 表单验证
- 第三方登录入口（占位）
- 忘记密码入口

### ✅ 隐私锁屏页 (12)
- 数字PIN码输入（4-6位）
- 键盘布局
- 生物识别支持（Face ID/Touch ID/指纹）
- PIN码验证

### ✅ 基础架构
- JWT Token管理（自动刷新）
- MMKV持久化存储
- 请求拦截器（自动添加Token）
- 响应拦截器（401自动刷新Token）
- 统一错误处理

## 🔧 API接口对接

当前已对接后端接口：

- `POST /api/v1/auth/register` - 用户注册
- `POST /api/v1/auth/login` - 用户登录
- `POST /api/v1/auth/refresh` - 刷新Token
- `POST /api/v1/auth/logout` - 登出
- `POST /api/v1/auth/verify-pin` - 验证PIN码
- `POST /api/v1/auth/forgot-password` - 忘记密码（待后端完善）
- `PUT /api/v1/auth/profile` - 修改个人信息

## 📝 待开发功能

### 核心功能
- [ ] 时间线页面（日记列表）
- [ ] 写日记页面（富文本编辑器）
- [ ] 日记详情页
- [ ] 搜索功能
- [ ] 标签管理
- [ ] 回忆提醒（那年今日）
- [ ] 数据统计页面

### AI功能
- [ ] AI润色
- [ ] AI情感识别
- [ ] AI智能标签
- [ ] AI周期总结
- [ ] AI对话回忆

### 其他
- [ ] 图片上传
- [ ] 位置服务
- [ ] 天气集成
- [ ] 云端备份
- [ ] 数据导出

## 🐛 调试技巧

### 查看API请求

在 `services/api.ts` 中添加请求日志：

```typescript
api.interceptors.request.use(config => {
  console.log('Request:', config.method?.toUpperCase(), config.url);
  return config;
});
```

### 查看状态变化

在组件中监听store变化：

```typescript
import { useAuthStore } from '@/store/auth.store';

const { user, isAuthenticated } = useAuthStore();
console.log('Auth state:', { user, isAuthenticated });
```

### 清除持久化数据

```typescript
import { MMKV } from 'react-native-mmkv';

const storage = new MMKV();
storage.clearAll(); // 清除所有数据
```

## 📚 参考文档

- [Expo官方文档](https://docs.expo.dev/)
- [Expo Router](https://docs.expo.dev/router/introduction/)
- [React Native Paper](https://reactnativepaper.com/)
- [Zustand](https://docs.pmnd.rs/zustand/)
- [Axios](https://axios-http.com/)

## 🎯 下一步

1. 启动后端服务：`cd backend && mvn spring-boot:run`
2. 在模拟器或真机上测试登录功能
3. 开发时间线页面和日记编辑功能

---

**开发者**: qiulaozhou  
**项目**: 记忆盒子 · Memory Box  
**日期**: 2026-03-01
