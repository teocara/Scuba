import { useEffect, useState } from 'react'
import { KeyDialog } from './KeyDialog'
import { Conversation, type TurnMode } from './lib/conversation'
import { nativeName } from './lib/native'
import { languageOf, levelOf, sceneOf, randomTwist } from './lib/options'
import { ON_PLAN, sampleReady, ttsReady } from './lib/plan'
import { PlanTutor } from './lib/plan-tutor'
import { canListen, checkMicrophone } from './lib/speech'
import { loadKey, loadPhrases, loadSettings, saveKey, saveSettings, type Settings, loadOpenings, saveOpening } from './lib/store'
import { explain, TutorError, type Setup, type Turn, type Tutor } from './lib/tutor'
import { prepareEnglish, prepareVoice } from './lib/built-in'
import { isClaudeVoice, unlockSpeech, usesBuiltIn } from './lib/voice'
import { Home } from './screens/Home'
import { VoiceDialog } from './VoiceDialog'
import { ReviewScreen } from './screens/ReviewScreen'
import { Talk } from './screens/Talk'

type Screen =
  | { name: 'home' }
  | { name: 'talk'; conversation: Conversation; tutor: Tutor; setup: Setup }
  | { name: 'review'; tutor: Tutor; setup: Setup; turns: Turn[]; spokenMs: number }

async function createTutor(key: string, setup: Setup, fast: boolean): Promise<Tutor> {
  // Checked here directly, so the build for claude.ai leaves the API client out.
  if (import.meta.env.MODE === 'artifact') {
    const [sample] = await Promise.all([sampleReady, ttsReady])
    if (!sample) {
      throw new TutorError({ text: 'Can’t reach Claude from here. Sign in to claude.ai in your browser, such as Safari or Chrome, then open this page there.' })
    }
    return new PlanTutor(sample, setup, fast)
  }
  const { ApiTutor } = await import('./lib/api-tutor')
  return new ApiTutor(key, setup)
}

export default function App() {
  const [settings, setSettings] = useState(loadSettings)
  const [apiKey, setApiKey] = useState(loadKey)
  const [screen, setScreen] = useState<Screen>({ name: 'home' })
  const [voiceDialog, setVoiceDialog] = useState(false)
  const [starting, setStarting] = useState(false)
  const [problem, setProblem] = useState('')
  const [blocked, setBlocked] = useState(false)
  const [keyDialog, setKeyDialog] = useState<'closed' | 'open' | 'before-start'>('closed')

  const change = (update: Partial<Settings>) => {
    const next = { ...settings, ...update }
    setSettings(next)
    saveSettings(next)
  }

  // Download the built-in voice while the learner is still choosing.
  const speech = languageOf(settings.language).speech
  const voiceId = settings.voices[settings.language]
  useEffect(() => {
    // Once the device's own voices have had time to load.
    const timer = setTimeout(() => {
      if (!usesBuiltIn(speech)) return
      const ready = settings.native === 'en' ? prepareEnglish(settings.language) : prepareVoice(settings.language)
      ready.catch(() => {})
    }, 800)
    return () => clearTimeout(timer)
  }, [speech, voiceId, settings.language, settings.native])

  // Where the browser has no speech recognition, the keyboard's is the only way.
  const keyboard = settings.keyboard || !canListen()
  const modeFor = (keyboard: boolean, handsFree = settings.handsFree): TurnMode =>
    keyboard ? 'keyboard' : handsFree ? 'auto' : 'tap'

  const start = async (key = apiKey, byKeyboard = keyboard) => {
    if (!ON_PLAN && !key) {
      setKeyDialog('before-start')
      return
    }
    unlockSpeech(speech)
    const setup: Setup = {
      language: languageOf(settings.language),
      native: nativeName(settings.native),
      nativeCode: settings.native,
      twist: randomTwist(),
      openings: loadOpenings(settings.language),
      level: levelOf(settings.level),
      scene: sceneOf(settings.scene),
      revisit: loadPhrases()
        .filter((p) => p.language === settings.language)
        .slice(0, 3)
        .map((p) => p.text),
    }
    setStarting(true)
    setProblem('')
    setBlocked(false)
    try {
      const [microphone, tutor] = await Promise.all([
        byKeyboard ? null : checkMicrophone(setup.language.speech),
        createTutor(key, setup, settings.fast),
      ])
      if (microphone === 'blocked') {
        setBlocked(true)
        throw new TutorError({
          text: ON_PLAN
            ? 'The microphone isn’t on yet. If you just allowed it, tap Start talking again. If you’re in the Claude app, open this page in your browser instead, or use your keyboard’s microphone.'
            : 'The microphone is blocked. Allow it for this site in your browser settings, then try again.',
        })
      }
      const conversation = new Conversation(tutor, setup, modeFor(byKeyboard))
      setScreen({ name: 'talk', conversation, tutor, setup })
      conversation.start()
    } catch (error) {
      setProblem(explain(error).text)
      setScreen({ name: 'home' })
    } finally {
      setStarting(false)
    }
  }

  const goHome = () => setScreen({ name: 'home' })

  return (
    <>
      {screen.name === 'home' && (
        <Home settings={settings} onChange={change} onStart={() => void start()} starting={starting} problem={problem} onUseKeyboard={blocked ? () => { change({ keyboard: true }); void start(apiKey, true) } : undefined} onEditKey={() => setKeyDialog('open')} onEditVoice={() => setVoiceDialog(true)} />
      )}
      {screen.name === 'talk' && (
        <Talk
          conversation={screen.conversation}
          setup={screen.setup}
          showWords={settings.showWords ?? settings.level === 'beginner'}
          claudeVoice={isClaudeVoice(settings.voices[settings.language])}
          onEditVoice={() => {
            screen.conversation.hush()
            setVoiceDialog(true)
          }}
          keyboard={keyboard}
          onKeyboard={(next) => {
            change({ keyboard: next })
            screen.conversation.setMode(modeFor(next))
          }}
          onHandsFree={(handsFree) => {
            change({ handsFree })
            screen.conversation.setMode(modeFor(false, handsFree))
          }}
          onShowWords={(showWords) => change({ showWords })}
          onEditKey={() => {
            screen.conversation.end()
            goHome()
            setKeyDialog('open')
          }}
          onEnd={() => {
            screen.conversation.end()
            const { turns, spokenMs } = screen.conversation.getSnapshot()
            if (turns.length) saveOpening(screen.setup.language.code, turns[0].text)
            if (turns.some((t) => t.who === 'learner')) {
              setScreen({ name: 'review', tutor: screen.tutor, setup: screen.setup, turns, spokenMs })
            } else goHome()
          }}
        />
      )}
      {screen.name === 'review' && (
        <ReviewScreen
          tutor={screen.tutor}
          setup={screen.setup}
          turns={screen.turns}
          spokenMs={screen.spokenMs}
          keyboard={keyboard}
          onAgain={() => void start()}
          onHome={goHome}
        />
      )}
      {voiceDialog && (
        <VoiceDialog
          language={languageOf(settings.language)}
          current={settings.voices[settings.language] ?? ''}
          onChoose={(id) => change({ voices: { ...settings.voices, [settings.language]: id } })}
          onClose={() => {
            setVoiceDialog(false)
            if (screen.name === 'talk') screen.conversation.changeVoice()
          }}
        />
      )}
      {keyDialog !== 'closed' && (
        <KeyDialog
          current={apiKey}
          saveLabel={keyDialog === 'before-start' ? 'Save and start talking' : 'Save key'}
          onClose={() => setKeyDialog('closed')}
          onSave={(key) => {
            setApiKey(key)
            saveKey(key)
            setKeyDialog('closed')
            if (key && keyDialog === 'before-start') void start(key)
          }}
        />
      )}
    </>
  )
}
