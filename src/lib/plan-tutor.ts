import { z } from 'zod'
import type { Sample, SampleError } from './plan'
import {
  coachPrompt,
  helpPrompt,
  HelpSchema,
  reviewPrompt,
  ReviewSchema,
  systemPrompt,
  TutorError,
  type Message,
  type Setup,
  type Turn,
  type Tutor,
} from './tutor'

const PROBLEMS: Record<string, string> = {
  rate_limited: 'Claude is getting too many requests from you. Wait a minute, then try again.',
  not_granted: 'This app isn’t allowed to use your Claude plan. Reload the page and choose Allow when asked.',
  sampling_disabled: 'Claude isn’t available to apps on this account.',
  session_expired: 'You’ve been signed out of Claude. Sign in, then reload this page.',
  refused: 'Claude can’t reply to that. End this conversation and start a new one.',
  prompt_too_large: 'This conversation has grown too long. End it and start a new one.',
}

function translate(error: unknown) {
  const { code, reason } = (error ?? {}) as Partial<SampleError>
  if (reason === 'usage_limit') {
    return new TutorError({ text: 'You’ve reached your Claude plan’s usage limit. Try again once it resets.' })
  }
  const text = code && PROBLEMS[code]
  return text ? new TutorError({ text }) : error
}

/** Talks to Claude on the viewer's own plan, from inside claude.ai. */
export class PlanTutor implements Tutor {
  private sample: Sample
  private setup: Setup
  private modelTier: 'default' | 'quick'

  constructor(sample: Sample, setup: Setup, fast: boolean) {
    this.sample = sample
    this.setup = setup
    this.modelTier = fast ? 'quick' : 'default'
  }

  async reply(history: Message[], onText: (delta: string) => void, signal: AbortSignal) {
    try {
      const { text } = await this.sample(
        [
          { role: 'user', content: systemPrompt(this.setup) },
          ...history.map(({ role, content }) => ({ role, content: content as string })),
        ],
        { onText: ({ delta }) => onText(delta), signal, modelTier: this.modelTier, cache: false },
      )
      return { line: text.trim(), content: text.trim() }
    } catch (error) {
      throw translate(error)
    }
  }

  help(turns: Turn[], signal: AbortSignal) {
    return this.ask(HelpSchema, helpPrompt(turns), this.modelTier, signal)
  }

  review(turns: Turn[], signal: AbortSignal) {
    // Corrections have to be right, so these always get the better model.
    return this.ask(ReviewSchema, reviewPrompt(turns), 'default', signal)
  }

  private async ask<T>(
    schema: z.ZodType<T>,
    prompt: string,
    modelTier: 'default' | 'quick',
    signal: AbortSignal,
  ): Promise<T> {
    const format = `Reply with only a JSON object that matches this JSON Schema:\n${JSON.stringify(z.toJSONSchema(schema))}`
    try {
      const answer = await this.sample.json(
        [{ role: 'user', content: `${coachPrompt(this.setup)}\n\n${prompt}\n\n${format}` }],
        { signal, modelTier, cache: false },
      )
      return schema.parse(answer)
    } catch (error) {
      throw translate(error)
    }
  }
}
