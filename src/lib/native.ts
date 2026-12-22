const CODES = ['ar', 'cs', 'da', 'de', 'el', 'en', 'es', 'fi', 'fr', 'he', 'hi', 'hu', 'id', 'it', 'ja', 'ko', 'nl', 'no', 'pl', 'pt', 'ro', 'ru', 'sv', 'th', 'tr', 'uk', 'vi', 'zh']

const names = new Intl.DisplayNames('en', { type: 'language' })

export const nativeName = (code: string) => names.of(code) ?? code

/** Languages for explanations, always including the learner's current choice. */
export const nativeOptions = (current: string) =>
  [...new Set([...CODES, current])]
    .map((code) => ({ value: code, label: nativeName(code) }))
    .sort((a, b) => a.label.localeCompare(b.label))
