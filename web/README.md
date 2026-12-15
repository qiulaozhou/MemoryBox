# MemoryBox Web

MemoryBox Web 端，包含用户端与管理后台，基于 React + Vite。

## 技术栈

- React 19、Vite 7
- Ant Design 6
- ECharts（统计图表）
- Axios

## 开发

```bash
npm install
npm run dev
```

访问 `http://localhost:5173`。API 地址默认为 `http://localhost:8081/api/v1`，可在 `web/.env.local` 中通过 `VITE_API_BASE_URL` 修改。

## 脚本

| 命令 | 说明 |
|---|---|
| `npm run dev` | 启动开发服务器 |
| `npm run build` | 构建生产包到 `dist/` |
| `npm run preview` | 本地预览生产包 |
| `npm run lint` | 代码检查 |

## 目录结构

```text
web/src/
├─ pages/        # 页面（含 admin/ 管理后台）
├─ components/   # 布局与通用组件
├─ services/     # 接口请求
├─ lib/          # http 封装、登录态存储等
└─ constants/    # 常量
```
