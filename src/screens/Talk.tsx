import { useEffect, useRef, useSyncExternalStore } from 'react'
import { Fields } from '../Fields'
import type { Conversation, Phase } from '../lib/conversation'
import { canListen } from '../lib/speech'
import type { Setup } from '../lib/tutor'
import { useVoiceProgress } from '../lib/useVoiceProgress'
import { SoundSwitch } from '../SoundSwitch'
import { SpeakField } from '../SpeakField'

interface Props {
  conversation: Conversation
  setup: Setup
  showWords: boolean
  onShowWords: (show: boolean) => void
  keyboard: boolean
  onKeyboard: (keyboard: boolean) => void
  onEditKey: () => void
  onEditVoice: () => void
  claudeVoice: boolean
  onEnd: () => void
}

const SHARE: Record<Phase, number> = { speaking: 0.7, thinking: 0.55, waiting: 0.45, listening: 0.32, ended: 0.5 }

const ACTION: Record<Phase, string> = {
  speaking: 'Cut in',
  thinking: 'Talk',
  waiting: 'Talk',
  listening: 'Done',
  ended: 'Talk',
}

function useScreenAwake() {
  useEffect(() => {
    let lock: WakeLockSentinel | undefined
    let left = false
    const request = async () => {
      if (document.visibilityState !== 'visible') return
      try {
        lock = await navigator.wakeLock?.request('screen')
        if (left) void lock?.release()
      } catch {
        // Not allowed right now, for example on low battery. Carry on without.
      }
    }
    void request()
    document.addEventListener('visibilitychange', request)
    return () => {
      left = true
      document.removeEventListener('visibilitychange', request)
      void lock?.release()
    }
  }, [])
}

export function Talk({ conversation, setup, showWords, onShowWords, keyboard, onKeyboard, onEditKey, onEditVoice, claudeVoice, onEnd }: Props) {
  const state = useSyncExternalStore(conversation.subscribe, conversation.getSnapshot)
  const energy = useRef(0)
  useScreenAwake()

  useEffect(
    () =>
      conversation.watchVoices(() => {
        energy.current = 1
      }),
    [conversation],
  )

  const { phase, line, heard, help, problem, unheard, mic, silence } = state
  const { language, scene } = setup
  const name = language.partner
  const started = state.turns.length > 0
  // After a failed reply the learner's words are still waiting for an answer.
  const owedReply = problem !== null && phase === 'waiting' && state.turns.at(-1)?.who !== 'partner'
  // Without a voice, reading is the only way to follow.
  const loading = useVoiceProgress()
  const wordsOn = showWords || silence !== null

  const status: Record<Phase, string> = {
    speaking: `${name} is speaking`,
    thinking: line && loading !== null ? `Getting ${name}’s voice ready: ${Math.round(loading * 100)}%` : started ? `${name} is thinking` : `${name} is on the way`,
    listening: heard
      ? 'Listening. Pause when you’ve finished.'
      : mic === 'voice'
        ? 'Your turn. I can hear a voice.'
        : mic === 'on'
          ? 'Your turn. The microphone is on.'
          : 'Your turn. Opening the microphone…',
    waiting: keyboard ? 'Your turn.' : 'Your turn. Tap Talk, then speak.',
    ended: '',
  }

  return (
    <Fields
      share={SHARE[phase]}
      energy={energy}
      partner={
        <>
          <header>
            <p>
              <strong>{name}</strong>
              <span className="scene">You’re here to {scene.label}</span>
            </p>
            <div className="row">
              {claudeVoice && <SoundSwitch />}
              {!silence && (
                <button type="button" className="quiet" onClick={() => onShowWords(!showWords)}>
                  {showWords ? 'Hide words' : 'Show words'}
                </button>
              )}
              <button type="button" className="quiet" onClick={onEnd}>
                End
              </button>
            </div>
          </header>
          {silence && (
            <p className="notice">
              {silence === 'off'
                ? `Sound is off, so ${name}’s words are shown instead.`
                : silence === 'failed'
                  ? `The browser couldn’t play ${name}’s voice. Tap Repeat slower to try again, or choose another voice.`
                  : `There’s no ${language.name} voice here, so ${name}’s words are shown instead. You can add one in your device’s speech settings.`}
            </p>
          )}
          {wordsOn && line && (
            <p className="line" lang={language.speech}>
              {line}
            </p>
          )}
        </>
      }
      learner={
        <div className="talk">
          {problem && (
            <div className="problem" role="alert">
              <p>{problem.text}</p>
              {problem.needsKey ? (
                <button type="button" className="quiet" onClick={onEditKey}>
                  Change API key
                </button>
              ) : (
                owedReply && (
                  <button type="button" className="quiet" onClick={conversation.retry}>
                    Try again
                  </button>
                )
              )}
            </div>
          )}

          {help === 'loading' && <p>Finding something you could say…</p>}
          {help && help !== 'loading' && (
            <div className="help">
              <p dir="auto">
                {name} said: {help.meaning}
              </p>
              <p>You could say</p>
              <p className="phrase" lang={language.speech}>
                {help.suggestion}
              </p>
              <p className="meaning" dir="auto">
                {help.suggestionMeaning}
              </p>
              {phase === 'waiting' && (
                <button type="button" className="quiet" onClick={conversation.sayHelp}>
                  Hear it again
                </button>
              )}
            </div>
          )}

          {wordsOn && heard && (
            <p className="heard" lang={language.speech}>
              {heard}
            </p>
          )}

          {keyboard && !owedReply && phase === 'waiting' && (
            <SpeakField language={language} onSend={conversation.sayText} />
          )}

          <div className="controls">
            <button
              type="button"
              className="quiet"
              onClick={conversation.repeatSlower}
              disabled={phase === 'thinking' || !line}
            >
              Repeat slower
            </button>
            {keyboard && phase !== 'speaking' ? <span /> : <button
              type="button"
              className="mic"
              data-phase={phase}
              onClick={keyboard ? conversation.hush : conversation.talk}
              disabled={phase === 'thinking' || owedReply}
            >
              {ACTION[phase]}
            </button>}
            <button
              type="button"
              className="quiet"
              onClick={conversation.getHelp}
              disabled={phase === 'thinking' || !line || help === 'loading'}
            >
              Help me reply
            </button>
          </div>
          <p className="status">{owedReply ? '' : status[phase]}</p>
          {(phase === 'waiting' || phase === 'speaking') && !owedReply && started && (
            <button type="button" className="link" onClick={onEditVoice}>
              Can’t hear {name}?
            </button>
          )}
          {canListen() && (keyboard || unheard || conversation.mode !== 'auto') && (
            <button type="button" className={unheard ? 'primary' : 'link'} onClick={() => onKeyboard(!keyboard)}>
              {keyboard ? 'Use the Talk button' : 'Use keyboard microphone'}
            </button>
          )}
        </div>
      }
    />
  )
}
