# MemoryBox App

MemoryBox 移动端，基于 React Native + Expo。

## 技术栈

- React Native 0.81、Expo SDK 54、TypeScript
- Expo Router（文件系统路由）
- Zustand（状态管理），expo-secure-store（登录凭证存储）
- Axios

## 开发

```bash
npm install
cp .env.example .env   # 按运行环境修改 EXPO_PUBLIC_API_BASE_URL
npm start
```

`EXPO_PUBLIC_API_BASE_URL` 参考值：

| 运行环境 | 地址 |
|---|---|
| Android 模拟器 | `http://10.0.2.2:8081/api/v1` |
| iOS 模拟器 | `http://localhost:8081/api/v1` |
| 真机 | `http://<电脑局域网IP>:8081/api/v1` |

修改 `.env` 后需重启 `npm start` 才会生效。

## 脚本

| 命令 | 说明 |
|---|---|
| `npm start` | 启动 Expo 开发服务器 |
| `npm run android` / `npm run ios` | 构建并运行到模拟器或真机 |
| `npm run web` | 在浏览器中运行 |
| `npm run lint` | 代码检查 |

## 目录结构

```text
app/
├─ app/          # 页面路由（Expo Router）
├─ components/   # 通用组件
├─ services/     # 接口请求
├─ store/        # Zustand 状态
├─ types/        # 类型定义
├─ constants/    # 主题色、常量
├─ lib/ utils/   # 工具函数
└─ assets/       # 图片等静态资源
```
