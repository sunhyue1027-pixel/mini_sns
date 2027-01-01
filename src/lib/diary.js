// 다이어리 기분 / 날씨 선택지
export const MOODS = [
  { value: 'happy', emoji: '😊', label: '행복' },
  { value: 'love', emoji: '🥰', label: '설렘' },
  { value: 'calm', emoji: '😌', label: '평온' },
  { value: 'tired', emoji: '😪', label: '피곤' },
  { value: 'sad', emoji: '😢', label: '슬픔' },
  { value: 'angry', emoji: '😤', label: '화남' },
]

export const WEATHERS = [
  { value: 'sunny', emoji: '☀️', label: '맑음' },
  { value: 'cloudy', emoji: '⛅', label: '구름' },
  { value: 'rainy', emoji: '🌧️', label: '비' },
  { value: 'snowy', emoji: '❄️', label: '눈' },
  { value: 'windy', emoji: '🌬️', label: '바람' },
]

export const moodOf = (v) => MOODS.find((m) => m.value === v)
export const weatherOf = (v) => WEATHERS.find((w) => w.value === v)
