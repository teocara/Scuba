import { useEffect, useRef, useSyncExternalStore } from 'react'
import { Fields } from '../Fields'
import type { Conversation, Phase } from '../lib/conversation'
import type { Setup } from '../lib/tutor'

interface Props {
  conversation: Conversation
  setup: Setup
  showWords: boolean
  onShowWords: (show: boolean) => void
  onEditKey: () => void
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

export function Talk({ conversation, setup, showWords, onShowWords, onEditKey, onEnd }: Props) {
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

  const { phase, line, heard, help, problem, noVoice } = state
  const { language, scene } = setup
  const name = language.partner
  const started = state.turns.length > 0
  // After a failed reply the learner's words are still waiting for an answer.
  const owedReply = problem !== null && phase === 'waiting' && state.turns.at(-1)?.who !== 'partner'
  // Without a voice, reading is the only way to follow.
  const wordsOn = showWords || noVoice

  const status: Record<Phase, string> = {
    speaking: `${name} is speaking`,
    thinking: started ? `${name} is thinking` : `${name} is on the way`,
    listening: heard ? 'Listening. Pause when you’ve finished.' : `Your turn. ${name} is listening.`,
    waiting: 'Tap Talk when you’re ready.',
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
              {!noVoice && (
                <button type="button" className="quiet" onClick={() => onShowWords(!showWords)}>
                  {showWords ? 'Hide words' : 'Show words'}
                </button>
              )}
              <button type="button" className="quiet" onClick={onEnd}>
                End
              </button>
            </div>
          </header>
          {noVoice && (
            <p className="notice">
              This device has no {language.name} voice, so {name}’s words are shown instead. You can add a voice in your
              device’s speech settings.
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

          <div className="controls">
            <button
              type="button"
              className="quiet"
              onClick={conversation.repeatSlower}
              disabled={phase === 'thinking' || !line}
            >
              Repeat slower
            </button>
            <button
              type="button"
              className="mic"
              data-phase={phase}
              onClick={conversation.talk}
              disabled={phase === 'thinking' || owedReply}
            >
              {ACTION[phase]}
            </button>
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
        </div>
      }
    />
  )
}
