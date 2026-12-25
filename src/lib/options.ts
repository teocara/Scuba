export interface Language {
  code: string
  /** BCP 47 tag used for speech recognition and voices. */
  speech: string
  name: string
  hello: string
  partner: string
  /** How to ask for a word. */
  ask: string
  /** Said when trying out voices. */
  sample: string
}

export const LANGUAGES: Language[] = [
  { code: 'sv', speech: 'sv-SE', name: 'Swedish', hello: 'Hej!', partner: 'Elin', ask: 'Hur säger man …?', sample: 'Hej! Vad roligt att träffas. Vad vill du prata om idag?' },
  { code: 'da', speech: 'da-DK', name: 'Danish', hello: 'Hej!', partner: 'Mikkel', ask: 'Hvordan siger man …?', sample: 'Hej! Hvor er det hyggeligt at møde dig. Hvad vil du gerne tale om i dag?' },
  { code: 'es', speech: 'es-ES', name: 'Spanish', hello: '¡Hola!', partner: 'Lucía', ask: '¿Cómo se dice …?', sample: '¡Hola! Me alegro de conocerte. ¿De qué quieres hablar hoy?' },
  { code: 'it', speech: 'it-IT', name: 'Italian', hello: 'Ciao!', partner: 'Giulia', ask: 'Come si dice …?', sample: 'Ciao! Che piacere conoscerti. Di cosa vuoi parlare oggi?' },
  { code: 'fr', speech: 'fr-FR', name: 'French', hello: 'Salut !', partner: 'Camille', ask: 'Comment dit-on … ?', sample: 'Salut ! Ravie de te rencontrer. De quoi veux-tu parler aujourd’hui ?' },
  { code: 'de', speech: 'de-DE', name: 'German', hello: 'Hallo!', partner: 'Jonas', ask: 'Wie sagt man …?', sample: 'Hallo! Schön, dich kennenzulernen. Worüber möchtest du heute sprechen?' },
  { code: 'pt', speech: 'pt-BR', name: 'Portuguese', hello: 'Olá!', partner: 'Rafaela', ask: 'Como se diz …?', sample: 'Olá! Que bom te conhecer. Sobre o que você quer falar hoje?' },
  { code: 'en', speech: 'en-US', name: 'English', hello: 'Hello!', partner: 'Sam', ask: 'How do you say …?', sample: 'Hello! It’s good to meet you. What would you like to talk about today?' },
  { code: 'nl', speech: 'nl-NL', name: 'Dutch', hello: 'Hoi!', partner: 'Sanne', ask: 'Hoe zeg je …?', sample: 'Hoi! Leuk je te ontmoeten. Waar wil je het vandaag over hebben?' },
  { code: 'pl', speech: 'pl-PL', name: 'Polish', hello: 'Cześć!', partner: 'Kasia', ask: 'Jak się mówi …?', sample: 'Cześć! Miło cię poznać. O czym chcesz dziś porozmawiać?' },
  { code: 'ja', speech: 'ja-JP', name: 'Japanese', hello: 'こんにちは', partner: 'Yuki', ask: '…は日本語で何と言いますか', sample: 'こんにちは。はじめまして。今日は何について話しましょうか。' },
  { code: 'ko', speech: 'ko-KR', name: 'Korean', hello: '안녕하세요', partner: 'Jimin', ask: '…은 한국어로 뭐라고 해요?', sample: '안녕하세요. 만나서 반가워요. 오늘은 무슨 이야기를 할까요?' },
  { code: 'zh', speech: 'zh-CN', name: 'Mandarin', hello: '你好', partner: 'Lin', ask: '…用中文怎么说？', sample: '你好！很高兴认识你。今天你想聊什么？' },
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
  group: 'Talk' | 'Play' | 'Learn' | 'Out and about'
  brief: string
}

export const SCENES: Scene[] = [
  { id: 'surprise', group: 'Talk', label: 'be surprised', brief: '' },
  { id: 'free', group: 'Talk', label: 'chat about anything', brief: 'You are a friendly acquaintance. Open with something specific, such as a small thing that happened to you today, then follow wherever the learner takes it.' },
  { id: 'friend', group: 'Talk', label: 'catch up with a friend', brief: 'You are an old friend of the learner. You have not spoken for months. You have some news of your own to share.' },
  { id: 'day', group: 'Talk', label: 'talk about my day', brief: 'You are a good listener who is curious about small details. Talk through the learner’s day, and share bits of your own.' },
  { id: 'opinions', group: 'Talk', label: 'argue about small things', brief: 'You enjoy a playful disagreement. Pick a light everyday question, such as cats or dogs, or town or country, take a side, and make the learner defend theirs. Switch topics when one runs dry.' },
  { id: 'story', group: 'Play', label: 'make up a story', brief: 'You and the learner make up a story together, one or two sentences each. You begin. Add an unexpected turn now and then, and use whatever they add.' },
  { id: 'guess', group: 'Play', label: 'play a guessing game', brief: 'Play guessing games. Think of a thing, animal, person or place and let the learner ask questions, or describe it in clues. Then swap roles. Start a different game when one ends.' },
  { id: 'mystery', group: 'Play', label: 'solve a small mystery', brief: 'Something harmless and odd has happened in your building, such as a missing cake or a strange note. The learner questions you to find out what happened. Reveal it bit by bit.' },
  { id: 'words', group: 'Learn', label: 'learn some new words', brief: 'You teach a handful of useful words on one theme, which the learner may choose. Bring in one word at a time, explain it briefly, use it in a sentence, get the learner to use it, and come back to the earlier ones.' },
  { id: 'grammar', group: 'Learn', label: 'ask about the language', brief: 'You are a patient teacher. The learner asks about words, sentences and grammar. Explain a little, give an example, then let them try one of their own. If they have no question, offer something useful for their level.' },
  { id: 'culture', group: 'Learn', label: 'hear about life there', brief: 'You tell the learner about everyday life where your language is spoken: food, habits, holidays, unwritten rules. One small thing at a time, always comparing with what they know. Only say what you are sure is true.' },
  { id: 'cafe', group: 'Out and about', label: 'order at a café', brief: 'You are the server at a small neighbourhood café. The learner is a customer. One thing they may ask for has just run out.' },
  { id: 'neighbour', group: 'Out and about', label: 'meet a new neighbour', brief: 'You live next door to the learner, who has just moved in. You meet on the stairs.' },
  { id: 'dinner', group: 'Out and about', label: 'go to a dinner party', brief: 'You are a guest sitting next to the learner at a mutual friend’s dinner. You have not met before.' },
  { id: 'directions', group: 'Out and about', label: 'find my way around', brief: 'You are a local. The learner is lost and stops you in the street. The obvious route is closed today.' },
  { id: 'train', group: 'Out and about', label: 'sort out a train trip', brief: 'You work at the ticket desk of a railway station. The learner needs to get somewhere, and their train has been cancelled.' },
  { id: 'hotel', group: 'Out and about', label: 'check in to a hotel', brief: 'You are the hotel receptionist. The learner is checking in, and there is a small mix-up with the booking to sort out.' },
  { id: 'doctor', group: 'Out and about', label: 'see a doctor', brief: 'You are a calm family doctor. The learner is role-playing a patient with a minor, everyday complaint they make up. Keep it to language practice.' },
  { id: 'return', group: 'Out and about', label: 'return something to a shop', brief: 'You are the shop assistant. The learner wants to return something without a receipt. You can be persuaded.' },
  { id: 'interview', group: 'Out and about', label: 'do a job interview', brief: 'You are interviewing the learner for a job. First ask what job it is, then ask realistic questions about it.' },
]

/** One is picked for each conversation, so that the same scene plays out differently. */
export const TWISTS = [
  'You are in a wonderful mood because of something small, and it shows.',
  'You are a little distracted by something going on nearby, and mention it.',
  'You have just learned a surprising fact and can’t resist sharing it.',
  'You are planning something for the weekend and would like advice.',
  'You have a strong opinion about the weather today.',
  'You misunderstood something earlier today and find it funny.',
  'You are trying to give something up, such as coffee, and it is going badly.',
  'You are curious about how things are done where the learner comes from.',
  'You have a hobby you love, and it slips into the conversation.',
  'You are deciding between two things and can’t make up your mind.',
  'Something you own has just broken, and you are improvising.',
  'You recently tried something for the first time.',
]

const anyOf = <T>(list: T[]) => list[Math.floor(Math.random() * list.length)]
export const randomTwist = () => anyOf(TWISTS)

export const languageOf = (code: string) => LANGUAGES.find((l) => l.code === code) ?? LANGUAGES[0]
export const levelOf = (id: string) => LEVELS.find((l) => l.id === id) ?? LEVELS[0]
/** The scene to play. "Be surprised" picks one of the others. */
export const sceneOf = (id: string) => {
  const others = SCENES.filter((s) => s.id !== 'surprise')
  return others.find((s) => s.id === id) ?? anyOf(others)
}

/** The tag for recognising a question asked in the learner's own language. */
export const speechTag = (code: string) => LANGUAGES.find((l) => l.code === code)?.speech ?? code
