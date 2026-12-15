# 快速开始：导出 + AI 模块

## 🚀 5分钟快速启动

### 1. 创建数据库表（必须）
```bash
mysql -u root -p memory_box < backend/AI模块建表SQL.sql
```

### 2. 配置 AI API Key（可选）

编辑 `backend/src/main/resources/application.yml`：

```yaml
ai:
  base-url: https://api.openai.com/v1
  api-key: sk-your-api-key-here    # 替换为真实Key
  model: gpt-4o-mini
  timeout: 30
```

> **注意**：如果暂时没有API Key，可以先跳过，导出功能不受影响，AI功能会返回友好提示。

### 3. 重启后端服务
```bash
cd backend
mvn spring-boot:run
```

### 4. 测试导出功能（无需AI Key）

```bash
# 导出TXT
curl -X GET "http://localhost:8080/api/v1/export/txt" \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -o my-diaries.txt

# 导出PDF
curl -X GET "http://localhost:8080/api/v1/export/pdf" \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -o my-diaries.pdf
```

### 5. 测试AI功能（需要AI Key）

```bash
# AI润色
curl -X POST "http://localhost:8080/api/v1/ai/polish" \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "content": "今天天气很好，我去公园散步了",
    "style": "literary",
    "level": "moderate"
  }'
```

---

## 📝 接口速查表

### 导出模块
| 接口 | 方法 | 说明 |
|------|------|------|
| `/api/v1/export/txt` | GET | 导出为TXT |
| `/api/v1/export/pdf` | GET | 导出为PDF |

**可选参数**：`startDate`、`endDate`（yyyy-MM-dd格式）

### AI模块
| 接口 | 方法 | 说明 |
|------|------|------|
| `/api/v1/ai/polish` | POST | AI润色 |
| `/api/v1/ai/emotion` | POST | 情感识别 |
| `/api/v1/ai/tag-suggest` | POST | 智能标签推荐 |
| `/api/v1/ai/summary` | POST | 周期时光总结 |
| `/api/v1/ai/chat` | POST | AI对话检索 |

---

## 🔧 常见问题

### Q1: PDF中文显示乱码？
**A**: 确保 `itext-asian` 依赖已正确添加到 `pom.xml`，重新构建项目。

### Q2: AI接口返回 50002 错误？
**A**: 检查 `application.yml` 中的 `ai.api-key` 是否正确配置。

### Q3: 导出的PDF文件很大？
**A**: 这是正常的，iText5 生成的PDF包含完整字体信息。如需优化，可以考虑使用外部字体文件。

### Q4: AI响应很慢？
**A**: 
- 首次请求需要调用AI API，通常5-15秒
- 相同内容第二次请求会使用缓存，< 100ms
- 可以调整 `ai.timeout` 参数

### Q5: 如何使用国内AI模型？
**A**: 修改 `application.yml`：

```yaml
# 智谱GLM
ai:
  base-url: https://open.bigmodel.cn/api/paas/v4
  api-key: your-zhipu-key
  model: glm-4-flash

# 通义千问
ai:
  base-url: https://dashscope.aliyuncs.com/compatible-mode/v1
  api-key: your-aliyun-key
  model: qwen-turbo
```

---

## 📊 功能特性

### 导出模块
✅ 支持 TXT 和 PDF 两种格式  
✅ 按日期范围导出  
✅ PDF 支持中文，排版美观  
✅ 包含日记的所有元信息（心情、天气、标签等）  
✅ 直接下载，无需额外处理  

### AI模块
✅ **AI润色**：4种风格 × 3种程度 = 12种组合  
✅ **情感识别**：支持10种情绪  
✅ **标签推荐**：从已有标签推荐 + 建议新标签  
✅ **时光总结**：周/月/年总结，包含叙事、关键事件、心情分布  
✅ **对话检索**：自然语言查询日记，支持多轮对话  
✅ **智能缓存**：相同请求自动使用缓存，节省API费用  

---

## 🎯 使用建议

### 导出场景
- **备份日记**：定期导出全部日记为PDF保存
- **打印纪念**：导出特定时期的日记打印成册
- **分享回忆**：导出某次旅行的日记分享给朋友

### AI场景
- **写作辅助**：草稿润色 → 情感识别 → 标签推荐 → 保存
- **回顾总结**：每周/月生成时光总结
- **记忆检索**：通过对话快速找到某个事件的日记
- **情感分析**：了解自己的心情变化趋势

---

## 📚 详细文档

完整测试文档请查看：`backend/导出和AI模块测试文档.md`

包含：
- 所有接口的详细测试场景
- 请求/响应示例
- 错误处理测试
- 性能测试指南
- 数据库验证SQL

---

## 🎉 开始使用

现在你可以：

1. ✅ 导出你的日记为精美PDF
2. ✅ 使用AI润色提升文字质量
3. ✅ 让AI帮你识别情感和推荐标签
4. ✅ 生成周/月/年的时光总结
5. ✅ 与AI对话，检索你的记忆

祝你使用愉快！📝✨
