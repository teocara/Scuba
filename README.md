# Vivavoce

Learn a language by talking. You have spoken conversations with an AI partner,
and that's all there is: no typing, no flashcards, no lessons.

## How it works

1. Pick a language, your level and a situation, then tap **Start talking**.
2. Your partner speaks first. The microphone opens when they finish, and a pause
   ends your turn. You can cut in, ask for a slower repeat, or get help replying.
3. Afterwards you get a short review of what you said, and phrases to say aloud.
   Phrases you don't get to come back on the start screen, and your partner tries
   to give you a reason to use them next time.

The partner's words can be hidden, to practise listening.

## What you need

- **Chrome, Edge or Safari.** Firefox has no speech recognition.
- **An Anthropic API key** from the [Claude Console](https://platform.claude.com/settings/keys).
  The app asks for it the first time. Conversations are billed to that account,
  so set a spending limit. The model, Claude Opus 5.6, requires 30-day data
  retention on the account.

## Privacy

There is no backend. The API key, settings and practice phrases stay in the
browser's `localStorage`, unencrypted. What is said goes to Anthropic as text.
Speech recognition is done by the browser, and most browsers send the audio to
their vendor (Google, Apple or Microsoft) for that.

Because each person uses their own key, never build a key into the app: anyone
could read it. To offer the app without asking people for a key, put a server
with sign-in between the app and Anthropic.

## Development

```bash
npm install
npm run dev      # the microphone works on localhost, or over https
npm test
npm run lint
npm run build
```

Pushing to `main` deploys to GitHub Pages.

| File | What it does |
| --- | --- |
| `src/lib/conversation.ts` | Turn-taking between the two speakers |
| `src/lib/speech.ts` | Browser speech recognition and voices |
| `src/lib/tutor.ts` | Prompts and calls to Claude |
| `src/lib/options.ts` | Languages, levels and situations |
