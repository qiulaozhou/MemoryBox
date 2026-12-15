import { useEffect, useMemo, useState } from 'react'
import {
  App,
  Button,
  Card,
  DatePicker,
  Empty,
  Input,
  List,
  Pagination,
  Space,
  Spin,
  Tabs,
  Tag,
  Typography,
} from 'antd'
import { FilterOutlined, SendOutlined } from '@ant-design/icons'
import { MOOD_MAP, MOOD_OPTIONS } from '../../constants/diary'
import { getErrorMessage } from '../../lib/error'
import { aiService } from '../../services/ai'
import { searchService } from '../../services/search'
import { tagService } from '../../services/tag'

const { RangePicker } = DatePicker
const HISTORY_KEY = 'search_history'

function HighlightText({ text }) {
  const value = text || '-'
  const regex = /<em>(.*?)<\/em>/g
  const parts = []
  let start = 0
  let match
  let key = 0

  while ((match = regex.exec(value)) !== null) {
    if (match.index > start) {
      parts.push(<span key={`text-${key++}`}>{value.slice(start, match.index)}</span>)
    }
    parts.push(
      <strong key={`hit-${key++}`} style={{ color: '#c4872a' }}>
        {match[1]}
      </strong>,
    )
    start = match.index + match[0].length
  }
  if (start < value.length) {
    parts.push(<span key={`text-${key++}`}>{value.slice(start)}</span>)
  }

  return <>{parts}</>
}

function SearchPage({ onNavigate }) {
  const { message } = App.useApp()
  const [activeTab, setActiveTab] = useState('search')

  const [keyword, setKeyword] = useState('')
  const [showFilters, setShowFilters] = useState(false)
  const [showHistory, setShowHistory] = useState(false)
  const [history, setHistory] = useState([])
  const [tags, setTags] = useState([])
  const [selectedTagIds, setSelectedTagIds] = useState([])
  const [selectedMood, setSelectedMood] = useState(null)
  const [dateRange, setDateRange] = useState(null)

  const [searched, setSearched] = useState(false)
  const [searching, setSearching] = useState(false)
  const [results, setResults] = useState([])
  const [page, setPage] = useState(1)
  const [size, setSize] = useState(20)
  const [total, setTotal] = useState(0)

  const [aiInput, setAiInput] = useState('')
  const [aiSending, setAiSending] = useState(false)
  const [aiMessages, setAiMessages] = useState([])

  useEffect(() => {
    const boot = async () => {
      try {
        const tagData = await tagService.list()
        setTags(Array.isArray(tagData) ? tagData : [])
      } catch {
        setTags([])
      }

      const raw = localStorage.getItem(HISTORY_KEY)
      if (!raw) return
      try {
        const parsed = JSON.parse(raw)
        if (Array.isArray(parsed)) {
          setHistory(parsed)
        }
      } catch {
        setHistory([])
      }
    }
    boot()
  }, [])

  const hasFilter = useMemo(
    () =>
      selectedTagIds.length > 0 ||
      Boolean(selectedMood) ||
      (Array.isArray(dateRange) && dateRange.length === 2),
    [dateRange, selectedMood, selectedTagIds.length],
  )

  const persistHistory = (items) => {
    setHistory(items)
    localStorage.setItem(HISTORY_KEY, JSON.stringify(items))
  }

  const saveHistory = (query) => {
    const text = query.trim()
    if (!text) return
    const next = [text, ...history.filter((item) => item !== text)].slice(0, 10)
    persistHistory(next)
  }

  const removeHistory = (query) => {
    persistHistory(history.filter((item) => item !== query))
  }

  const clearHistory = () => {
    persistHistory([])
  }

  const runSearch = async ({ nextPage = 1, keepPageSize = size, keywordOverride } = {}) => {
    const text =
      typeof keywordOverride === 'string' ? keywordOverride.trim() : keyword.trim()

    if (!text && !hasFilter) {
      setSearched(true)
      setResults([])
      setTotal(0)
      return
    }

    setSearching(true)
    try {
      if (text) saveHistory(text)
      const data = await searchService.search({
        keyword: text || undefined,
        tagIds: selectedTagIds.length ? selectedTagIds : undefined,
        mood: selectedMood || undefined,
        startDate: dateRange?.[0]?.format('YYYY-MM-DD'),
        endDate: dateRange?.[1]?.format('YYYY-MM-DD'),
        page: nextPage,
        size: keepPageSize,
      })
      setResults(data?.records || [])
      setPage(data?.current || nextPage)
      setSize(data?.size || keepPageSize)
      setTotal(data?.total || 0)
      setSearched(true)
    } catch (error) {
      message.error(getErrorMessage(error, '搜索失败'))
    } finally {
      setSearching(false)
    }
  }

  const clearFilters = () => {
    setSelectedTagIds([])
    setSelectedMood(null)
    setDateRange(null)
  }

  const sendAiMessage = async () => {
    const text = aiInput.trim()
    if (!text || aiSending) return

    const userMessage = { role: 'user', content: text }
    const thinkingMessage = { role: 'thinking', content: '' }
    setAiMessages((prev) => [...prev, userMessage, thinkingMessage])
    setAiInput('')
    setAiSending(true)

    try {
      const historyForApi = [...aiMessages, userMessage]
        .filter((item) => item.role !== 'thinking')
        .slice(-10)
        .map((item) => ({ role: item.role, content: item.content }))
      const data = await aiService.chat(text, historyForApi)
      setAiMessages((prev) => {
        const stripped = prev.filter((item) => item.role !== 'thinking')
        return [
          ...stripped,
          {
            role: 'assistant',
            content: data?.answer || '我暂时没有找到相关记录。',
          },
        ]
      })
    } catch (error) {
      setAiMessages((prev) => {
        const stripped = prev.filter((item) => item.role !== 'thinking')
        return [
          ...stripped,
          {
            role: 'assistant',
            content: '网络出错，请稍后重试。',
          },
        ]
      })
      message.error(getErrorMessage(error, 'AI 问答失败'))
    } finally {
      setAiSending(false)
    }
  }

  const searchTab = (
    <Space orientation="vertical" size={14} style={{ width: '100%' }}>
      <div className="mb-search-bar-row">
        <Space.Compact style={{ width: '100%' }}>
          <Input.Search
            value={keyword}
            placeholder="搜索标题或正文..."
            enterButton="搜索"
            onChange={(event) => setKeyword(event.target.value)}
            onSearch={() => runSearch({ nextPage: 1 })}
            onFocus={() => setShowHistory(true)}
            onBlur={() => setTimeout(() => setShowHistory(false), 120)}
          />
          <Button
            type={showFilters || hasFilter ? 'primary' : 'default'}
            icon={<FilterOutlined />}
            onClick={() => setShowFilters((prev) => !prev)}
          >
            筛选
          </Button>
        </Space.Compact>
      </div>

      {showHistory && history.length > 0 ? (
        <Card size="small">
          <Space orientation="vertical" style={{ width: '100%' }} size={8}>
            <Space style={{ justifyContent: 'space-between', width: '100%' }}>
              <Typography.Text type="secondary">最近搜索</Typography.Text>
              <Button type="link" size="small" onClick={clearHistory}>
                清空
              </Button>
            </Space>
            {history.map((item) => (
              <div key={item} className="mb-history-row">
                <button
                  type="button"
                  className="mb-history-use"
                  onMouseDown={() => {
                    setKeyword(item)
                    runSearch({ nextPage: 1, keywordOverride: item })
                  }}
                >
                  {item}
                </button>
                <button
                  type="button"
                  className="mb-history-del"
                  onMouseDown={() => removeHistory(item)}
                >
                  删除
                </button>
              </div>
            ))}
          </Space>
        </Card>
      ) : null}

      {showFilters ? (
        <Card size="small">
          <Space orientation="vertical" size={12} style={{ width: '100%' }}>
            <div>
              <Typography.Text type="secondary">标签筛选</Typography.Text>
              <Space size={8} wrap style={{ marginTop: 8 }}>
                {tags.map((tag) => {
                  const selected = selectedTagIds.includes(tag.id)
                  return (
                    <Tag.CheckableTag
                      key={tag.id}
                      checked={selected}
                      onChange={(checked) => {
                        if (checked) {
                          setSelectedTagIds((prev) => [...prev, tag.id])
                        } else {
                          setSelectedTagIds((prev) => prev.filter((id) => id !== tag.id))
                        }
                      }}
                    >
                      {tag.icon ? `${tag.icon} ` : ''}
                      {tag.name}
                    </Tag.CheckableTag>
                  )
                })}
              </Space>
            </div>

            <div>
              <Typography.Text type="secondary">心情筛选</Typography.Text>
              <Space size={6} wrap style={{ marginTop: 8 }}>
                {MOOD_OPTIONS.map((item) => (
                  <button
                    type="button"
                    key={item.value}
                    className={`mb-mood-chip ${
                      selectedMood === item.value ? 'is-active' : ''
                    }`}
                    onClick={() =>
                      setSelectedMood((prev) => (prev === item.value ? null : item.value))
                    }
                    title={item.label}
                  >
                    {item.emoji}
                  </button>
                ))}
              </Space>
            </div>

            <Space align="center" wrap>
              <Typography.Text type="secondary">日期范围</Typography.Text>
              <RangePicker value={dateRange} onChange={(value) => setDateRange(value || null)} />
              <Button onClick={clearFilters}>清除筛选</Button>
              <Typography.Text type="secondary">
                修改筛选后点击上方“搜索”生效
              </Typography.Text>
            </Space>
          </Space>
        </Card>
      ) : null}

      <Card
        size="small"
        title={searched ? `找到 ${total} 条结果` : '搜索结果'}
        extra={
          searched && results.length > 0 ? (
            <Typography.Text type="secondary">
              第 {page} / {Math.max(1, Math.ceil(total / size))} 页
            </Typography.Text>
          ) : null
        }
      >
        {searching ? (
          <div className="mb-center">
            <Spin />
          </div>
        ) : !searched ? (
          <Empty description="输入关键词后开始搜索" />
        ) : results.length === 0 ? (
          <Empty description="没有找到相关日记" />
        ) : (
          <Space orientation="vertical" size={10} style={{ width: '100%' }}>
            <List
              dataSource={results}
              renderItem={(item) => (
                <List.Item>
                  <button
                    type="button"
                    className="mb-search-card"
                    onClick={() => onNavigate(`/diary/${item.id}?from=search`)}
                  >
                    <div className="mb-search-card-title">
                      <HighlightText text={item.highlightTitle || item.title || '无标题'} />
                    </div>
                    <div className="mb-search-card-meta">
                      <span>{new Date(item.diaryDate).toLocaleDateString('zh-CN')}</span>
                      {item.mood && MOOD_MAP[item.mood] ? (
                        <span>
                          {MOOD_MAP[item.mood].emoji} {MOOD_MAP[item.mood].label}
                        </span>
                      ) : null}
                    </div>
                    <div className="mb-search-card-content">
                      <HighlightText text={item.highlightContent || item.content} />
                    </div>
                    {(item.tags || []).length > 0 ? (
                      <Space size={6} wrap style={{ marginTop: 8 }}>
                        {item.tags.slice(0, 4).map((tag) => (
                          <Tag key={tag.id} color={tag.color || 'gold'}>
                            {tag.icon ? `${tag.icon} ` : ''}
                            {tag.name}
                          </Tag>
                        ))}
                      </Space>
                    ) : null}
                  </button>
                </List.Item>
              )}
            />
            <Pagination
              current={page}
              pageSize={size}
              total={total}
              showSizeChanger
              pageSizeOptions={[10, 20, 50]}
              onChange={(nextPage, nextSize) =>
                runSearch({ nextPage, keepPageSize: nextSize })
              }
            />
          </Space>
        )}
      </Card>
    </Space>
  )

  const aiTab = (
    <Space orientation="vertical" size={14} style={{ width: '100%' }}>
      <Card size="small">
        <Space wrap>
          <Button onClick={() => setAiInput('去年我去哪里旅游了？')}>
            去年我去哪里旅游了？
          </Button>
          <Button onClick={() => setAiInput('我上次难过是什么时候？')}>
            我上次难过是什么时候？
          </Button>
          <Button onClick={() => setAiInput('我最近写了什么日记？')}>
            我最近写了什么日记？
          </Button>
        </Space>
      </Card>

      <Card size="small">
        {aiMessages.length === 0 ? (
          <Empty description="开始你的第一条 AI 提问" />
        ) : (
          <div className="mb-ai-thread">
            {aiMessages.map((item, index) => {
              if (item.role === 'thinking') {
                return (
                  <div key={`thinking-${index}`} className="mb-ai-row left">
                    <div className="mb-ai-bubble assistant">思考中...</div>
                  </div>
                )
              }
              return (
                <div
                  key={`${item.role}-${index}`}
                  className={`mb-ai-row ${item.role === 'user' ? 'right' : 'left'}`}
                >
                  <div
                    className={`mb-ai-bubble ${
                      item.role === 'user' ? 'user' : 'assistant'
                    }`}
                  >
                    {item.content}
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </Card>

      <Card size="small">
        <Space.Compact style={{ width: '100%' }}>
          <Input.TextArea
            value={aiInput}
            onChange={(event) => setAiInput(event.target.value)}
            placeholder="问问你的记忆..."
            autoSize={{ minRows: 1, maxRows: 3 }}
            onPressEnter={(event) => {
              if (!event.shiftKey) {
                event.preventDefault()
                sendAiMessage()
              }
            }}
          />
          <Button
            type="primary"
            icon={<SendOutlined />}
            onClick={sendAiMessage}
            loading={aiSending}
          >
            发送
          </Button>
        </Space.Compact>
      </Card>
    </Space>
  )

  return (
    <div className="mb-page">
      <Card className="mb-card mb-card-flex">
        <Tabs
          activeKey={activeTab}
          onChange={setActiveTab}
          items={[
            { key: 'search', label: '🔍 搜索', children: searchTab },
            { key: 'ai', label: '🤖 AI问答', children: aiTab },
          ]}
        />
      </Card>
    </div>
  )
}

export default SearchPage
