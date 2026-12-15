import { useEffect, useMemo, useRef, useState } from 'react'
import {
  Alert,
  App,
  Button,
  Card,
  Col,
  DatePicker,
  Divider,
  Form,
  Input,
  Modal,
  Row,
  Select,
  Space,
  Switch,
  Tag,
  Typography,
  Upload,
} from 'antd'
import { PlusOutlined } from '@ant-design/icons'
import dayjs from 'dayjs'
import { MOOD_MAP, MOOD_OPTIONS, WEATHER_OPTIONS } from '../../constants/diary'
import { getErrorMessage } from '../../lib/error'
import { aiService } from '../../services/ai'
import { diaryService } from '../../services/diary'
import { tagService } from '../../services/tag'
import { uploadService } from '../../services/upload'
import { userService } from '../../services/user'

const STYLE_OPTIONS = [
  { value: 'literary', label: '文学散文风' },
  { value: 'casual', label: '自然口语风' },
  { value: 'concise', label: '简洁克制风' },
  { value: 'classical', label: '古典诗意风' },
]

const LEVEL_OPTIONS = [
  { value: 'light', label: '微调' },
  { value: 'moderate', label: '适中' },
  { value: 'heavy', label: '重写' },
]

function normalizeTagName(name) {
  if (!name) {
    return ''
  }
  return String(name).trim().replace(/\s+/g, '')
}

function DiaryEditorPage({ diaryId, onNavigate }) {
  const [form] = Form.useForm()
  const { message } = App.useApp()
  const [loading, setLoading] = useState(Boolean(diaryId))
  const [saving, setSaving] = useState(false)
  const [tags, setTags] = useState([])
  const [newTagName, setNewTagName] = useState('')
  const [imageUrls, setImageUrls] = useState([])
  const [analyzingEmotion, setAnalyzingEmotion] = useState(false)
  const [emotionSuggestion, setEmotionSuggestion] = useState(null)
  const [insightLoading, setInsightLoading] = useState(false)
  const [insightResult, setInsightResult] = useState(null)
  const [polishOpen, setPolishOpen] = useState(false)
  const [polishedOpen, setPolishedOpen] = useState(false)
  const [polishing, setPolishing] = useState(false)
  const [polishStyle, setPolishStyle] = useState('literary')
  const [polishLevel, setPolishLevel] = useState('moderate')
  const [polishResult, setPolishResult] = useState({ original: '', polished: '' })
  const emotionTimerRef = useRef(null)

  const isEdit = useMemo(() => Boolean(diaryId), [diaryId])

  useEffect(() => {
    const init = async () => {
      try {
        const fetchedTags = await tagService.list()
        setTags(Array.isArray(fetchedTags) ? fetchedTags : [])

        if (!diaryId) {
          let defaultPrivate = true
          try {
            const settings = await userService.getSettings()
            if (typeof settings?.defaultPrivate === 'boolean') {
              defaultPrivate = settings.defaultPrivate
            }
          } catch {
            defaultPrivate = true
          }

          form.setFieldsValue({
            diaryDate: dayjs(),
            isPrivate: defaultPrivate,
          })
          return
        }

        const diary = await diaryService.getById(diaryId)
        setImageUrls((diary.images || []).map((item) => item.url))
        form.setFieldsValue({
          title: diary.title,
          content: diary.content,
          diaryDate: diary.diaryDate ? dayjs(diary.diaryDate) : dayjs(),
          mood: diary.mood,
          weather: diary.weather,
          tagIds: (diary.tags || []).map((tag) => tag.id),
          isPrivate: diary.isPrivate,
        })
      } catch (error) {
        message.error(getErrorMessage(error, '加载编辑页失败'))
      } finally {
        setLoading(false)
      }
    }

    init()
  }, [diaryId, form, message])

  useEffect(
    () => () => {
      if (emotionTimerRef.current) {
        clearTimeout(emotionTimerRef.current)
      }
    },
    [],
  )

  const detectEmotion = async (content) => {
    if (!content || content.trim().length < 50) {
      setEmotionSuggestion(null)
      return
    }

    setAnalyzingEmotion(true)
    try {
      const result = await aiService.emotion(content.trim())
      setEmotionSuggestion(result)
    } catch (error) {
      message.error(getErrorMessage(error, '情感识别失败'))
    } finally {
      setAnalyzingEmotion(false)
    }
  }

  const onContentChange = (event) => {
    const content = event?.target?.value || ''
    if (emotionTimerRef.current) {
      clearTimeout(emotionTimerRef.current)
    }
    emotionTimerRef.current = setTimeout(() => {
      detectEmotion(content)
    }, 2000)
  }

  const handleApplyEmotion = () => {
    if (!emotionSuggestion?.mood) {
      return
    }
    form.setFieldValue('mood', emotionSuggestion.mood)
    setEmotionSuggestion(null)
  }

  const handleCreateTag = async () => {
    const value = normalizeTagName(newTagName)
    if (!value) {
      return
    }
    try {
      const created = await tagService.create({ name: value })
      setTags((prev) => [...prev, created])
      const current = form.getFieldValue('tagIds') || []
      form.setFieldValue('tagIds', [...current, created.id])
      setNewTagName('')
      message.success('已创建标签')
    } catch (error) {
      message.error(getErrorMessage(error, '创建标签失败'))
    }
  }

  const handleUpload = async (options) => {
    const { file, onSuccess, onError } = options
    if (imageUrls.length >= 9) {
      message.warning('最多上传 9 张图片')
      onError?.(new Error('max limit'))
      return
    }
    try {
      const uploaded = await uploadService.uploadImage(file)
      setImageUrls((prev) => [...prev, uploaded.url].slice(0, 9))
      onSuccess?.(uploaded)
    } catch (error) {
      message.error(getErrorMessage(error, '上传失败'))
      onError?.(error)
    }
  }

  const removeImage = (targetUrl) => {
    setImageUrls((prev) => prev.filter((url) => url !== targetUrl))
  }

  const openPolish = async () => {
    try {
      await form.validateFields(['content'])
      setPolishOpen(true)
    } catch {
      message.warning('请先输入日记正文')
    }
  }

  const handlePolish = async () => {
    const content = form.getFieldValue('content')
    if (!content || !content.trim()) {
      return
    }
    setPolishing(true)
    try {
      const result = await aiService.polish(content.trim(), polishStyle, polishLevel)
      setPolishResult({
        original: result.original || content,
        polished: result.polished || content,
      })
      setPolishOpen(false)
      setPolishedOpen(true)
    } catch (error) {
      message.error(getErrorMessage(error, '润色失败'))
    } finally {
      setPolishing(false)
    }
  }

  const applyPolished = () => {
    form.setFieldValue('content', polishResult.polished)
    setPolishedOpen(false)
    message.success('已应用润色结果')
  }

  const generateDiaryInsight = async () => {
    const content = (form.getFieldValue('content') || '').trim()
    if (!content) {
      message.warning('请先输入日记正文')
      return
    }

    const selectedTagIds = form.getFieldValue('tagIds') || []
    const existingTagNames = tags
      .filter((tag) => selectedTagIds.includes(tag.id))
      .map((tag) => tag.name)
      .filter(Boolean)

    setInsightLoading(true)
    try {
      const data = await aiService.diaryInsight(content, existingTagNames)
      const summary = String(data?.summary || '').trim()
      const keywords = Array.from(
        new Set(
          (Array.isArray(data?.keywords) ? data.keywords : [])
            .map((item) => normalizeTagName(item))
            .filter(Boolean),
        ),
      ).slice(0, 5)

      setInsightResult({ summary, keywords })
      message.success('已生成一句话摘要和关键词')
    } catch (error) {
      message.error(getErrorMessage(error, '生成失败'))
    } finally {
      setInsightLoading(false)
    }
  }

  const applyInsightSummary = () => {
    const summary = insightResult?.summary?.trim()
    if (!summary) {
      message.warning('暂无可用摘要')
      return
    }
    form.setFieldValue('title', summary.slice(0, 100))
    message.success('已填入标题')
  }

  const applyInsightKeywords = async () => {
    const keywords = Array.from(
      new Set(
        (insightResult?.keywords || [])
          .map((item) => normalizeTagName(item))
          .filter(Boolean),
      ),
    ).slice(0, 5)

    if (keywords.length === 0) {
      message.warning('暂无可加入的关键词')
      return
    }

    const byName = new Map(tags.map((tag) => [normalizeTagName(tag.name), tag]))
    let nextTags = [...tags]
    const selectedIds = new Set(form.getFieldValue('tagIds') || [])

    for (const keyword of keywords) {
      let target = byName.get(keyword)

      if (!target) {
        try {
          target = await tagService.create({ name: keyword })
          if (target?.id) {
            nextTags = [...nextTags, target]
            byName.set(keyword, target)
          }
        } catch {
          try {
            const refreshed = await tagService.list()
            if (Array.isArray(refreshed)) {
              nextTags = refreshed
              refreshed.forEach((tag) => {
                byName.set(normalizeTagName(tag.name), tag)
              })
              target = byName.get(keyword)
            }
          } catch {
            target = null
          }
        }
      }

      if (target?.id) {
        selectedIds.add(target.id)
      }
    }

    setTags(nextTags)
    form.setFieldValue('tagIds', Array.from(selectedIds))
    message.success('关键词已加入标签')
  }

  const saveDiary = async (values) => {
    const payload = {
      title: values.title?.trim() || undefined,
      content: values.content?.trim(),
      diaryDate: values.diaryDate?.format('YYYY-MM-DD'),
      mood: values.mood || undefined,
      weather: values.weather || undefined,
      isPrivate: Boolean(values.isPrivate),
      tagIds: values.tagIds?.length ? values.tagIds : undefined,
      imageUrls: imageUrls.length ? imageUrls : undefined,
    }

    setSaving(true)
    try {
      if (isEdit) {
        await diaryService.update(diaryId, payload)
        message.success('日记已更新')
        onNavigate(`/diary/${diaryId}`, { replace: true })
      } else {
        await diaryService.create(payload)
        message.success('日记已保存')
        onNavigate('/timeline', { replace: true })
      }
    } catch (error) {
      message.error(getErrorMessage(error, '保存失败'))
    } finally {
      setSaving(false)
    }
  }

  if (loading) {
    return (
      <div className="mb-page">
        <Card className="mb-card">
          <Typography.Text type="secondary">加载中...</Typography.Text>
        </Card>
      </div>
    )
  }

  return (
    <div className="mb-page">
      <Card
        className="mb-card"
        title={isEdit ? '编辑日记' : '写日记'}
        extra={
          <Space>
            <Button onClick={() => onNavigate('/timeline')}>返回</Button>
            <Button onClick={openPolish}>✨ AI润色</Button>
          </Space>
        }
      >
        <Form
          form={form}
          layout="vertical"
          requiredMark={false}
          onFinish={saveDiary}
          initialValues={{ isPrivate: true, diaryDate: dayjs() }}
        >
          <Form.Item label="标题" name="title">
            <Input placeholder="标题（可选）" maxLength={100} />
          </Form.Item>

          <Form.Item
            label="正文"
            name="content"
            rules={[{ required: true, message: '请输入正文内容' }]}
          >
            <Input.TextArea
              rows={10}
              placeholder="记录此刻的心情..."
              showCount
              maxLength={5000}
              onChange={onContentChange}
            />
          </Form.Item>

          {emotionSuggestion?.mood ? (
            <Alert
              type="warning"
              showIcon
              style={{ marginBottom: 16 }}
              message="AI 情感识别建议"
              description={
                <Space>
                  <span>{MOOD_MAP[emotionSuggestion.mood]?.emoji || '😊'}</span>
                  <span>{MOOD_MAP[emotionSuggestion.mood]?.label || emotionSuggestion.mood}</span>
                  <span>置信度 {(emotionSuggestion.confidence * 100).toFixed(1)}%</span>
                  <Button size="small" type="primary" onClick={handleApplyEmotion}>
                    应用
                  </Button>
                  <Button size="small" onClick={() => setEmotionSuggestion(null)}>
                    忽略
                  </Button>
                </Space>
              }
            />
          ) : null}

          <Card
            size="small"
            style={{ marginBottom: 16 }}
            title="一句话摘要与关键词"
            extra={
              <Button size="small" type="primary" loading={insightLoading} onClick={generateDiaryInsight}>
                AI 生成
              </Button>
            }
          >
            <Space orientation="vertical" size={10} style={{ width: '100%' }}>
              <Typography.Text type="secondary">
                针对长篇正文自动提炼核心内容，方便回顾和检索。
              </Typography.Text>

              {insightResult?.summary ? (
                <div>
                  <Typography.Text strong>一句话摘要：</Typography.Text>
                  <div className="mb-insight-summary-text">{insightResult.summary}</div>
                </div>
              ) : (
                <Typography.Text type="secondary">点击“AI 生成”后会显示摘要。</Typography.Text>
              )}

              {insightResult?.keywords?.length ? (
                <div>
                  <Typography.Text strong>关键词：</Typography.Text>
                  <div style={{ marginTop: 8 }}>
                    <Space wrap>
                      {insightResult.keywords.map((item) => (
                        <Tag color="gold" key={item}>
                          {item}
                        </Tag>
                      ))}
                    </Space>
                  </div>
                </div>
              ) : null}

              {insightResult ? (
                <Space wrap>
                  <Button onClick={applyInsightSummary}>填入标题</Button>
                  <Button onClick={applyInsightKeywords}>加入标签</Button>
                </Space>
              ) : null}
            </Space>
          </Card>

          <Row gutter={12}>
            <Col xs={24} md={6}>
              <Form.Item label="日期" name="diaryDate">
                <DatePicker style={{ width: '100%' }} />
              </Form.Item>
            </Col>
            <Col xs={24} md={6}>
              <Form.Item label="心情" name="mood">
                <Select
                  allowClear
                  placeholder="选择心情"
                  options={MOOD_OPTIONS.map((item) => ({
                    label: `${item.emoji} ${item.label}`,
                    value: item.value,
                  }))}
                />
              </Form.Item>
            </Col>
            <Col xs={24} md={6}>
              <Form.Item label="天气" name="weather">
                <Select
                  allowClear
                  placeholder="选择天气"
                  options={WEATHER_OPTIONS.map((item) => ({
                    label: `${item.emoji} ${item.label}`,
                    value: item.value,
                  }))}
                />
              </Form.Item>
            </Col>
            <Col xs={24} md={6}>
              <Form.Item label="隐私" name="isPrivate" valuePropName="checked">
                <Switch checkedChildren="私密" unCheckedChildren="公开" />
              </Form.Item>
            </Col>
          </Row>

          <Form.Item label="标签" name="tagIds">
            <Select
              mode="multiple"
              allowClear
              placeholder="选择标签"
              options={tags.map((tag) => ({
                label: `${tag.icon ? `${tag.icon} ` : ''}${tag.name}`,
                value: tag.id,
              }))}
            />
          </Form.Item>

          <Space.Compact style={{ width: '100%', marginBottom: 16 }}>
            <Input
              placeholder="新标签名称"
              value={newTagName}
              onChange={(event) => setNewTagName(event.target.value)}
              onPressEnter={handleCreateTag}
            />
            <Button onClick={handleCreateTag}>创建标签</Button>
          </Space.Compact>

          <Form.Item label="图片（最多9张）">
            <Space orientation="vertical" size={12} style={{ width: '100%' }}>
              <Upload
                accept="image/*"
                showUploadList={false}
                customRequest={handleUpload}
                disabled={imageUrls.length >= 9}
              >
                <Button icon={<PlusOutlined />} disabled={imageUrls.length >= 9}>
                  上传图片
                </Button>
              </Upload>

              {imageUrls.length ? (
                <div className="mb-image-grid">
                  {imageUrls.map((url) => (
                    <div key={url} className="mb-image-item">
                      <img src={url} alt="diary" />
                      <button
                        type="button"
                        className="mb-image-remove"
                        onClick={() => removeImage(url)}
                      >
                        删除
                      </button>
                    </div>
                  ))}
                </div>
              ) : null}
            </Space>
          </Form.Item>

          <Divider />

          <Form.Item shouldUpdate>
            {() => {
              const content = form.getFieldValue('content') || ''
              return (
                <Space align="center" style={{ width: '100%', justifyContent: 'space-between' }}>
                  <Typography.Text type="secondary">
                    字数：{content.trim().length}
                    {analyzingEmotion ? '（AI识别中）' : ''}
                  </Typography.Text>
                  <Button type="primary" htmlType="submit" loading={saving}>
                    {isEdit ? '保存修改' : '保存日记'}
                  </Button>
                </Space>
              )
            }}
          </Form.Item>
        </Form>
      </Card>

      <Modal
        open={polishOpen}
        title="AI 润色"
        onCancel={() => setPolishOpen(false)}
        onOk={handlePolish}
        okText="开始润色"
        confirmLoading={polishing}
      >
        <Space orientation="vertical" size={16} style={{ width: '100%' }}>
          <div>
            <Typography.Text>风格</Typography.Text>
            <Select
              style={{ width: '100%', marginTop: 8 }}
              value={polishStyle}
              onChange={setPolishStyle}
              options={STYLE_OPTIONS}
            />
          </div>
          <div>
            <Typography.Text>程度</Typography.Text>
            <Select
              style={{ width: '100%', marginTop: 8 }}
              value={polishLevel}
              onChange={setPolishLevel}
              options={LEVEL_OPTIONS}
            />
          </div>
        </Space>
      </Modal>

      <Modal
        open={polishedOpen}
        title="润色结果"
        onCancel={() => setPolishedOpen(false)}
        footer={[
          <Button key="regen" onClick={handlePolish} loading={polishing}>
            重新生成
          </Button>,
          <Button key="apply" type="primary" onClick={applyPolished}>
            应用
          </Button>,
        ]}
      >
        <Space orientation="vertical" size={12} style={{ width: '100%' }}>
          <Card size="small" title="原文">
            <Typography.Paragraph style={{ marginBottom: 0 }}>
              {polishResult.original}
            </Typography.Paragraph>
          </Card>
          <Card size="small" title="润色后">
            <Typography.Paragraph style={{ marginBottom: 0 }}>
              {polishResult.polished}
            </Typography.Paragraph>
          </Card>
        </Space>
      </Modal>
    </div>
  )
}

export default DiaryEditorPage
