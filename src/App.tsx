
import { useEffect, useMemo, useRef, useState } from 'react'
import {
  BookOpen, Layers, Library, UserRound, Sun, Moon, Volume2,
  ChevronRight, Check, X, RotateCcw, VolumeX, Star, Flame,
  Download, Upload, Target, CalendarDays, Trophy, Globe2,
  Pencil, Sprout, Rocket, Headphones, MessageCircle, Sparkles,
} from 'lucide-react'
import {
  parseVocabularyCsv,
  getWordsForLanguage,
  getUniqueWords,
  getTranslation,
  getAvailableTranslationLanguages,
  getLanguageVoice,
  getProgressStorageKey,
  type Language,
  type Word,
} from './vocabulary'
import './App.css'

type Section = 'learn' | 'categories' | 'dictionary' | 'profile'
type Feedback = { correct: boolean; message: string }
type Streak = { count: number; lastDay: string }

const CSV_PATH = '/data/flashy-vocabulary.csv'

const KEYS = {
  goal: 'flashy-daily-goal-v1',
  autoSpeech: 'flashy-auto-speech-v1',
  dark: 'flashy-dark-mode-v1',
  name: 'flashy-user-name-v1',
  onboarding: 'flashy-onboarding-complete-v1',
  language: 'flashy-study-language-v1',
  interface: 'flashy-interface-language-v1',
}

const LANGUAGE_LABELS: Record<Language, string> = {
  bg: 'Български',
  en: 'English',
  es: 'Español',
}
const LANGUAGE_WELCOME: Record<Language, { greeting: string; initials: string }> = {
  bg: { greeting: 'ЗДРАВЕЙ!', initials: 'BG' },
  en: { greeting: 'HELLO!', initials: 'EN' },
  es: { greeting: '¡HOLA!', initials: 'ES' },
}
const CATEGORY_TRANSLATIONS: Record<string, Record<Language, string>> = {
  'Основни и ежедневни думи': {
    bg: 'Основни и ежедневни думи',
    en: 'Basic and Everyday Words',
    es: 'Palabras básicas y cotidianas',
  },
  'Прилагателни': {
    bg: 'Прилагателни',
    en: 'Adjectives',
    es: 'Adjetivos',
  },
  'Дом и домакинство': {
    bg: 'Дом и домакинство',
    en: 'Home and Household',
    es: 'Hogar y tareas domésticas',
  },
  'Работа и професии': {
    bg: 'Работа и професии',
    en: 'Work and Professions',
    es: 'Trabajo y profesiones',
  },
  'Хора и семейство': {
    bg: 'Хора и семейство',
    en: 'People and Family',
    es: 'Personas y familia',
  },
  'Време, числа и места': {
    bg: 'Време, числа и места',
    en: 'Time, Numbers and Places',
    es: 'Tiempo, números y lugares',
  },
  'Животни': {
    bg: 'Животни',
    en: 'Animals',
    es: 'Animales',
  },
  'Дрехи и аксесоари': {
    bg: 'Дрехи и аксесоари',
    en: 'Clothes and Accessories',
    es: 'Ropa y accesorios',
  },
  'Тяло и здраве': {
    bg: 'Тяло и здраве',
    en: 'Body and Health',
    es: 'Cuerpo y salud',
  },
  'Други': {
    bg: 'Други',
    en: 'Other',
    es: 'Otros',
  },
  'Цветове': {
    bg: 'Цветове',
    en: 'Colours',
    es: 'Colores',
  },
  'Глаголи': {
    bg: 'Глаголи',
    en: 'Verbs',
    es: 'Verbos',
  },
  'Храни, напитки и заведения': {
    bg: 'Храни, напитки и заведения',
    en: 'Food, Drinks and Restaurants',
    es: 'Comida, bebidas y restaurantes',
  },
}

const GOAL_OPTIONS = [
  { value: 5, icon: Sprout },
  { value: 10, icon: Star },
  { value: 20, icon: Flame },
  { value: 30, icon: Rocket },
  { value: 50, icon: Trophy },
]

const TEXT: Record<Language, Record<string, string>> = {
  bg: {
    loading: 'Зареждаме речника...',
    wait: 'Моля, изчакай малко.',
    loadError: 'Не успяхме да заредим речника',
    checkCsv: 'Провери public/data/flashy-vocabulary.csv.',
    welcome: 'ДОБРЕ ДОШЪЛ В FLASHY',
    adventure: 'Твоето езиково приключение започва тук.',
    welcomeText: 'Малко нови думи всеки ден. Постоянен напредък и увереност.',
    onboardingFooter: 'Една дума днес. Една крачка напред утре.',
    visualCaption: 'УЧИ · СЛУШАЙ · РАСТИ',
    visualDescription: 'Илюстрация за изучаване на езици',
    studyLanguage: 'Език, който искаш да научиш',
    interfaceLanguage: 'Език на интерфейса',
    dailyGoal: 'Твоята дневна цел',
    startJourney: 'Започни своето пътешествие',
    learn: 'Учи',
    categories: 'Категории',
    dictionary: 'Моят речник',
    profile: 'Профил',
    hello: 'Време е за учене',
    learnDaily: 'Учи нови думи всеки ден с Flashy.',
    todayGoal: 'ТВОЯТА ДНЕВНА ЦЕЛ',
    goalDone: 'Днешната цел е изпълнена!',
    goalText: 'Малко по малко, всеки ден.',
    learnedToday: 'Научени нови думи днес',
    left: 'Остават',
    chooseGoal: 'Избери дневна цел',
    session: 'ТВОЯТА УЧЕБНА СЕСИЯ',
    ready: 'Готов ли си за нови думи?',
    waiting: 'думи очакват да бъдат научени.',
    startLearning: 'Започни да учиш',
    reviewWords: 'ПРЕГОВОР НА ДУМИ',
    listen: 'Чуй произношението',
    check: 'Провери отговора',
    continue: 'Продължи',
    finishSession: 'Приключи сесията',
    congratulations: 'БРАВО!',
    reviewFinished: 'Преговорът приключи!',
    sessionFinished: 'Учебната сесия приключи!',
    reviewDone: 'Страхотно, направи своя преговор.',
    totalLearned: 'Научени думи общо',
    home: 'Към началото',
    chooseTopic: 'Избери тема и започни учебна сесия с нейните думи.',
    newWords: 'нови от',
    words: 'думи',
    library: 'МОЯТА БИБЛИОТЕКА',
    allRemain: 'Всички думи остават в твоята лична библиотека.',
    search: 'Търси дума или превод...',
    learned: 'Научена',
    new: 'Нова',
    favorite: 'Любима дума',
    noWords: 'Няма намерени думи.',
    shown: 'Показани',
    of: 'от',
    yourSpace: 'ТВОЕТО ПРОСТРАНСТВО',
    progressSettings: 'Твоят напредък и лични настройки.',
    nickname: 'Име/Никнейм',
    namePlaceholder: 'Как да те наричаме?',
    myProgress: 'Моят напредък',
    review: 'Преговор',
    learnedWords: 'НАУЧЕНИ ДУМИ',
    remainingWords: 'ОСТАВАЩИ ДУМИ',
    totalDictionary: 'ОБЩ РЕЧНИК',
    progress: 'НАПРЕДЪК',
    completed: 'ОБЩО ЗАВЪРШЕН РЕЧНИК',
    consecutive: 'Последователни дни',
    daysStarted: 'Дни от началото',
    favorites: 'Любими думи',
    dailyTarget: 'Дневна цел',
    dailySetting: 'Дневна учебна цел',
    dailySettingText: 'Избери колко нови думи да учиш всеки ден.',
    backup: 'Резервно копие',
    backupText: 'Запази прогреса си във файл или възстанови предишен архив.',
    export: 'Експортирай',
    restore: 'Възстанови',
    reviewLearned: 'Преговор на научените думи',
    reviewText: 'Повтори думите, които вече си научил. Преговорът не променя твоя напредък.',
    startReview: 'Започни преговор',
    favoriteWords: 'Любими думи',
    markedWords: 'отбелязани думи.',
    reviewFavorites: 'Преговор на любими',
    save: 'Запази',
    saved: 'Настройките са запазени.',
    chooseInterface: 'Избери език на интерфейса.',
    goalReached: 'Браво! Днешната ти цел е изпълнена!',
    keepLearning: 'Продължи да учиш',
    finishToday: 'Приключи за днес',
    correct: '¡Muy bien! 🎉',
    incorrect: 'Грешен отговор. Правилният отговор е:',
    goalMessage: 'думи на ден',
    languageConflictTitle: 'Не можеш да избереш този език',
    languageConflict: 'Езикът за изучаване и езикът на интерфейса не могат да бъдат един и същ.',
    noLanguageWords: 'Все още няма думи за този език в речника.',
    categoryHeading: 'ТВОЯТ РЕЧНИК',
  },
  en: {
    loading: 'Loading vocabulary...',
    wait: 'Please wait a moment.',
    loadError: 'Could not load the vocabulary',
    checkCsv: 'Check public/data/flashy-vocabulary.csv.',
    welcome: 'WELCOME TO FLASHY',
    adventure: 'Your language-learning journey starts here.',
    welcomeText: 'A few new words every day. Steady progress and confidence.',
    onboardingFooter: 'One word today. One step forward tomorrow.',
    visualCaption: 'LEARN · LISTEN · GROW',
    visualDescription: 'Language learning illustration',
    studyLanguage: 'Language you want to learn',
    interfaceLanguage: 'Interface language',
    dailyGoal: 'Your daily goal',
    startJourney: 'Start your journey',
    learn: 'Learn',
    categories: 'Categories',
    dictionary: 'My dictionary',
    profile: 'Profile',
    hello: 'Time to learn',
    learnDaily: 'Learn new words every day with Flashy.',
    todayGoal: 'YOUR DAILY GOAL',
    goalDone: 'Today’s goal completed!',
    goalText: 'Little by little, every day.',
    learnedToday: 'New words learned today',
    left: 'Left',
    chooseGoal: 'Choose a daily goal',
    session: 'YOUR LEARNING SESSION',
    ready: 'Ready for new words?',
    waiting: 'words are waiting to be learned.',
    startLearning: 'Start learning',
    reviewWords: 'WORD REVIEW',
    listen: 'Listen to pronunciation',
    check: 'Check answer',
    continue: 'Continue',
    finishSession: 'Finish session',
    congratulations: 'WELL DONE!',
    reviewFinished: 'Review completed!',
    sessionFinished: 'Learning session completed!',
    reviewDone: 'Great job completing your review.',
    totalLearned: 'Total words learned',
    home: 'Back to home',
    chooseTopic: 'Choose a topic and start a learning session.',
    newWords: 'new out of',
    words: 'words',
    library: 'MY LIBRARY',
    allRemain: 'All words stay in your personal library.',
    search: 'Search for a word or translation...',
    learned: 'Learned',
    new: 'New',
    favorite: 'Favorite word',
    noWords: 'No words found.',
    shown: 'Showing',
    of: 'of',
    yourSpace: 'YOUR SPACE',
    progressSettings: 'Your progress and personal settings.',
    nickname: 'Name/Nickname',
    namePlaceholder: 'What should we call you?',
    myProgress: 'My progress',
    review: 'Review',
    learnedWords: 'WORDS LEARNED',
    remainingWords: 'WORDS REMAINING',
    totalDictionary: 'TOTAL DICTIONARY',
    progress: 'PROGRESS',
    completed: 'DICTIONARY COMPLETED',
    consecutive: 'Consecutive days',
    daysStarted: 'Days since starting',
    favorites: 'Favorite words',
    dailyTarget: 'Daily goal',
    dailySetting: 'Daily learning goal',
    dailySettingText: 'Choose how many new words to learn every day.',
    backup: 'Backup',
    backupText: 'Save your progress to a file or restore a previous backup.',
    export: 'Export',
    restore: 'Restore',
    reviewLearned: 'Review learned words',
    reviewText: 'Repeat words you have already learned. Review does not change your progress.',
    startReview: 'Start review',
    favoriteWords: 'Favorite words',
    markedWords: 'marked words.',
    reviewFavorites: 'Review favorites',
    save: 'Save',
    saved: 'Settings saved.',
    chooseInterface: 'Choose your interface language.',
    goalReached: 'Well done! You reached today’s goal!',
    keepLearning: 'Keep learning',
    finishToday: 'Finish for today',
    correct: '¡Muy bien! 🎉',
    incorrect: 'Incorrect. The correct answer is:',
    goalMessage: 'words per day',
    languageConflictTitle: 'You can’t select this language',
    languageConflict: 'The language you learn and the interface language cannot be the same.',
    noLanguageWords: 'There are no words for this language in the dictionary yet.',
    categoryHeading: 'YOUR DICTIONARY',
  },
  es: {
    loading: 'Cargando el vocabulario...',
    wait: 'Por favor, espera un momento.',
    loadError: 'No se pudo cargar el vocabulario',
    checkCsv: 'Comprueba public/data/flashy-vocabulary.csv.',
    welcome: 'BIENVENIDO A FLASHY',
    adventure: 'Tu aventura de aprendizaje empieza aquí.',
    welcomeText: 'Unas pocas palabras nuevas cada día. Progreso constante.',
    onboardingFooter: 'Una palabra hoy. Un paso adelante mañana.',
    visualCaption: 'APRENDE · ESCUCHA · CRECE',
    visualDescription: 'Ilustración para aprender idiomas',
    studyLanguage: 'Idioma que quieres aprender',
    interfaceLanguage: 'Idioma de la interfaz',
    dailyGoal: 'Tu objetivo diario',
    startJourney: 'Comenzar tu aventura',
    learn: 'Aprender',
    categories: 'Categorías',
    dictionary: 'Mi diccionario',
    profile: 'Perfil',
    hello: 'Es hora de aprender',
    learnDaily: 'Aprende palabras nuevas cada día con Flashy.',
    todayGoal: 'TU OBJETIVO DIARIO',
    goalDone: '¡Objetivo de hoy completado!',
    goalText: 'Poco a poco, cada día.',
    learnedToday: 'Palabras nuevas aprendidas hoy',
    left: 'Quedan',
    chooseGoal: 'Elige un objetivo diario',
    session: 'TU SESIÓN DE APRENDIZAJE',
    ready: '¿Listo para aprender palabras nuevas?',
    waiting: 'palabras esperan a ser aprendidas.',
    startLearning: 'Empezar a aprender',
    reviewWords: 'REPASO DE PALABRAS',
    listen: 'Escuchar pronunciación',
    check: 'Comprobar respuesta',
    continue: 'Continuar',
    finishSession: 'Terminar sesión',
    congratulations: '¡ENHORABUENA!',
    reviewFinished: '¡Repaso terminado!',
    sessionFinished: '¡Sesión terminada!',
    reviewDone: 'Muy bien, has completado el repaso.',
    totalLearned: 'Total de palabras aprendidas',
    home: 'Volver al inicio',
    chooseTopic: 'Elige un tema y empieza una sesión.',
    newWords: 'nuevas de',
    words: 'palabras',
    library: 'MI BIBLIOTECA',
    allRemain: 'Todas las palabras permanecen en tu biblioteca.',
    search: 'Buscar palabra o traducción...',
    learned: 'Aprendida',
    new: 'Nueva',
    favorite: 'Palabra favorita',
    noWords: 'No se han encontrado palabras.',
    shown: 'Mostrando',
    of: 'de',
    yourSpace: 'TU ESPACIO',
    progressSettings: 'Tu progreso y tus ajustes personales.',
    nickname: 'Nombre/Alias',
    namePlaceholder: '¿Cómo te llamamos?',
    myProgress: 'Mi progreso',
    review: 'Repaso',
    learnedWords: 'PALABRAS APRENDIDAS',
    remainingWords: 'PALABRAS PENDIENTES',
    totalDictionary: 'DICCIONARIO TOTAL',
    progress: 'PROGRESO',
    completed: 'DICCIONARIO COMPLETADO',
    consecutive: 'Días consecutivos',
    daysStarted: 'Días desde el inicio',
    favorites: 'Palabras favoritas',
    dailyTarget: 'Objetivo diario',
    dailySetting: 'Objetivo diario de aprendizaje',
    dailySettingText: 'Elige cuántas palabras nuevas quieres aprender cada día.',
    backup: 'Copia de seguridad',
    backupText: 'Guarda tu progreso o restaura una copia anterior.',
    export: 'Exportar',
    restore: 'Restaurar',
    reviewLearned: 'Repasar palabras aprendidas',
    reviewText: 'Repite las palabras que ya has aprendido. El repaso no cambia tu progreso.',
    startReview: 'Empezar repaso',
    favoriteWords: 'Palabras favoritas',
    markedWords: 'palabras marcadas.',
    reviewFavorites: 'Repasar favoritas',
    save: 'Guardar',
    saved: 'Ajustes guardados.',
    chooseInterface: 'Elige el idioma de la interfaz.',
    goalReached: '¡Enhorabuena! ¡Has alcanzado tu objetivo de hoy!',
    keepLearning: 'Seguir aprendiendo',
    finishToday: 'Terminar por hoy',
    correct: '¡Muy bien! 🎉',
    incorrect: 'Respuesta incorrecta. La respuesta correcta es:',
    goalMessage: 'palabras al día',
    languageConflictTitle: 'No puedes elegir este idioma',
    languageConflict: 'El idioma que estudias y el idioma de la interfaz no pueden ser el mismo.',
    noLanguageWords: 'Todavía no hay palabras para este idioma en el diccionario.',
    categoryHeading: 'TU DICCIONARIO',
  },
}

 

function readStorage<T>(key: string, fallback: T): T {
  try {
    const value = localStorage.getItem(key)
    return value !== null ? JSON.parse(value) as T : fallback
  } catch {
    return fallback
  }
}

function validLanguage(value: string): value is Language {
  return value === 'es' || value === 'en' || value === 'bg'
}

function todayKey() {
  const date = new Date()
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
}

function yesterdayKey() {
  const date = new Date()
  date.setDate(date.getDate() - 1)
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
}

function shuffle<T>(items: T[]): T[] {
  const result = [...items]
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[result[i], result[j]] = [result[j], result[i]]
  }
  return result
}

function readProgress<T>(type: string, language: Language, fallback: T): T {
  return readStorage(getProgressStorageKey(type, language), fallback)
}

function saveProgress(type: string, language: Language, value: unknown) {
  try {
    localStorage.setItem(
      getProgressStorageKey(type, language),
      JSON.stringify(value),
    )
  } catch {
    console.warn(`Неуспешно запазване: ${type}`)
  }
}

/* -------------------------------------------------------
   Централно управляван компонент за дневната цел
------------------------------------------------------- */

function GoalPicker({
  value,
  onChange,
  language,
  open,
  onOpenChange,
  dropdownId,
}: {
  value: number
  onChange: (value: number) => void
  language: Language
  open: boolean
  onOpenChange: (open: boolean) => void
  dropdownId: string
}) {
  const selected = GOAL_OPTIONS.find(item => item.value === value) ?? GOAL_OPTIONS[1]
  const Icon = selected.icon
  const unit = TEXT[language].goalMessage

  return (
    <div className="goal-picker" data-dropdown-id={dropdownId}>
      <button
        type="button"
        className={`goal-picker-trigger ${open ? 'is-open' : ''}`}
        onClick={() => onOpenChange(!open)}
        aria-expanded={open}
      >
        <span className="goal-picker-selected">
          <span className="goal-picker-icon"><Icon size={20} /></span>
          <span><strong>{selected.value} {unit}</strong></span>
        </span>
        <ChevronRight className={open ? 'picker-chevron rotated' : 'picker-chevron'} size={19} />
      </button>

      {open && (
        <div className="goal-picker-options">
          {GOAL_OPTIONS.map(option => {
            const OptionIcon = option.icon
            return (
              <button
                type="button"
                key={option.value}
                className={`goal-picker-option ${value === option.value ? 'chosen' : ''}`}
                onClick={() => {
                  onChange(option.value)
                  onOpenChange(false)
                }}
              >
                <span className="goal-picker-icon"><OptionIcon size={19} /></span>
                <span className="goal-picker-option-text">
                  <strong>{option.value} {unit}</strong>
                </span>
                {value === option.value && <Check size={19} />}
              </button>
            )
          })}
        </div>
      )}
    </div>
  )
}

/* -------------------------------------------------------
   Централно управляван компонент за избор на език
------------------------------------------------------- */

function LanguagePicker({
  value,
  onChange,
  excludedLanguage,
  onBlocked,
  conflictMessage,
  open,
  onOpenChange,
  dropdownId,
}: {
  value: Language
  onChange: (language: Language) => void
  excludedLanguage?: Language
  onBlocked?: () => void
  conflictMessage?: { title: string; message: string }
  open: boolean
  onOpenChange: (open: boolean) => void
  dropdownId: string
}) {
  const availableLanguages = ['es', 'en', 'bg'] as Language[]

  return (
    <div className="language-picker" data-dropdown-id={dropdownId}>
      <button
        type="button"
        className={`language-picker-trigger ${open ? 'is-open' : ''}`}
        onClick={() => onOpenChange(!open)}
        aria-expanded={open}
      >
        <span className={`language-menu-flag flag-${value}`} />
        <span className="language-picker-current">
          {LANGUAGE_LABELS[value]}
        </span>
        <ChevronRight size={18} />
      </button>

      {open && (
        <div className="language-picker-menu">
          <div className="language-picker-options" role="listbox">
            {availableLanguages.map(language => (
              <button
                type="button"
                key={language}
                className={`language-picker-option ${value === language ? 'selected' : ''} ${language === excludedLanguage ? 'unavailable' : ''}`}
                aria-disabled={language === excludedLanguage}
                onClick={() => {
                  if (language === excludedLanguage) {
                    onBlocked?.()
                    return
                  }

                  onChange(language)
                  onOpenChange(false)
                }}
              >
                <span className={`language-menu-flag flag-${language}`} />
                <span>{LANGUAGE_LABELS[language]}</span>
                {value === language && <Check size={18} />}
              </button>
            ))}
          </div>

          {conflictMessage && (
            <div className="language-conflict-message" role="alert">
              <strong>{conflictMessage.title}</strong>
              <span>{conflictMessage.message}</span>
            </div>
          )}
        </div>
      )}
    </div>
  )
}

function App() {
  const initialStudy = readStorage<string>(KEYS.language, 'es')
  const safeInitialStudy: Language = validLanguage(initialStudy) ? initialStudy : 'es'
  const initialInterface = readStorage<string>(KEYS.interface, 'bg')
  const safeInitialInterface: Language =
    validLanguage(initialInterface) && initialInterface !== safeInitialStudy
      ? initialInterface
      : getAvailableTranslationLanguages(safeInitialStudy)[0]

  const [activeSection, setActiveSection] = useState<Section>('learn')
  const [allWords, setAllWords] = useState<Word[]>([])
  const [dataFormat, setDataFormat] = useState<'legacy' | 'multilingual'>('legacy')
  const [isLoading, setIsLoading] = useState(true)
  const [loadError, setLoadError] = useState<string | null>(null)

  const [studyLanguage, setStudyLanguage] = useState<Language>(safeInitialStudy)
  const [interfaceLanguage, setInterfaceLanguage] = useState<Language>(safeInitialInterface)

  const [languageMessage, setLanguageMessage] = useState('')
  const [languageMessageDropdownId, setLanguageMessageDropdownId] = useState<string | null>(null)

  /* Централно състояние за всички падащи менюта */
  const [openDropdownId, setOpenDropdownId] = useState<string | null>(null)

  const dropdownTimerRef = useRef<number | null>(null)

  const [learnedIds, setLearnedIds] = useState<string[]>(() =>
    readProgress('learned', safeInitialStudy, []),
  )
  const [dailyGoal, setDailyGoal] = useState<number | null>(() =>
    readStorage(KEYS.goal, null),
  )
  const [favorites, setFavorites] = useState<string[]>(() =>
    readProgress('favorites', safeInitialStudy, []),
  )
  const [history, setHistory] = useState<Record<string, number>>(() =>
    readProgress('history', safeInitialStudy, {}),
  )
  const [streak, setStreak] = useState<Streak>(() =>
    readProgress('streak', safeInitialStudy, { count: 0, lastDay: '' }),
  )
  const [startedDate, setStartedDate] = useState<string>(() =>
    readProgress('started', safeInitialStudy, ''),
  )

  const [userName, setUserName] = useState(() => readStorage(KEYS.name, ''))
  const [autoSpeech, setAutoSpeech] = useState(() => readStorage(KEYS.autoSpeech, true))
  const [isDarkMode, setIsDarkMode] = useState(() => readStorage(KEYS.dark, false))
  const [onboardingComplete, setOnboardingComplete] = useState(() =>
    readStorage(KEYS.onboarding, false),
  )

  const [setupGoal, setSetupGoal] = useState(10)
  const [setupLanguage, setSetupLanguage] = useState<Language>('es')
  const [setupInterface, setSetupInterface] = useState<Language>('bg')

  const [queue, setQueue] = useState<string[]>([])
  const [pendingQueue, setPendingQueue] = useState<string[] | null>(null)
  const [sessionSize, setSessionSize] = useState(0)
  const [selectedAnswer, setSelectedAnswer] = useState<string | null>(null)
  const [feedback, setFeedback] = useState<Feedback | null>(null)
  const [isLearning, setIsLearning] = useState(false)
  const [isReview, setIsReview] = useState(false)
  const [sessionCategory, setSessionCategory] = useState<string | null>(null)

  const [searchTerm, setSearchTerm] = useState('')
  const [showGoalCelebration, setShowGoalCelebration] = useState(false)
  const [goalCelebrationPending, setGoalCelebrationPending] = useState(false)
  const [profileTab, setProfileTab] = useState<'overview' | 'review'>('overview')
  const [nameDraft, setNameDraft] = useState(userName)
  const [isEditingName, setIsEditingName] = useState(!userName)
  const importRef = useRef<HTMLInputElement>(null)

  const t = (key: string) => TEXT[interfaceLanguage][key] ?? key
  const setupT = (key: string) => TEXT[setupInterface][key] ?? key

  function categoryLabel(category: string) {
    return CATEGORY_TRANSLATIONS[category]?.[interfaceLanguage] ?? category
  }

  /* -------------------------------------------------------
     Централно управление на падащите менюта
  ------------------------------------------------------- */

  function hideLanguageMessage() {
    setLanguageMessage('')
    setLanguageMessageDropdownId(null)
  }

  function closeDropdown() {
    if (dropdownTimerRef.current !== null) {
      window.clearTimeout(dropdownTimerRef.current)
      dropdownTimerRef.current = null
    }

    setOpenDropdownId(null)
    hideLanguageMessage()
  }

  function openDropdown(id: string) {
    if (dropdownTimerRef.current !== null) {
      window.clearTimeout(dropdownTimerRef.current)
    }

    hideLanguageMessage()
    setOpenDropdownId(id)

    dropdownTimerRef.current = window.setTimeout(() => {
      setOpenDropdownId(current => current === id ? null : current)
      dropdownTimerRef.current = null
    }, 10000)
  }

  function showLanguageMessage(message: string, dropdownId: string) {
    if (dropdownTimerRef.current !== null) {
      window.clearTimeout(dropdownTimerRef.current)
    }

    setLanguageMessage(message)
    setLanguageMessageDropdownId(dropdownId)
    setOpenDropdownId(dropdownId)

    dropdownTimerRef.current = window.setTimeout(() => {
      setOpenDropdownId(current => current === dropdownId ? null : current)
      setLanguageMessage(current => current === message ? '' : current)
      setLanguageMessageDropdownId(current => current === dropdownId ? null : current)
      dropdownTimerRef.current = null
    }, 20000)
  }

  function toggleDropdown(id: string, open: boolean) {
    if (open) {
      if (openDropdownId === id) {
        closeDropdown()
      } else {
        openDropdown(id)
      }
    } else if (openDropdownId === id) {
      closeDropdown()
    }
  }

  /* Затваряне при външен клик и Escape */
  useEffect(() => {
    function handlePointerDown(event: PointerEvent) {
      if (!openDropdownId) return

      const target = event.target
      if (!(target instanceof Element)) return

      const dropdown = target.closest('[data-dropdown-id]')
      const clickedDropdownId = dropdown?.getAttribute('data-dropdown-id')

      if (clickedDropdownId !== openDropdownId) {
        closeDropdown()
      }
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        closeDropdown()
      }
    }

    document.addEventListener('pointerdown', handlePointerDown)
    document.addEventListener('keydown', handleKeyDown)

    return () => {
      document.removeEventListener('pointerdown', handlePointerDown)
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [openDropdownId])

  /* Почистване на таймерите при напускане на приложението */
  useEffect(() => {
    return () => {
      if (dropdownTimerRef.current !== null) {
        window.clearTimeout(dropdownTimerRef.current)
      }
    }
  }, [])

  useEffect(() => {
    let cancelled = false

    async function loadVocabulary() {
      try {
        const response = await fetch(CSV_PATH)
        if (!response.ok) throw new Error(`Грешка при зареждане: ${response.status}`)

        const parsed = parseVocabularyCsv(await response.text())
        if (!cancelled) {
          setAllWords(parsed.words)
          setDataFormat(parsed.format)
        }
      } catch (error) {
        if (!cancelled) {
          setLoadError(error instanceof Error ? error.message : 'Неизвестна грешка.')
        }
      } finally {
        if (!cancelled) setIsLoading(false)
      }
    }

    void loadVocabulary()
    return () => { cancelled = true }
  }, [])

  useEffect(() => {
    saveProgress('learned', studyLanguage, learnedIds)
    saveProgress('favorites', studyLanguage, favorites)
    saveProgress('history', studyLanguage, history)
    saveProgress('streak', studyLanguage, streak)
    saveProgress('started', studyLanguage, startedDate)

    const values: [string, unknown][] = [
      [KEYS.goal, dailyGoal],
      [KEYS.name, userName],
      [KEYS.autoSpeech, autoSpeech],
      [KEYS.dark, isDarkMode],
      [KEYS.onboarding, onboardingComplete],
      [KEYS.language, studyLanguage],
      [KEYS.interface, interfaceLanguage],
    ]

    values.forEach(([key, value]) => {
      try {
        localStorage.setItem(key, JSON.stringify(value))
      } catch {
        console.warn(`Неуспешно запазване: ${key}`)
      }
    })
  }, [
    learnedIds, favorites, history, streak, startedDate, dailyGoal,
    userName, autoSpeech, isDarkMode, onboardingComplete,
    studyLanguage, interfaceLanguage,
  ])

  const words = useMemo(
    () => getWordsForLanguage(allWords, studyLanguage, dataFormat),
    [allWords, studyLanguage, dataFormat],
  )

  const dictionaryWords = useMemo(
    () => words,
    [words],
  )

  const studyWords = useMemo(
    () => getUniqueWords(dictionaryWords),
    [dictionaryWords],
  )

  const categories = useMemo(() => {
    const grouped = new Map<string, Set<string>>()
    dictionaryWords.forEach(word => {
      if (!grouped.has(word.category)) grouped.set(word.category, new Set())
      grouped.get(word.category)?.add(word.learningId)
    })
    return [...grouped.entries()]
      .map(([name, ids]) => ({ name, count: ids.size }))
      .sort((a, b) => categoryLabel(a.name).localeCompare(categoryLabel(b.name)))
  }, [dictionaryWords, interfaceLanguage])

  const currentWord = studyWords.find(word => word.learningId === queue[0])
  const correctTranslation = currentWord
    ? getTranslation(currentWord, interfaceLanguage)
    : ''

  const answerOptions = useMemo(() => {
    if (!currentWord) return []

    const translations = [...new Set(
      studyWords.map(word => getTranslation(word, interfaceLanguage)),
    )].filter(Boolean)

    const distractors = shuffle(
      translations.filter(item => item !== getTranslation(currentWord, interfaceLanguage)),
    ).slice(0, 3)

    return shuffle([getTranslation(currentWord, interfaceLanguage), ...distractors])
  }, [currentWord, studyWords, interfaceLanguage])

  
  const learnedCount = studyWords.filter(word =>
    learnedIds.includes(word.learningId),
  ).length
  const totalCount = studyWords.length
  const remainingCount = Math.max(0, totalCount - learnedCount)
  const overallProgress = totalCount ? Math.round(learnedCount / totalCount * 100) : 0

  const today = todayKey()
  const todayLearned = history[today] ?? 0
  const goalProgress = dailyGoal
    ? Math.min(100, Math.round(todayLearned / dailyGoal * 100))
    : 0
  const goalReached = !!dailyGoal && todayLearned >= dailyGoal

  const daysSinceStart = startedDate
    ? Math.max(
        1,
        Math.floor(
          (new Date(`${today}T00:00:00`).getTime() -
            new Date(`${startedDate}T00:00:00`).getTime()) / 86400000,
        ) + 1,
      )
    : 0

  const filteredDictionary = dictionaryWords.filter(word => {
    const search = searchTerm.trim().toLowerCase()
    return !search ||
      word.word.toLowerCase().includes(search) ||
      getTranslation(word, interfaceLanguage).toLowerCase().includes(search) ||
      categoryLabel(word.category).toLowerCase().includes(search)
  })

  function speakWord(word: string) {
    if (!('speechSynthesis' in window)) return

    window.speechSynthesis.cancel()
    const utterance = new SpeechSynthesisUtterance(word)
    utterance.lang = getLanguageVoice(studyLanguage)
    utterance.rate = 0.85

    const voice = window.speechSynthesis.getVoices().find(
      item => item.lang.toLowerCase() === getLanguageVoice(studyLanguage).toLowerCase(),
    )

    if (voice) utterance.voice = voice
    window.speechSynthesis.speak(utterance)
  }

  useEffect(() => {
    if (isLearning && !isReview && autoSpeech && currentWord && !feedback) {
      const timer = window.setTimeout(() => speakWord(currentWord.word), 250)
      return () => window.clearTimeout(timer)
    }
  }, [currentWord?.learningId, isLearning, isReview, autoSpeech, feedback])

  function finishOnboarding() {
    if (setupLanguage === setupInterface) {
      showLanguageMessage(setupT('languageConflict'), 'onboarding-study')
      return
    }

    const chosenStudy = setupLanguage
    const chosenInterface = setupInterface

    setStudyLanguage(chosenStudy)
    setInterfaceLanguage(chosenInterface)
    setDailyGoal(setupGoal)
    setStartedDate(today)
    setOnboardingComplete(true)
    closeDropdown()
    setActiveSection('learn')
  }

  function startSession(
    source: Word[],
    review = false,
    category: string | null = null,
  ) {
    const unique = getUniqueWords(source)
    const available = unique.filter(word =>
      review
        ? learnedIds.includes(word.learningId)
        : !learnedIds.includes(word.learningId),
    )
    const selected = shuffle(available).slice(0, 10)

    setQueue(selected.map(word => word.learningId))
    setPendingQueue(null)
    setSessionSize(selected.length)
    setSelectedAnswer(null)
    setFeedback(null)
    setIsLearning(true)
    setIsReview(review)
    setSessionCategory(category)
    setActiveSection('learn')
    setShowGoalCelebration(false)
    setGoalCelebrationPending(false)
  }

  function stopSession() {
    setIsLearning(false)
    setQueue([])
    setPendingQueue(null)
    setFeedback(null)
    setSelectedAnswer(null)
    setIsReview(false)
    setSessionCategory(null)
  }

  function changeStudyLanguage(newLanguage: Language) {
    if (newLanguage === studyLanguage) return

    if (newLanguage === interfaceLanguage) {
      showLanguageMessage(TEXT[interfaceLanguage].languageConflict, 'header-study')
      return
    }

    setLearnedIds(readProgress('learned', newLanguage, []))
    setFavorites(readProgress('favorites', newLanguage, []))
    setHistory(readProgress('history', newLanguage, {}))
    setStreak(readProgress('streak', newLanguage, { count: 0, lastDay: '' }))
    setStartedDate(readProgress('started', newLanguage, ''))

    setStudyLanguage(newLanguage)
    hideLanguageMessage()
    stopSession()

    try {
      localStorage.setItem(KEYS.language, JSON.stringify(newLanguage))
    } catch {
      console.warn('Неуспешно запазване на езиковите настройки.')
    }
  }

  function changeInterfaceLanguage(newInterface: Language) {
    if (newInterface === interfaceLanguage) return

    if (newInterface === studyLanguage) {
      showLanguageMessage(TEXT[interfaceLanguage].languageConflict, 'profile-interface')
      return
    }

    hideLanguageMessage()
    setInterfaceLanguage(newInterface)

    try {
      localStorage.setItem(KEYS.interface, JSON.stringify(newInterface))
    } catch {
      console.warn('Неуспешно запазване на езиковите настройки.')
    }
  }

  function recordNewWord(id: string) {
    if (learnedIds.includes(id)) return

    setLearnedIds(previous => previous.includes(id) ? previous : [...previous, id])

    const count = (history[today] ?? 0) + 1
    setHistory(previous => ({ ...previous, [today]: count }))

    setStreak(previous => ({
      count: previous.lastDay === today
        ? previous.count
        : previous.lastDay === yesterdayKey()
          ? previous.count + 1
          : 1,
      lastDay: today,
    }))

    if (!startedDate) setStartedDate(today)

    if (dailyGoal && count >= dailyGoal && (history[today] ?? 0) < dailyGoal) {
      setGoalCelebrationPending(true)
    }
  }

  function playAnswerFeedback(correct: boolean) {
    try {
      if ('vibrate' in navigator) navigator.vibrate(correct ? 60 : [45, 40, 45])
    } catch {
      // Вибрацията не се поддържа от всички устройства.
    }

    if (!autoSpeech) return

    try {
      const context = new window.AudioContext()
      const startTime = context.currentTime
      const notes = correct
        ? [{ frequency: 660, time: 0, duration: 0.13 }, { frequency: 880, time: 0.14, duration: 0.2 }]
        : [{ frequency: 330, time: 0, duration: 0.15 }, { frequency: 260, time: 0.19, duration: 0.19 }]

      notes.forEach(note => {
        const oscillator = context.createOscillator()
        const gain = context.createGain()
        oscillator.type = 'sine'
        oscillator.frequency.value = note.frequency
        gain.gain.setValueAtTime(0.0001, startTime + note.time)
        gain.gain.exponentialRampToValueAtTime(0.13, startTime + note.time + 0.025)
        gain.gain.exponentialRampToValueAtTime(0.0001, startTime + note.time + note.duration)
        oscillator.connect(gain)
        gain.connect(context.destination)
        oscillator.start(startTime + note.time)
        oscillator.stop(startTime + note.time + note.duration)
      })

      window.setTimeout(() => { void context.close() }, 700)
    } catch {
      // Звуковите ефекти са незадължителни.
    }
  }

  function checkAnswer() {
    if (!currentWord || !selectedAnswer || feedback) return

    const correct = selectedAnswer === correctTranslation
    const remainingQueue = queue.slice(1)

    playAnswerFeedback(correct)

    if (correct) {
      if (!isReview) recordNewWord(currentWord.learningId)
      setPendingQueue(remainingQueue)
      setFeedback({ correct: true, message: t('correct') })
    } else {
      setPendingQueue([...remainingQueue, currentWord.learningId])
      setFeedback({
        correct: false,
        message: `${t('incorrect')} ${correctTranslation}`,
      })
    }
  }

  function nextCard() {
    if (pendingQueue !== null) setQueue(pendingQueue)
    setPendingQueue(null)
    setSelectedAnswer(null)
    setFeedback(null)

    if (goalCelebrationPending) {
      setGoalCelebrationPending(false)
      setShowGoalCelebration(true)
    }
  }

  function toggleFavorite(id: string) {
    setFavorites(previous => previous.includes(id)
      ? previous.filter(item => item !== id)
      : [...previous, id],
    )
  }

  function navigate(section: Section) {
    setActiveSection(section)
    if (section !== 'learn') stopSession()
    setSearchTerm('')
    closeDropdown()
  }

  function saveProfileName() {
    const cleaned = nameDraft.trim()
    setUserName(cleaned)
    setNameDraft(cleaned)
    setIsEditingName(false)
  }

  function exportBackup() {
    const progressByLanguage: Record<string, unknown> = {}

    ;(['es', 'en', 'bg'] as Language[]).forEach(language => {
      progressByLanguage[language] = {
        learnedIds: readProgress('learned', language, []),
        favorites: readProgress('favorites', language, []),
        history: readProgress('history', language, {}),
        streak: readProgress('streak', language, { count: 0, lastDay: '' }),
        startedDate: readProgress('started', language, ''),
      }
    })

    const backup = {
      version: 2,
      exportedAt: new Date().toISOString(),
      progressByLanguage,
      learnedIds,
      dailyGoal,
      favorites,
      history,
      streak,
      startedDate,
      userName,
      studyLanguage,
      interfaceLanguage,
    }

    const blob = new Blob([JSON.stringify(backup, null, 2)], {
      type: 'application/json',
    })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `flashy-backup-${today}.json`
    link.click()
    URL.revokeObjectURL(url)
  }

  async function importBackup(file?: File) {
    if (!file) return

    try {
      const data = JSON.parse(await file.text())

      if (data.progressByLanguage && typeof data.progressByLanguage === 'object') {
        ;(['es', 'en', 'bg'] as Language[]).forEach(language => {
          const progress = data.progressByLanguage[language]
          if (!progress) return
          saveProgress('learned', language, progress.learnedIds ?? [])
          saveProgress('favorites', language, progress.favorites ?? [])
          saveProgress('history', language, progress.history ?? {})
          saveProgress('streak', language, progress.streak ?? { count: 0, lastDay: '' })
          saveProgress('started', language, progress.startedDate ?? '')
        })
      } else if (Array.isArray(data.learnedIds) && Array.isArray(data.favorites)) {
        const language = validLanguage(data.studyLanguage) ? data.studyLanguage : 'es'
        saveProgress('learned', language, data.learnedIds)
        saveProgress('favorites', language, data.favorites)
        saveProgress('history', language, data.history ?? {})
        saveProgress('streak', language, data.streak ?? { count: 0, lastDay: '' })
        saveProgress('started', language, data.startedDate ?? '')
      } else {
        throw new Error('Файлът не е валиден архив на Flashy.')
      }

      if (typeof data.dailyGoal === 'number') setDailyGoal(data.dailyGoal)

      if (typeof data.userName === 'string') {
        setUserName(data.userName)
        setNameDraft(data.userName)
        setIsEditingName(!data.userName)
      }

      const importedStudy: Language =
        validLanguage(data.studyLanguage) ? data.studyLanguage : studyLanguage
      const importedInterface: Language =
        validLanguage(data.interfaceLanguage) && data.interfaceLanguage !== importedStudy
          ? data.interfaceLanguage
          : getAvailableTranslationLanguages(importedStudy)[0]

      setStudyLanguage(importedStudy)
      setInterfaceLanguage(importedInterface)
      setLearnedIds(readProgress('learned', importedStudy, data.learnedIds ?? []))
      setFavorites(readProgress('favorites', importedStudy, data.favorites ?? []))
      setHistory(readProgress('history', importedStudy, data.history ?? {}))
      setStreak(readProgress('streak', importedStudy, data.streak ?? { count: 0, lastDay: '' }))
      setStartedDate(readProgress('started', importedStudy, data.startedDate ?? ''))
      stopSession()
      closeDropdown()
      hideLanguageMessage()

      alert('Архивът е възстановен успешно.')
    } catch (error) {
      alert(error instanceof Error ? error.message : 'Неуспешно възстановяване.')
    }
  }

  const navigation = [
    { id: 'learn' as Section, label: t('learn'), icon: BookOpen },
    { id: 'categories' as Section, label: t('categories'), icon: Layers },
    { id: 'dictionary' as Section, label: t('dictionary'), icon: Library },
    { id: 'profile' as Section, label: t('profile'), icon: UserRound },
  ]

  if (isLoading) {
    return (
      <div className="app-container">
        <main className="main-content">
          <section className="welcome-card">
            <h2>{t('loading')}</h2>
            <p>{t('wait')}</p>
          </section>
        </main>
      </div>
    )
  }

  if (loadError) {
    return (
      <div className="app-container">
        <main className="main-content">
          <section className="welcome-card">
            <h2>{t('loadError')}</h2>
            <p>{loadError}</p>
            <p>{t('checkCsv')}</p>
          </section>
        </main>
      </div>
    )
  }

  if (!onboardingComplete) {
    return (
      <div className={`app-container onboarding-container ${isDarkMode ? 'dark-mode' : ''}`}>
        <main className="onboarding-main">
          <section className="onboarding-card">
            <div className="onboarding-brand">
              <div className="brand-icon">
                <img src="/pwa-192x192.png" alt="Flashy" />
              </div>
              <span>Flashy</span>
              <span className="onboarding-brand-caption">VOCABULARY</span>
            </div>

            <div className="onboarding-visual" aria-label={setupT('visualDescription')}>
              <div className="onboarding-visual-glow" />
              <div className="onboarding-visual-orbit onboarding-orbit-one" />
              <div className="onboarding-visual-orbit onboarding-orbit-two" />

              <div className="onboarding-language-card onboarding-language-card-es">
                <span className="onboarding-language-flag">ES</span>
                <span>Español</span>
              </div>
              <div className="onboarding-language-card onboarding-language-card-en">
                <span className="onboarding-language-flag">EN</span>
                <span>English</span>
              </div>
              <div className="onboarding-language-card onboarding-language-card-bg">
                <span className="onboarding-language-flag">BG</span>
                <span>Български</span>
              </div>

              <div className="onboarding-speech onboarding-speech-left">
                <MessageCircle size={15} />
                <span>{LANGUAGE_WELCOME[setupInterface].greeting}</span>
              </div>
              <div className="onboarding-speech onboarding-speech-right">
                <span>Hello!</span>
                <MessageCircle size={15} />
              </div>

              <div className="onboarding-globe">
                <Globe2 size={48} strokeWidth={1.35} />
              </div>
              <div className="onboarding-book">
                <BookOpen size={25} strokeWidth={1.7} />
              </div>
              <div className="onboarding-headphones">
                <Headphones size={24} strokeWidth={1.8} />
              </div>
              <Sparkles className="onboarding-sparkle onboarding-sparkle-one" size={17} />
              <Sparkles className="onboarding-sparkle onboarding-sparkle-two" size={12} />
              <span className="onboarding-visual-caption">{setupT('visualCaption')}</span>
            </div>

            <div className="onboarding-welcome">
  <span className="eyebrow">{setupT('welcome')}</span>
  <h1>
    {setupInterface === 'bg'
      ? 'ЗДРАВЕЙ!'
      : setupInterface === 'en'
        ? 'HELLO!'
        : setupInterface === 'es'?'¡HOLA!':'HELLO!'
    }
  </h1>
  <h2>{setupT('adventure')}</h2>
  <p>{setupT('welcomeText')}</p>
</div>
            <div className="onboarding-divider">
              <span /><Globe2 size={15} /><span />
            </div>

            <div className="onboarding-form">
              <label>{setupT('studyLanguage')}</label>
              <div className="onboarding-language-picker">
                <LanguagePicker
                  value={setupLanguage}
                  onChange={next => {
                    setSetupLanguage(next)
                                  }}
                  excludedLanguage={setupInterface}
                  onBlocked={() => showLanguageMessage(setupT('languageConflict'), 'onboarding-study')}
                  conflictMessage={languageMessageDropdownId === 'onboarding-study' ? {
                    title: setupT('languageConflictTitle'),
                    message: languageMessage,
                  } : undefined}
                  open={openDropdownId === 'onboarding-study'}
                  onOpenChange={open => toggleDropdown('onboarding-study', open)}
                  dropdownId="onboarding-study"
                />
              </div>

              <label>{setupT('interfaceLanguage')}</label>
              <div className="onboarding-language-picker">
                <LanguagePicker
                  value={setupInterface}
                  onChange={next => {
                    setSetupInterface(next)
                                  }}
                  excludedLanguage={setupLanguage}
                  onBlocked={() => showLanguageMessage(setupT('languageConflict'), 'onboarding-interface')}
                  conflictMessage={languageMessageDropdownId === 'onboarding-interface' ? {
                    title: setupT('languageConflictTitle'),
                    message: languageMessage,
                  } : undefined}
                  open={openDropdownId === 'onboarding-interface'}
                  onOpenChange={open => toggleDropdown('onboarding-interface', open)}
                  dropdownId="onboarding-interface"
                />
              </div>

              <label>{setupT('dailyGoal')}</label>
              <GoalPicker
                value={setupGoal}
                onChange={setSetupGoal}
                language={setupInterface}
                open={openDropdownId === 'onboarding-goal'}
                onOpenChange={open => toggleDropdown('onboarding-goal', open)}
                dropdownId="onboarding-goal"
              />

              <button className="primary-button onboarding-start-button" onClick={finishOnboarding}>
                {TEXT[setupInterface].startJourney}
                <ChevronRight size={19} />
              </button>

              <p className="onboarding-footer">
                {setupT('onboardingFooter')}
              </p>
            </div>
          </section>
        </main>
      </div>
    )
  }

  return (
    <div className={`app-container ${isDarkMode ? 'dark-mode' : ''} ${isLearning ? 'session-mode' : ''}`}>
      <header className="app-header">
        <div className="brand">
          <img className="brand-logo" src="/pwa-192x192.png" alt="Flashy" />
          <div className="brand-name">Flashy</div>
        </div>

        <div className="header-actions">
          <LanguagePicker
            value={studyLanguage}
            onChange={changeStudyLanguage}
            excludedLanguage={interfaceLanguage}
            onBlocked={() => showLanguageMessage(TEXT[interfaceLanguage].languageConflict, 'header-study')}
            conflictMessage={languageMessageDropdownId === 'header-study' ? {
              title: t('languageConflictTitle'),
              message: languageMessage,
            } : undefined}
            open={openDropdownId === 'header-study'}
            onOpenChange={open => toggleDropdown('header-study', open)}
            dropdownId="header-study"
          />

          <button
            className="icon-button"
            onClick={() => setAutoSpeech(value => !value)}
            aria-label="Toggle sound"
            title={autoSpeech ? 'Sound off' : 'Sound on'}
          >
            {autoSpeech ? <Volume2 size={19} /> : <VolumeX size={19} />}
          </button>

          <button
            className="theme-toggle"
            onClick={() => setIsDarkMode(value => !value)}
            aria-label="Toggle theme"
          >
            {isDarkMode ? <Sun size={20} /> : <Moon size={20} />}
          </button>
        </div>
      </header>

      <main className={`main-content ${isLearning ? 'session-main-content' : ''}`}>

        {activeSection === 'learn' && (
          <>
            {!isLearning && (
             <section className="welcome-card">
  <div className="welcome-decoration" aria-hidden="true">
    {studyLanguage.toUpperCase()}
  </div>

  <div className="welcome-content">
    <span className="eyebrow">
      {LANGUAGE_WELCOME[interfaceLanguage].greeting}
    </span>

    <h1>{t('hello')}</h1>

    <p>{t('learnDaily')}</p>
  </div>

  <div className={`flag-letters flag-letters-${studyLanguage} flag-${studyLanguage}`}>
  {LANGUAGE_WELCOME[studyLanguage].initials}
</div>
</section>
            )}

            {!isLearning && (
              <>
                <section className="progress-card daily-goal-card">
                  <div className="progress-header">
                    <div>
                      <span className="card-label">{t('todayGoal').toUpperCase()}</span>
                      <h2>{goalReached ? t('goalDone') : t('goalText')}</h2>
                    </div>
                    <div className="goal-icon"><Target size={25} /></div>
                  </div>

                  <div className="goal-numbers">
                    <strong>{todayLearned} / {dailyGoal ?? '—'}</strong>
                    <span>{goalProgress}%</span>
                  </div>

                  <div className="progress-track">
                    <div className="progress-fill" style={{ width: `${goalProgress}%` }} />
                  </div>

                  <div className="progress-footer">
                    <span>{t('learnedToday')}</span>
                    <span>{dailyGoal ? `${t('left')} ${Math.max(0, dailyGoal - todayLearned)}` : t('chooseGoal')}</span>
                  </div>

                  {!dailyGoal && (
                    <div className="home-goal-picker">
                      <GoalPicker
                        value={10}
                        onChange={setDailyGoal}
                        language={interfaceLanguage}
                        open={openDropdownId === 'home-goal'}
                        onOpenChange={open => toggleDropdown('home-goal', open)}
                        dropdownId="home-goal"
                      />
                    </div>
                  )}
                </section>

                <section className="daily-card">
                  <div className="daily-card-icon"><BookOpen size={24} /></div>
                  <div className="daily-card-content">
                    <span className="card-label">{t('session').toUpperCase()}</span>
                    <h2>{t('ready')}</h2>
                    <p>{remainingCount} {t('waiting')}</p>
                  </div>
                  <button className="primary-button" onClick={() => startSession(studyWords)} disabled={!remainingCount}>
                    {t('startLearning')} <ChevronRight size={18} />
                  </button>
                </section>
              </>
            )}

            {isLearning && currentWord && (
              <section className="quiz-card">
                <div className="quiz-header">
                  <span className="card-label">
                    {isReview ? t('reviewWords') : sessionCategory ? categoryLabel(sessionCategory).toUpperCase() : t('session').toUpperCase()}
                  </span>
                  <span className="quiz-counter">{sessionSize - queue.length + 1}/{sessionSize}</span>
                </div>

                <div className="session-progress">
                  <div style={{ width: `${sessionSize ? (sessionSize - queue.length) / sessionSize * 100 : 0}%` }} />
                </div>

                <div className="word-display">
                  <span className="word-category">{categoryLabel(currentWord.category)}</span>
                  <h2>{currentWord.word}</h2>
                  <button className="pronunciation-button" onClick={() => speakWord(currentWord.word)}>
                    <Volume2 size={20} /> {t('listen')}
                  </button>
                </div>

                <div className="answer-options">
                  {answerOptions.map((option, index) => {
                    const selected = selectedAnswer === option
                    let className = 'answer-option-button'

                    if (feedback && option === correctTranslation) {
                      className += ' correct-answer'
                    } else if (feedback && selected && !feedback.correct) {
                      className += ' incorrect-answer'
                    } else if (selected) {
                      className += ' selected'
                    }

                    return (
                      <button
                        key={`${option}-${index}`}
                        className={className}
                        disabled={!!feedback}
                        onClick={() => setSelectedAnswer(option)}
                      >
                        <span className="answer-letter">{String.fromCharCode(65 + index)}</span>
                        <span>{option}</span>
                        {feedback && option === correctTranslation && <Check size={18} />}
                        {feedback && selected && !feedback.correct && <X size={18} />}
                      </button>
                    )
                  })}
                </div>

                {feedback && (
                  <div className={`answer-feedback ${feedback.correct ? 'feedback-correct' : 'feedback-wrong'}`}>
                    {feedback.correct ? <Check size={20} /> : <X size={20} />}
                    <span>{feedback.message}</span>
                  </div>
                )}

                {!feedback ? (
                  <button
                    className="primary-button check-answer-button"
                    disabled={!selectedAnswer || answerOptions.length !== 4}
                    onClick={checkAnswer}
                  >
                    {t('check')}
                  </button>
                ) : (
                  <button className="primary-button check-answer-button" onClick={nextCard}>
                    {t('continue')} <ChevronRight size={18} />
                  </button>
                )}

                <button className="text-button" onClick={stopSession}>{t('finishSession')}</button>
              </section>
            )}

            {isLearning && !currentWord && (
              <section className="daily-card session-finished">
                <div className="daily-card-icon"><Trophy size={24} /></div>
                <div className="daily-card-content">
                  <span className="card-label">{t('congratulations')}</span>
                  <h2>{isReview ? t('reviewFinished') : t('sessionFinished')}</h2>
                  <p>{isReview ? t('reviewDone') : `${t('totalLearned')}: ${learnedCount} ${t('of')} ${totalCount}.`}</p>
                </div>
                <button className="primary-button" onClick={stopSession}>{t('home')}</button>
              </section>
            )}

            {studyWords.length === 0 && (
              <section className="empty-state">{t('noLanguageWords')}</section>
            )}
          </>
        )}

        {activeSection === 'categories' && (
          <section className="section-content">
            <div className="section-heading">
              <span className="eyebrow">{t('categoryHeading')}</span>
              <h1>{t('categories')}</h1>
              <p>{t('chooseTopic')}</p>
            </div>

            <div className="dictionary-list">
              {categories.map(category => {
                const categoryWords = dictionaryWords.filter(word => word.category === category.name)
                const available = getUniqueWords(categoryWords).filter(
                  word => !learnedIds.includes(word.learningId),
                ).length

                return (
                  <button
                    className="dictionary-item category-item"
                    key={category.name}
                    onClick={() => startSession(categoryWords, false, category.name)}
                  >
                    <div>
                      <h3>{categoryLabel(category.name)}</h3>
                      <span>{available} {t('newWords')} {category.count} {t('words')}</span>
                    </div>
                    <ChevronRight size={20} />
                  </button>
                )
              })}
            </div>
          </section>
        )}

        {activeSection === 'dictionary' && (
          <section className="section-content">
            <div className="section-heading">
              <span className="eyebrow">{t('library').toUpperCase()}</span>
              <h1>{t('dictionary')}</h1>
              <p>{t('allRemain')}</p>
            </div>

            <input
              className="dictionary-search"
              type="search"
              placeholder={t('search')}
              value={searchTerm}
              onChange={event => setSearchTerm(event.target.value)}
            />

            <div className="dictionary-list">
              {filteredDictionary.map(word => {
                const learned = learnedIds.includes(word.learningId)
                const favorite = favorites.includes(word.learningId)
                const translation = getTranslation(word, interfaceLanguage)

                return (
                  <div className="dictionary-item" key={word.id}>
                    <div className="dictionary-word">
                      <h3>{word.word}</h3>
                      <span>{translation}</span>
                      <small>{categoryLabel(word.category)}</small>
                    </div>

                    <div className="dictionary-status">
                      {learned ? (
                        <span className="learned-label"><Check size={14} /> {t('learned')}</span>
                      ) : (
                        <span className="new-label">{t('new')}</span>
                      )}
                    </div>

                    <button
                      className={`dictionary-audio-button ${favorite ? 'favorite-active' : ''}`}
                      onClick={() => toggleFavorite(word.learningId)}
                      aria-label={t('favorite')}
                    >
                      <Star size={17} fill={favorite ? 'currentColor' : 'none'} />
                    </button>

                    <button
                      className="dictionary-audio-button"
                      onClick={() => speakWord(word.word)}
                      aria-label={`${t('listen')}: ${word.word}`}
                    >
                      <Volume2 size={18} />
                    </button>
                  </div>
                )
              })}

              {!filteredDictionary.length && <p className="empty-state">{t('noWords')}</p>}
            </div>

            <p className="dictionary-count">
              {t('shown')} {filteredDictionary.length} {t('of')} {dictionaryWords.length} {t('words')}
            </p>
          </section>
        )}

        {activeSection === 'profile' && (
          <section className="section-content">
            <div className="section-heading">
              <span className="eyebrow">{t('yourSpace')}</span>
              <h1>{t('profile')}</h1>
              <p>{t('progressSettings')}</p>
            </div>

            <div className="profile-name-card">
              <div className="profile-avatar"><UserRound size={27} /></div>
              <div className="profile-name-field">
                <label htmlFor="profile-name">{t('nickname')}</label>
                {isEditingName ? (
                  <div className="profile-name-edit">
                    <input
                      id="profile-name"
                      value={nameDraft}
                      onChange={event => setNameDraft(event.target.value)}
                      placeholder={t('namePlaceholder')}
                      maxLength={30}
                    />
                    <button
                      className="profile-name-action save-name-button"
                      onClick={saveProfileName}
                      aria-label={t('save')}
                      disabled={!nameDraft.trim()}
                    >
                      <Check size={19} />
                    </button>
                  </div>
                ) : (
                  <div className="profile-name-display">
                    <strong>{userName}</strong>
                    <button
                      className="profile-name-action"
                      onClick={() => {
                        setNameDraft(userName)
                        setIsEditingName(true)
                      }}
                      aria-label="Edit name"
                    >
                      <Pencil size={17} />
                    </button>
                  </div>
                )}
              </div>
            </div>

            <div className="profile-tabs">
              <button className={profileTab === 'overview' ? 'active' : ''} onClick={() => setProfileTab('overview')}>
                {t('myProgress')}
              </button>
              <button className={profileTab === 'review' ? 'active' : ''} onClick={() => setProfileTab('review')}>
                {t('review')}
              </button>
            </div>

            {profileTab === 'overview' ? (
              <>
                <div className="statistics-grid">
                  <div className="stat-card"><span className="card-label">{t('learnedWords')}</span><h2>{learnedCount}</h2></div>
                  <div className="stat-card"><span className="card-label">{t('remainingWords')}</span><h2>{remainingCount}</h2></div>
                  <div className="stat-card"><span className="card-label">{t('totalDictionary')}</span><h2>{totalCount}</h2></div>
                  <div className="stat-card"><span className="card-label">{t('progress')}</span><h2>{overallProgress}%</h2></div>
                </div>

                <div className="progress-card">
                  <span className="card-label">{t('completed')}</span>
                  <div className="progress-track profile-progress">
                    <div className="progress-fill" style={{ width: `${overallProgress}%` }} />
                  </div>
                  <div className="progress-footer">
                    <span>{learnedCount} {t('learned').toLowerCase()}</span>
                    <span>{remainingCount} {t('remainingWords').toLowerCase()}</span>
                  </div>
                </div>

                <div className="profile-info-grid">
                  <div className="info-card"><Flame size={22} /><strong>{streak.count}</strong><span>{t('consecutive')}</span></div>
                  <div className="info-card"><CalendarDays size={22} /><strong>{daysSinceStart || '—'}</strong><span>{t('daysStarted')}</span></div>
                  <div className="info-card"><Star size={22} /><strong>{favorites.length}</strong><span>{t('favorites')}</span></div>
                  <div className="info-card"><Target size={22} /><strong>{dailyGoal ?? '—'}</strong><span>{t('dailyTarget')}</span></div>
                </div>

                <div className="profile-goal-setting">
                  <div className="profile-setting-heading">
                    <div className="goal-icon"><Target size={22} /></div>
                    <div>
                      <strong>{t('dailySetting')}</strong>
                      <span>{t('dailySettingText')}</span>
                    </div>
                  </div>
                  <GoalPicker
                    value={dailyGoal ?? 10}
                    onChange={setDailyGoal}
                    language={interfaceLanguage}
                    open={openDropdownId === 'profile-goal'}
                    onOpenChange={open => toggleDropdown('profile-goal', open)}
                    dropdownId="profile-goal"
                  />
                </div>

                <div className="profile-goal-setting">
                  <div className="profile-setting-heading">
                    <div className="goal-icon"><Globe2 size={22} /></div>
                    <div>
                      <strong>{t('interfaceLanguage')}</strong>
                      <span>{t('chooseInterface')}</span>
                    </div>
                  </div>

                  <LanguagePicker
                    value={interfaceLanguage}
                    onChange={changeInterfaceLanguage}
                    excludedLanguage={studyLanguage}
                    onBlocked={() => showLanguageMessage(TEXT[interfaceLanguage].languageConflict, 'profile-interface')}
                    conflictMessage={languageMessageDropdownId === 'profile-interface' ? {
                      title: t('languageConflictTitle'),
                      message: languageMessage,
                    } : undefined}
                    open={openDropdownId === 'profile-interface'}
                    onOpenChange={open => toggleDropdown('profile-interface', open)}
                    dropdownId="profile-interface"
                  />
                </div>

                <div className="backup-card">
                  <h3>{t('backup')}</h3>
                  <p>{t('backupText')}</p>
                  <div className="backup-actions">
                    <button className="secondary-button" onClick={exportBackup}>
                      <Download size={17} /> {t('export')}
                    </button>
                    <button className="secondary-button" onClick={() => importRef.current?.click()}>
                      <Upload size={17} /> {t('restore')}
                    </button>
                  </div>
                  <input
                    ref={importRef}
                    type="file"
                    accept="application/json,.json"
                    hidden
                    onChange={event => {
                      void importBackup(event.target.files?.[0])
                      event.target.value = ''
                    }}
                  />
                </div>
              </>
            ) : (
              <>
                <div className="review-card">
                  <div className="daily-card-icon"><RotateCcw size={23} /></div>
                  <div>
                    <h2>{t('reviewLearned')}</h2>
                    <p>{t('reviewText')}</p>
                  </div>
                  <button
                    className="primary-button"
                    disabled={!learnedCount}
                    onClick={() => startSession(studyWords, true)}
                  >
                    {t('startReview')} <ChevronRight size={18} />
                  </button>
                </div>

                <div className="review-card">
                  <div className="daily-card-icon"><Star size={23} /></div>
                  <div>
                    <h2>{t('favoriteWords')}</h2>
                    <p>{favorites.length} {t('markedWords')}</p>
                  </div>
                  <button
                    className="primary-button"
                    disabled={!favorites.length}
                    onClick={() => startSession(
                      studyWords.filter(word => favorites.includes(word.learningId)),
                      true,
                    )}
                  >
                    {t('reviewFavorites')}
                  </button>
                </div>
              </>
            )}
          </section>
        )}
      </main>

      <nav className="bottom-navigation">
        {navigation.map(item => {
          const Icon = item.icon
          return (
            <button
              key={item.id}
              className={`nav-item ${activeSection === item.id ? 'active' : ''}`}
              onClick={() => navigate(item.id)}
            >
              <Icon size={21} />
              <span>{item.label}</span>
            </button>
          )
        })}
      </nav>

      {showGoalCelebration && (
        <div className="modal-backdrop">
          <div className="modal-card celebration-card">
            <div className="modal-icon"><Trophy size={30} /></div>
            <span className="eyebrow">¡ENHORABUENA!</span>
            <h2>{t('goalReached')}</h2>
            <p>{todayLearned}/{dailyGoal} {t('words')}. ¡Buen trabajo!</p>
            <button className="primary-button full-button" onClick={() => setShowGoalCelebration(false)}>
              {t('keepLearning')}
            </button>
            <button
              className="secondary-button full-button"
              onClick={() => {
                setShowGoalCelebration(false)
                stopSession()
              }}
            >
              {t('finishToday')}
            </button>
          </div>
        </div>
      )}
    </div>
  )
}

export default App
