import Anthropic from '@anthropic-ai/sdk'
import { betaZodOutputFormat } from '@anthropic-ai/sdk/helpers/beta/zod'
import type { z } from 'zod'
import {
  coachPrompt,
  helpPrompt,
  HelpSchema,
  reviewPrompt,
  ReviewSchema,
  systemPrompt,
  TutorError,
  type Message,
  type Problem,
  type Setup,
  type Turn,
  type Tutor,
} from './tutor'

const MODEL = 'claude-opus-5-6'

// If the model declines a turn, the API retries it on a fallback model.
const FALLBACK = {
  betas: ['server-side-fallback-2026-07-01'],
  fallbacks: 'default',
} satisfies Partial<Anthropic.Beta.MessageCreateParams>

/**
 * Content to send back on later turns. It goes back unchanged, except that
 * after a fallback the declined model's private blocks must be left out.
 */
function replayable(content: Anthropic.Beta.BetaContentBlock[]): Anthropic.Beta.BetaContentBlockParam[] {
  const boundary = content.findLastIndex((b) => b.type === 'fallback')
  return content.filter(
    (b, i) => i >= boundary || b.type === 'text' || b.type === 'fallback',
  ) as Anthropic.Beta.BetaContentBlockParam[]
}

/** Talks to the Anthropic API with the learner's own key. */
export class ApiTutor implements Tutor {
  private client: Anthropic
  private setup: Setup

  constructor(apiKey: string, setup: Setup) {
    // The key belongs to the person using this browser and goes only to Anthropic.
    this.client = new Anthropic({ apiKey, dangerouslyAllowBrowser: true })
    this.setup = setup
  }

  async reply(history: Message[], onText: (delta: string) => void, signal: AbortSignal) {
    try {
      const stream = this.client.beta.messages.stream(
        {
          ...FALLBACK,
          model: MODEL,
          max_tokens: 4000,
          cache_control: { type: 'ephemeral' },
          // Quick replies matter more than deliberation in small talk.
          output_config: { effort: 'low' },
          system: systemPrompt(this.setup),
          messages: history as Anthropic.Beta.BetaMessageParam[],
        },
        { signal },
      )
      stream.on('text', onText)
      const message = await stream.finalMessage()
      const line = message.content
        .map((b) => (b.type === 'text' ? b.text : ''))
        .join('')
        .trim()
      if (message.stop_reason === 'refusal' || !line) throw new Error('Empty reply')
      return { line, content: replayable(message.content) }
    } catch (error) {
      throw translate(error)
    }
  }

  help(turns: Turn[], signal: AbortSignal) {
    return this.ask(HelpSchema, helpPrompt(turns), 'low', signal)
  }

  review(turns: Turn[], signal: AbortSignal) {
    return this.ask(ReviewSchema, reviewPrompt(turns), 'medium', signal)
  }

  private async ask<T>(schema: z.ZodType<T>, prompt: string, effort: 'low' | 'medium', signal: AbortSignal): Promise<T> {
    try {
      const message = await this.client.beta.messages.parse(
        {
          ...FALLBACK,
          model: MODEL,
          max_tokens: 16000,
          output_config: { effort, format: betaZodOutputFormat(schema) },
          system: coachPrompt(this.setup),
          messages: [{ role: 'user', content: prompt }],
        },
        { signal },
      )
      if (message.stop_reason !== 'end_turn' || !message.parsed_output) {
        throw new Error(`No usable answer (${message.stop_reason})`)
      }
      return message.parsed_output
    } catch (error) {
      throw translate(error)
    }
  }
}

function translate(error: unknown) {
  const problem = problemOf(error)
  return problem ? new TutorError(problem) : error
}

function problemOf(error: unknown): Problem | null {
  if (error instanceof Anthropic.AuthenticationError) {
    return { text: 'Anthropic didn’t accept your API key. Check it and try again.', needsKey: true }
  }
  if (error instanceof Anthropic.PermissionDeniedError) {
    return { text: 'Your API key isn’t allowed to use this model. Try another key.', needsKey: true }
  }
  if (error instanceof Anthropic.RateLimitError) {
    return { text: 'You’ve reached your Anthropic rate limit. Wait a minute, then try again.' }
  }
  if (error instanceof Anthropic.APIConnectionError) {
    return { text: 'Can’t reach Anthropic. Check your connection, then try again.' }
  }
  if (error instanceof Anthropic.APIError && error.status) {
    return {
      text: error.status >= 500
        ? 'Anthropic is having trouble right now. Try again in a moment.'
        : `Anthropic refused the request: ${error.message}`,
    }
  }
  return null
}
