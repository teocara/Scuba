import { useState } from 'react'
import { KeyDialog } from './KeyDialog'
import { Conversation } from './lib/conversation'
import { nativeName } from './lib/native'
import { languageOf, levelOf, sceneOf } from './lib/options'
import { canConverse, unlockSpeech } from './lib/speech'
import { loadKey, loadPhrases, loadSettings, saveKey, saveSettings, type Settings } from './lib/store'
import { Tutor, type Setup, type Turn } from './lib/tutor'
import { Home } from './screens/Home'
import { ReviewScreen } from './screens/ReviewScreen'
import { Talk } from './screens/Talk'

type Screen =
  | { name: 'home' }
  | { name: 'talk'; conversation: Conversation; tutor: Tutor; setup: Setup }
  | { name: 'review'; tutor: Tutor; setup: Setup; turns: Turn[]; spokenMs: number }

export default function App() {
  const [settings, setSettings] = useState(loadSettings)
  const [apiKey, setApiKey] = useState(loadKey)
  const [screen, setScreen] = useState<Screen>({ name: 'home' })
  const [keyDialog, setKeyDialog] = useState<'closed' | 'open' | 'before-start'>('closed')

  const change = (update: Partial<Settings>) => {
    const next = { ...settings, ...update }
    setSettings(next)
    saveSettings(next)
  }

  const start = (key = apiKey) => {
    if (!key) {
      setKeyDialog('before-start')
      return
    }
    unlockSpeech()
    const setup: Setup = {
      language: languageOf(settings.language),
      native: nativeName(settings.native),
      level: levelOf(settings.level),
      scene: sceneOf(settings.scene),
      revisit: loadPhrases()
        .filter((p) => p.language === settings.language)
        .slice(0, 3)
        .map((p) => p.text),
    }
    const tutor = new Tutor(key, setup)
    const conversation = new Conversation(tutor, setup)
    setScreen({ name: 'talk', conversation, tutor, setup })
    conversation.start()
  }

  const goHome = () => setScreen({ name: 'home' })

  if (!canConverse()) {
    return (
      <main className="unsupported">
        <h1>Vivavoce needs a browser that can hear you</h1>
        <p>This one can’t recognise speech. Open this page in Chrome, Edge or Safari.</p>
      </main>
    )
  }

  return (
    <>
      {screen.name === 'home' && (
        <Home settings={settings} onChange={change} onStart={() => start()} onEditKey={() => setKeyDialog('open')} />
      )}
      {screen.name === 'talk' && (
        <Talk
          conversation={screen.conversation}
          setup={screen.setup}
          showWords={settings.showWords ?? settings.level === 'beginner'}
          onShowWords={(showWords) => change({ showWords })}
          onEditKey={() => {
            screen.conversation.end()
            goHome()
            setKeyDialog('open')
          }}
          onEnd={() => {
            screen.conversation.end()
            const { turns, spokenMs } = screen.conversation.getSnapshot()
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
          onAgain={() => start()}
          onHome={goHome}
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
            if (key && keyDialog === 'before-start') start(key)
          }}
        />
      )}
    </>
  )
}
