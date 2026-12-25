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

## Two versions

The same app is built in two ways:

| | On claude.ai | Standalone |
| --- | --- | --- |
| Build | `npm run build:artifact` | `npm run build` |
| Runs as | A Claude artifact | A website, on GitHub Pages |
| Claude is paid for by | The viewer's Claude plan | An Anthropic API key they enter |
| Voices | Claude's where the language is offered, else the device's | The device's |

The microphone needs a browser with speech recognition: Chrome, Edge or Safari.
The microphone opens by itself on each turn. If a phone refuses that, the app
switches to tapping Talk for each turn.
Where the browser can't listen (Firefox, the Claude apps, some phones), the app
takes speech through the phone keyboard's own microphone.

Swedish and Danish also have a voice that runs in the page itself, about 34 MB downloaded
once, plus 19 MB for the voice that explains things in English. iPhones use it because they can keep the browser's own speech silent. For
the artifact, publish `dist-artifact/voice/` beside `index.html`. It is Piper's
[lisa](https://huggingface.co/rhasspy/piper-voices/tree/main/sv/sv_SE/lisa/medium)
talesyntese (da_DK) and cori (en_GB) voices, with [eSpeak NG](https://github.com/espeak-ng/espeak-ng) (GPL-3.0) and
[ONNX Runtime](https://onnxruntime.ai) (MIT).

The artifact needs these capabilities declared: `sample`, `speech`, `tts` and
`ui` (`{"claims": "all"}`).

For the standalone version, get a key from the
[Claude Console](https://platform.claude.com/settings/keys) and set a spending
limit. Its model, Claude Opus 5.6, requires 30-day data retention on the account.

## Privacy

There is no backend. Settings, practice phrases and any API key stay
in the browser's `localStorage`, unencrypted. What is said goes to Anthropic as text.
Speech recognition is done by the browser, and most browsers send the audio to
their vendor (Google, Apple or Microsoft) for that.

Because each person uses their own key, never build a key into the app: anyone
could read it. To offer the app without asking people for a key, put a server
with sign-in between the app and Anthropic.

## Development

```bash
npm install
npm run voice    # once: gets the built-in voices
npm run dev      # the microphone works on localhost, or over https
npm test
npm run lint
npm run build
```

Pushing to `main` deploys to GitHub Pages.

| File | What it does |
| --- | --- |
| `src/lib/conversation.ts` | Turn-taking between the two speakers |
| `src/lib/speech.ts` | Speech recognition |
| `src/lib/voice.ts` | The partner's voice |
| `src/lib/built-in.ts`, `public/voice/` | The voice that runs in the page |
| `src/lib/tutor.ts` | Prompts, and what both versions share |
| `src/lib/plan-tutor.ts`, `plan.ts` | Claude through the viewer's plan |
| `src/lib/api-tutor.ts` | Claude through the API |
| `src/lib/options.ts` | Languages, levels and situations |
