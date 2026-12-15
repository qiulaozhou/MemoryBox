export const MOOD_OPTIONS = [
  { value: 'happy', label: '快乐', emoji: '😊', color: '#ffd700' },
  { value: 'calm', label: '平静', emoji: '😌', color: '#4ecdc4' },
  { value: 'moved', label: '感动', emoji: '🥺', color: '#f39c12' },
  { value: 'sad', label: '难过', emoji: '😢', color: '#95a5a6' },
  { value: 'annoyed', label: '烦躁', emoji: '😤', color: '#e67e22' },
  { value: 'excited', label: '兴奋', emoji: '🤩', color: '#ff6b6b' },
  { value: 'tired', label: '疲惫', emoji: '😴', color: '#bdc3c7' },
  { value: 'thinking', label: '思考', emoji: '🤔', color: '#7f8c8d' },
  { value: 'anxious', label: '焦虑', emoji: '😰', color: '#9b59b6' },
  { value: 'bliss', label: '幸福', emoji: '🥰', color: '#ff8c94' },
]

export const WEATHER_OPTIONS = [
  { value: 'sunny', label: '晴天', emoji: '☀️' },
  { value: 'cloudy', label: '多云', emoji: '☁️' },
  { value: 'rainy', label: '雨天', emoji: '🌧️' },
  { value: 'snowy', label: '雪天', emoji: '❄️' },
  { value: 'windy', label: '大风', emoji: '🌬️' },
  { value: 'foggy', label: '雾天', emoji: '🌫️' },
]

export const MOOD_MAP = Object.fromEntries(
  MOOD_OPTIONS.map((item) => [item.value, item]),
)

export const WEATHER_MAP = Object.fromEntries(
  WEATHER_OPTIONS.map((item) => [item.value, item]),
)
