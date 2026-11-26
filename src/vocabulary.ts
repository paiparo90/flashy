
export type Language = 'es' | 'en' | 'bg'

export type Word = {
  id: string
  word: string
  spanish: string
  english: string
  bulgarian: string
  category: string
  difficulty: string
  status: string
  wordType: string
  learningId: string
}

export type VocabularyData = {
  words: Word[]
  format: 'legacy' | 'multilingual'
}

export const LANGUAGES: Record<Language, string> = {
  es: 'Испански – Испания',
  en: 'Английски',
  bg: 'Български',
}

export const VOICE_LANGUAGES: Record<Language, string> = {
  es: 'es-ES',
  en: 'en-GB',
  bg: 'bg-BG',
}

const PREFIX: Record<Language, string> = {
  es: 'ES',
  en: 'EN',
  bg: 'BG',
}

const LEGACY_PROGRESS_KEYS: Record<string, string> = {
  learned: 'flashy-learned-learning-ids-v1',
  favorites: 'flashy-favorites-v1',
  history: 'flashy-daily-history-v1',
  streak: 'flashy-streak-v1',
  started: 'flashy-started-date-v1',
}

export function parseVocabularyCsv(text: string): VocabularyData {
  const rows: string[][] = []
  let row: string[] = []
  let field = ''
  let quoted = false

  for (let i = 0; i < text.length; i++) {
    const char = text[i]

    if (char === '"') {
      if (quoted && text[i + 1] === '"') {
        field += '"'
        i++
      } else {
        quoted = !quoted
      }
    } else if (char === ',' && !quoted) {
      row.push(field)
      field = ''
    } else if ((char === '\n' || char === '\r') && !quoted) {
      if (char === '\r' && text[i + 1] === '\n') i++

      row.push(field)

      if (row.some(value => value.trim())) {
        rows.push(row)
      }

      row = []
      field = ''
    } else {
      field += char
    }
  }

  if (field.length || row.length) {
    row.push(field)

    if (row.some(value => value.trim())) {
      rows.push(row)
    }
  }

  if (rows.length < 2) {
    throw new Error('CSV речникът е празен.')
  }

  const headers = rows[0].map((value, index) =>
    (index === 0 ? value.replace(/^\uFEFF/, '') : value).trim()
  )

  const required = [
    'ID',
    'Word',
    'Bulgarian',
    'Category',
    'Difficulty',
    'Status',
    'Word Type',
    'Learning ID',
  ]

  const missing = required.filter(column => !headers.includes(column))

  if (missing.length) {
    throw new Error(`Липсват колони: ${missing.join(', ')}`)
  }

  const multilingual =
    headers.includes('English') && headers.includes('Spanish')

  const column = (name: string) => headers.indexOf(name)

  const words: Word[] = rows.slice(1).map(values => {
    const get = (name: string) => {
      const index = column(name)
      return index >= 0 ? (values[index] ?? '').trim() : ''
    }

    const word = get('Word')

    return {
      id: get('ID'),
      word,
      spanish: multilingual ? get('Spanish') : word,
      english: multilingual ? get('English') : '',
      bulgarian: get('Bulgarian'),
      category: get('Category'),
      difficulty: get('Difficulty'),
      status: get('Status'),
      wordType: get('Word Type'),
      learningId: get('Learning ID'),
    }
  })

  const valid = words.filter(item =>
    item.id &&
    item.word &&
    item.bulgarian &&
    item.category &&
    item.learningId
  )

  if (!valid.length) {
    throw new Error('Не са намерени валидни записи в речника.')
  }

  // ID трябва да е уникален за всеки CSV запис.
  // Learning ID може да се повтаря умишлено.
  const ids = new Set<string>()

  for (const item of valid) {
    if (ids.has(item.id)) {
      throw new Error(`Открит е повторен ID: ${item.id}`)
    }

    ids.add(item.id)
  }

  if (multilingual) {
    const missingTranslations = valid.filter(item =>
      !item.spanish || !item.english || !item.bulgarian
    )

    if (missingTranslations.length) {
      throw new Error(
        `Има ${missingTranslations.length} записа без пълен превод.`
      )
    }
  }

  return {
    words: valid,
    format: multilingual ? 'multilingual' : 'legacy',
  }
}

export function getWordsForLanguage(
  words: Word[],
  language: Language,
  format: 'legacy' | 'multilingual',
): Word[] {
  if (format === 'legacy') {
    return language === 'es'
      ? words.filter(item => item.wordType.toLowerCase() === 'word')
      : []
  }

  // Включваме Word и Expression.
  // Един и същ Learning ID може да се среща в няколко категории.
  return words.filter(item =>
    item.id.startsWith(PREFIX[language])
  )
}

export function getUniqueWords(words: Word[]): Word[] {
  const unique = new Map<string, Word>()

  words.forEach(item => {
    if (!unique.has(item.learningId)) {
      unique.set(item.learningId, item)
    }
  })

  return [...unique.values()]
}

export function getTranslation(
  word: Word,
  language: Language,
): string {
  return word[
    language === 'es'
      ? 'spanish'
      : language === 'en'
        ? 'english'
        : 'bulgarian'
  ]
}

export function getAvailableTranslationLanguages(
  studyLanguage: Language,
): Language[] {
  return (['bg', 'en', 'es'] as Language[]).filter(
    language => language !== studyLanguage
  )
}

export function getLanguageVoice(language: Language): string {
  return VOICE_LANGUAGES[language]
}

export function getProgressStorageKey(
  type: string,
  language: Language,
): string {
  if (language === 'es' && LEGACY_PROGRESS_KEYS[type]) {
    return LEGACY_PROGRESS_KEYS[type]
  }

  return `flashy-${type}-${language}-v2`
}
