export interface Language {
  code: string
  /** BCP 47 tag used for speech recognition and voices. */
  speech: string
  name: string
  hello: string
  partner: string
  /** Said when trying out voices. */
  sample: string
}

export const LANGUAGES: Language[] = [
  { code: 'sv', speech: 'sv-SE', name: 'Swedish', hello: 'Hej!', partner: 'Elin', sample: 'Hej! Vad roligt att träffas. Vad vill du prata om idag?' },
  { code: 'es', speech: 'es-ES', name: 'Spanish', hello: '¡Hola!', partner: 'Lucía', sample: '¡Hola! Me alegro de conocerte. ¿De qué quieres hablar hoy?' },
  { code: 'it', speech: 'it-IT', name: 'Italian', hello: 'Ciao!', partner: 'Giulia', sample: 'Ciao! Che piacere conoscerti. Di cosa vuoi parlare oggi?' },
  { code: 'fr', speech: 'fr-FR', name: 'French', hello: 'Salut !', partner: 'Camille', sample: 'Salut ! Ravie de te rencontrer. De quoi veux-tu parler aujourd’hui ?' },
  { code: 'de', speech: 'de-DE', name: 'German', hello: 'Hallo!', partner: 'Jonas', sample: 'Hallo! Schön, dich kennenzulernen. Worüber möchtest du heute sprechen?' },
  { code: 'pt', speech: 'pt-BR', name: 'Portuguese', hello: 'Olá!', partner: 'Rafaela', sample: 'Olá! Que bom te conhecer. Sobre o que você quer falar hoje?' },
  { code: 'en', speech: 'en-US', name: 'English', hello: 'Hello!', partner: 'Sam', sample: 'Hello! It’s good to meet you. What would you like to talk about today?' },
  { code: 'nl', speech: 'nl-NL', name: 'Dutch', hello: 'Hoi!', partner: 'Sanne', sample: 'Hoi! Leuk je te ontmoeten. Waar wil je het vandaag over hebben?' },
  { code: 'pl', speech: 'pl-PL', name: 'Polish', hello: 'Cześć!', partner: 'Kasia', sample: 'Cześć! Miło cię poznać. O czym chcesz dziś porozmawiać?' },
  { code: 'ja', speech: 'ja-JP', name: 'Japanese', hello: 'こんにちは', partner: 'Yuki', sample: 'こんにちは。はじめまして。今日は何について話しましょうか。' },
  { code: 'ko', speech: 'ko-KR', name: 'Korean', hello: '안녕하세요', partner: 'Jimin', sample: '안녕하세요. 만나서 반가워요. 오늘은 무슨 이야기를 할까요?' },
  { code: 'zh', speech: 'zh-CN', name: 'Mandarin', hello: '你好', partner: 'Lin', sample: '你好！很高兴认识你。今天你想聊什么？' },
]

export type LevelId = 'beginner' | 'intermediate' | 'advanced'

export interface Level {
  id: LevelId
  label: string
  /** Speaking speed of the partner's voice. */
  rate: number
  /** How long a pause may last before the learner's turn ends. */
  pauseMs: number
  guide: string
}

export const LEVELS: Level[] = [
  {
    id: 'beginner',
    label: 'a beginner',
    rate: 0.9,
    pauseMs: 3000,
    guide:
      'Beginner (about A1 to A2). Use very common words, the present tense where possible, and one short sentence plus one easy question. Offer two choices inside a question when that makes it easier to answer.',
  },
  {
    id: 'intermediate',
    label: 'getting by',
    rate: 1,
    pauseMs: 2300,
    guide:
      'Intermediate (about B1). Speak naturally in one or two sentences, with everyday past and future tenses. Avoid rare idioms.',
  },
  {
    id: 'advanced',
    label: 'fairly fluent',
    rate: 1,
    pauseMs: 1700,
    guide:
      'Advanced (B2 and above). Speak as you would to a native friend, idioms included. Two or three sentences. Push for opinions, reasons and stories.',
  },
]

export interface Scene {
  id: string
  label: string
  brief: string
}

export const SCENES: Scene[] = [
  { id: 'free', label: 'chat about anything', brief: 'You are a friendly acquaintance. Ask what the learner feels like talking about today and follow their lead.' },
  { id: 'cafe', label: 'order at a café', brief: 'You are the server at a small neighbourhood café. The learner is a customer. One thing they may ask for has just run out.' },
  { id: 'neighbour', label: 'meet a new neighbour', brief: 'You live next door to the learner, who has just moved in. You meet on the stairs.' },
  { id: 'directions', label: 'find my way around', brief: 'You are a local. The learner is lost and stops you in the street. The obvious route is closed today.' },
  { id: 'hotel', label: 'check in to a hotel', brief: 'You are the hotel receptionist. The learner is checking in, and there is a small mix-up with the booking to sort out.' },
  { id: 'doctor', label: 'see a doctor', brief: 'You are a calm family doctor. The learner is role-playing a patient with a minor, everyday complaint they make up. Keep it to language practice.' },
  { id: 'return', label: 'return something to a shop', brief: 'You are the shop assistant. The learner wants to return something without a receipt. You can be persuaded.' },
  { id: 'interview', label: 'do a job interview', brief: 'You are interviewing the learner for a job. First ask what job it is, then ask realistic questions about it.' },
  { id: 'friend', label: 'catch up with a friend', brief: 'You are an old friend of the learner. You have not spoken for months. You have some news of your own to share.' },
]

export const languageOf = (code: string) => LANGUAGES.find((l) => l.code === code) ?? LANGUAGES[0]
export const levelOf = (id: string) => LEVELS.find((l) => l.id === id) ?? LEVELS[0]
export const sceneOf = (id: string) => SCENES.find((s) => s.id === id) ?? SCENES[0]
