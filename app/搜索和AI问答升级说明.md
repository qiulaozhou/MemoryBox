# 搜索和AI问答功能升级说明

## ✅ 已完成功能

### 1. **顶部Tab切换**
- ✅ 两个Tab：「🔍 搜索」和「🤖 AI问答」
- ✅ Tab激活状态：文字颜色 #C4872A，下方2px实线
- ✅ 未激活状态：文字颜色 #8A7A6A
- ✅ 两个Tab各自保留独立状态

### 2. **搜索Tab升级**

#### 接口替换
- ✅ 使用新接口 `GET /api/v1/search`
- ✅ 支持参数：`keyword`, `tagIds[]`, `mood`, `startDate`, `endDate`, `page`, `size`
- ✅ 配置了 axios 的 `paramsSerializer` 支持数组参数

#### 关键词高亮
- ✅ 实现了 `HighlightText` 组件
- ✅ 解析后端返回的 `<em>` 标签
- ✅ 高亮文字：颜色 #C4872A，字重 700

#### 心情筛选扩展
- ✅ 从4种扩展为全部10种心情
- ✅ 横向 `ScrollView` 布局
- ✅ 心情顺序：😊快乐 😌平静 🥺感动 😢难过 😤烦躁 🤩兴奋 😴疲惫 🤔思考 😰焦虑 🥰幸福

#### 搜索历史
- ✅ 使用 `AsyncStorage` 存储最近10条
- ✅ 搜索框聚焦且无内容时显示历史
- ✅ 每条历史：🕐 图标 + 关键词 + × 删除按钮
- ✅ 底部「清空历史」按钮
- ✅ 点击历史条目自动搜索

### 3. **AI问答Tab（全新）**

#### 整体布局
- ✅ 顶部：欢迎卡片（仅在无消息时显示）
- ✅ 中间：FlatList 消息列表
- ✅ 底部：固定输入区域（SafeArea适配）

#### 欢迎卡片
- ✅ 📦 图标 + 标题「你好！我是你的记忆助手」
- ✅ 副标题：「可以用自然语言问我关于你的日记」
- ✅ 三条示例问题，点击后直接发送：
  - 「去年我去哪里旅游了？」
  - 「我上次难过是什么时候？」
  - 「我最近写了什么日记？」

#### 消息气泡
- ✅ 用户消息：右对齐，背景 #C4872A，圆角 16 4 16 16，从右滑入动画
- ✅ AI消息：左对齐，背景白色，边框 1px #E8DDD0，圆角 4 16 16 16
- ✅ 思考状态：三个圆点循环 opacity 动画

#### 相关日记引用卡片
- ✅ 显示在AI消息下方
- ✅ 左侧3px琥珀色竖条
- ✅ 显示日期、标题/摘要、心情emoji
- ✅ 点击跳转到日记详情页

#### 底部输入区
- ✅ TextInput 多行输入，maxHeight 80
- ✅ 圆形发送按钮，有内容时背景 #C4872A
- ✅ 无内容时按钮禁用，背景 #E8DDD0
- ✅ SafeAreaInsets 底部适配

#### 发送逻辑
- ✅ 添加用户消息到列表
- ✅ 显示「思考中...」气泡
- ✅ 调用 `POST /api/v1/ai/chat`，传递 message 和最近10条历史
- ✅ 成功后显示AI回复 + 相关日记卡片
- ✅ 失败时显示「网络出错，请重试」
- ✅ 自动滚动到底部

## 📦 需要安装的依赖

在 `app` 目录下运行以下命令：

```bash
# 安装 qs 库（用于序列化 axios 数组参数）
npx expo install qs

# 安装类型定义
npm install --save-dev @types/qs

# 安装 AsyncStorage（用于搜索历史）
npx expo install @react-native-async-storage/async-storage

# 安装 react-native-safe-area-context（如果还没安装）
npx expo install react-native-safe-area-context
```

## 🎨 主题色适配

所有UI元素都使用了指定的主题色：
- **琥珀色**：#C4872A
- **背景色**：#FAF7F2
- **边框色**：#E8DDD0
- **次要文字**：#8A7A6A

## 📝 接口说明

### 搜索接口
```typescript
GET /api/v1/search

参数：
- keyword: string (可选)
- tagIds: number[] (可选，格式：tagIds[]=1&tagIds[]=2)
- mood: string (可选)
- startDate: string (可选)
- endDate: string (可选)
- isFavorited: boolean (可选)
- page: number (默认1)
- size: number (默认20)

返回：
{
  code: 0,
  data: {
    records: SearchResult[],
    total: number
  }
}

SearchResult {
  id: number
  title: string
  content: string
  highlightTitle: string | null  // 高亮后的标题，关键词用<em>包裹
  highlightContent: string | null // 高亮后的内容，关键词用<em>包裹
  diaryDate: string
  mood: string
  tags: Tag[]
  ...
}
```

### AI对话接口
```typescript
POST /api/v1/ai/chat

Body:
{
  message: string          // 用户消息
  history: ChatMessage[]   // 最近10条对话历史
}

ChatMessage {
  role: 'user' | 'assistant'
  content: string
}

返回：
{
  code: 0,
  data: {
    answer: string           // AI回复
    relatedDiaries: RelatedDiary[]  // 相关日记
  }
}

RelatedDiary {
  id: number
  title: string
  diaryDate: string
  mood: string
  snippet: string  // 摘要
}
```

## 🔧 技术实现细节

### 1. axios 数组参数序列化
```typescript
import qs from 'qs';

api.defaults.paramsSerializer = (params) => {
  return qs.stringify(params, { arrayFormat: 'repeat' });
};

// 生成：tagIds[]=1&tagIds[]=2
```

### 2. 高亮文本渲染
```typescript
function HighlightText({ text }: { text: string | null }) {
  // 使用正则 /<em>(.*?)<\/em>/g 解析
  // <em>内的文字用高亮样式，其余普通样式
  // 拼接成一个 Text 组件
}
```

### 3. 搜索历史持久化
```typescript
// 存储
await AsyncStorage.setItem('search_history', JSON.stringify(history));

// 读取
const history = await AsyncStorage.getItem('search_history');
const parsed = history ? JSON.parse(history) : [];
```

### 4. AI消息动画
- **用户消息**：从右滑入 `Animated.timing(translateX: 20→0)`
- **思考气泡**：三个圆点循环 opacity 动画 `Animated.loop`

### 5. 底部安全区适配
```typescript
import { useSafeAreaInsets } from 'react-native-safe-area-context';

const insets = useSafeAreaInsets();

<View style={{ paddingBottom: insets.bottom || 8 }}>
  {/* 输入区域 */}
</View>
```

## 🚀 使用说明

### 搜索功能
1. 在搜索框输入关键词
2. 选择标签、心情、收藏等筛选条件
3. 点击「搜索」按钮或按回车
4. 查看搜索结果，关键词会高亮显示
5. 点击搜索历史快速重新搜索

### AI问答功能
1. 切换到「🤖 AI问答」Tab
2. 点击示例问题或输入自己的问题
3. 等待AI回复
4. 查看相关日记引用，点击跳转详情
5. 继续对话，AI会记住最近10条对话

## ⚠️ 注意事项

1. **搜索历史仅保留最近10条**，自动去重
2. **AI对话历史不持久化**，刷新页面后清空
3. **Tab切换不会清空状态**，两个Tab各自独立
4. **关键词高亮**依赖后端返回的 `<em>` 标签
5. **SafeArea适配**确保输入框不被系统手势条遮挡

## 📱 测试检查清单

### 搜索Tab
- [ ] 搜索框输入和清空
- [ ] 搜索历史显示/隐藏
- [ ] 点击历史条目自动搜索
- [ ] 删除单条历史
- [ ] 清空所有历史
- [ ] 标签筛选（支持多选）
- [ ] 心情筛选（横向滚动）
- [ ] 收藏筛选
- [ ] 搜索结果显示
- [ ] 关键词高亮显示
- [ ] 空结果提示
- [ ] 点击结果跳转详情

### AI问答Tab
- [ ] 欢迎卡片显示
- [ ] 点击示例问题发送
- [ ] 手动输入消息发送
- [ ] 用户消息右对齐，滑入动画
- [ ] AI消息左对齐
- [ ] 思考中动画
- [ ] 相关日记卡片显示
- [ ] 点击日记卡片跳转
- [ ] 多轮对话
- [ ] 自动滚动到底部
- [ ] 网络错误提示
- [ ] 底部安全区适配

## 🎉 升级完成

所有功能已按照原型图和需求完整实现！
