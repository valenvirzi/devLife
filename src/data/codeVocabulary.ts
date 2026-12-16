/**
 * Shared code-flavoured vocabulary per course tech (GDD 03). Reused by Word Rain
 * (`keywords`), Keyword Guess (`answers` and `validGuesses`) and Commit Match
 * (`symbols`). Tokens are code: they stay the same in every language.
 */

export interface TechVocabulary {
  /** Words that fall in Word Rain; case-sensitive, as written in the language. */
  keywords: readonly string[];
  /** Keyword Guess answers: 4-6 letters, A-Z, uppercase. */
  answers: readonly string[];
  /** Extra uppercase 4-6 letter words accepted as guesses (answers are always valid). */
  extraGuesses: readonly string[];
  /** Commit Match symbols (glyphs, operators, bracket pairs) for this tech. */
  symbols: readonly string[];
}

/** General dev symbols used by Job Tasks and as fallback filler. */
export const GENERAL_SYMBOLS: readonly string[] = [
  "=>", "->", "{}", "[]", "()", "<>", "&&", "||", "==", "!=", "++", "::", "//", "/*", "#!", "$()",
];

export const KEYWORD_GUESS_MIN_LENGTH = 4;
export const KEYWORD_GUESS_MAX_LENGTH = 6;

/** Words every tech accepts as a guess, so common dev words are never "unknown". */
export const SHARED_GUESSES: readonly string[] = [
  "ASYNC", "AWAIT", "BUILD", "CLASS", "CLONE", "CONST", "DEBUG", "DEPLOY", "ERROR", "FETCH",
  "FIXME", "FLAG", "FLOAT", "FRAME", "HOOK", "INDEX", "INPUT", "LINT", "LOGIC", "LOOP",
  "MERGE", "MODEL", "NODE", "NULL", "PATCH", "PARSE", "QUERY", "ROUTE", "SCOPE", "STACK",
  "STATE", "STYLE", "TABLE", "TOKEN", "TYPE", "VALUE", "VIEW", "WHILE", "YIELD",
];

export const CODE_VOCABULARY = {
  html: {
    keywords: ["div", "span", "href", "form", "input", "label", "header", "footer", "section", "table"],
    answers: ["LABEL", "INPUT", "FORM", "TABLE", "IMAGE", "ANCHOR", "BUTTON", "FOOTER"],
    extraGuesses: ["HEAD", "BODY", "LINK", "META", "TITLE", "LIST", "VIDEO", "AUDIO", "CANVAS", "MAIN", "NAV", "ASIDE", "ALT", "SRC", "ARTICLE", "HEADER", "SECTION"],
    symbols: ["</>", "<>", "</", "/>", "<!--", "&amp;", "#id", ".cls", "=\"\"", "{}"],
  },
  css: {
    keywords: ["flex", "grid", "margin", "padding", "color", "border", "display", "position", "hover", "z-index"],
    answers: ["FLEX", "GRID", "MARGIN", "BORDER", "COLOR", "FONT", "HOVER", "WIDTH"],
    extraGuesses: ["PADDING", "HEIGHT", "ALIGN", "ORDER", "SHADOW", "OPACITY", "TRANSFORM", "CURSOR", "FLOAT", "CLEAR", "ROOT", "AFTER", "BEFORE", "INSET", "GAP", "RADIUS", "RULE"],
    symbols: [".a", "#a", "::", ":hover", "{}", ";", "px", "rem", "%", "calc()", "var()", "!important"],
  },
  javaScript: {
    keywords: ["const", "let", "function", "return", "async", "await", "map", "filter", "Promise", "=>"],
    answers: ["CONST", "ASYNC", "AWAIT", "CLASS", "SUPER", "YIELD", "THROW", "CATCH", "SPREAD", "FILTER"],
    extraGuesses: ["ARRAY", "BREAK", "CASE", "DELETE", "EXPORT", "IMPORT", "FETCH", "MAP", "NULL", "THIS", "TRUE", "FALSE", "TYPEOF", "VOID", "WITH", "SWITCH", "REDUCE", "SPREAD", "CLOSURE"],
    symbols: ["=>", "===", "!==", "...", "?.", "??", "{}", "[]", "()", "`${}`", "&&", "||"],
  },
  typeScript: {
    keywords: ["interface", "type", "enum", "readonly", "generic", "unknown", "never", "as", "keyof", "Partial"],
    answers: ["ENUM", "TYPE", "NEVER", "UNION", "ASSERT", "INFER", "KEYOF", "TUPLE", "OMIT", "PICK"],
    extraGuesses: ["READONLY", "DECLARE", "NAMESPACE", "GENERIC", "ANY", "VOID", "AS", "INFER", "PARTIAL", "RECORD", "SATISFIES", "ABSTRACT", "PUBLIC", "STATIC", "EXTENDS", "IMPLEMENTS"],
    symbols: [":", "<T>", "?:", "|", "&", "as", "!", "<>", "[]", "=>", "{}", "keyof"],
  },
  sql: {
    keywords: ["SELECT", "FROM", "WHERE", "JOIN", "GROUP BY", "ORDER BY", "INSERT", "UPDATE", "DELETE", "INDEX"],
    answers: ["QUERY", "TABLE", "INDEX", "JOIN", "WHERE", "GROUP", "ORDER", "UNION", "LIMIT", "INSERT"],
    extraGuesses: ["SELECT", "UPDATE", "DELETE", "CREATE", "DROP", "ALTER", "COUNT", "FROM", "VIEW", "NULL", "HAVING", "VALUES", "SCHEMA", "TRIGGER", "ROLLUP", "ASC", "DESC", "LIKE", "AS"],
    symbols: ["*", "=", "<>", ">=", "<=", "%", "()", ";", "--", "IN", "AND", "OR"],
  },
  java: {
    keywords: ["class", "public", "static", "void", "final", "extends", "interface", "new", "try", "catch"],
    answers: ["CLASS", "FINAL", "STATIC", "PUBLIC", "THROW", "SUPER", "ARRAY", "OBJECT", "STRING", "THROWS"],
    extraGuesses: ["VOID", "NEW", "THIS", "TRY", "CATCH", "EXTENDS", "IMPORT", "PACKAGE", "ENUM", "BYTE", "CHAR", "LONG", "SHORT", "INT", "DOUBLE", "THROWS", "RECORD", "LAMBDA", "STREAM", "VOLATILE"],
    symbols: ["{}", "->", "::", "<T>", "@", "()", "[]", ";", "new", "&&", "||", "++"],
  },
  python: {
    keywords: ["def", "class", "import", "lambda", "yield", "with", "None", "self", "elif", "async"],
    answers: ["YIELD", "CLASS", "LAMBDA", "ASYNC", "AWAIT", "TRUE", "FALSE", "NONE", "WHILE", "PRINT"],
    extraGuesses: ["IMPORT", "FROM", "DEF", "ELIF", "ELSE", "EXCEPT", "FINALLY", "GLOBAL", "PASS", "RAISE", "RETURN", "TRY", "WITH", "ASSERT", "BREAK", "SELF", "DICT", "LIST", "TUPLE", "RANGE", "SLICE"],
    symbols: [":", "->", "**", "//", "[]", "{}", "()", "#", "\"\"\"", "==", "!=", "@"],
  },
  react: {
    keywords: ["useState", "useEffect", "props", "state", "hook", "JSX", "render", "memo", "context", "ref"],
    answers: ["PROPS", "STATE", "HOOK", "MEMO", "REFS", "RENDER", "EFFECT", "PORTAL", "LAZY", "MOUNT"],
    extraGuesses: ["JSX", "KEY", "FRAGMENT", "PORTAL", "LAZY", "ROUTER", "STORE", "EVENT", "CHILD", "MOUNT", "UNMOUNT", "COMPONENT", "ELEMENT", "TREE", "DOM", "UPDATE"],
    symbols: ["</>", "{}", "<>", "=>", "[]", "()", "{...}", "key", "ref", "&&", "?:", "/>"],
  },
  nextJS: {
    keywords: ["page", "layout", "route", "getServerSideProps", "Link", "Image", "middleware", "metadata", "fetch", "use client"],
    answers: ["PAGE", "ROUTE", "LAYOUT", "LINK", "IMAGE", "CACHE", "FETCH", "SERVER", "CLIENT", "STATIC"],
    extraGuesses: ["MIDDLE", "META", "LOADING", "ERROR", "NOTFOUND", "REDIRECT", "HEADERS", "COOKIES", "PARAMS", "SEGMENT", "RENDER", "EDGE", "API", "ACTION", "STREAM"],
    symbols: ["[id]", "[...]", "</>", "{}", "=>", "/", "@", "()", "<>", "app/", "use", "\"use\""],
  },
  tailwind: {
    keywords: ["flex", "grid", "p-4", "m-2", "text-lg", "bg-blue", "rounded", "shadow", "hover:", "md:"],
    answers: ["FLEX", "GRID", "ROUND", "SHADOW", "HOVER", "BORDER", "CLASS", "THEME", "TEXT", "SPACE"],
    extraGuesses: ["APPLY", "LAYER", "PURGE", "CONFIG", "PLUGIN", "DARK", "GROUP", "PEER", "RING", "BLUR", "FILL", "STROKE", "ASPECT", "ORDER", "SCREEN", "PADDING", "MARGIN"],
    symbols: ["p-4", "m-2", "w-full", "md:", "hover:", "dark:", "[]", "!", "/50", "-", "sm:", "lg:"],
  },
  spring: {
    keywords: ["Bean", "Autowired", "Service", "Controller", "Repository", "Component", "Entity", "Value", "Scheduled", "Transactional"],
    answers: ["BEAN", "ENTITY", "BOOT", "CONFIG", "SCOPE", "ASPECT", "INJECT", "VALUE", "PROXY", "WIRING"],
    extraGuesses: ["MODEL", "VIEW", "ROUTE", "BOOT", "STARTER", "ACTUATOR", "FILTER", "SECURITY", "CLOUD", "BATCH", "PROFILE", "CONTEXT", "SINGLETON", "LAZY", "INJECT", "AUTOWIRE"],
    symbols: ["@", "{}", "()", "->", "::", "<T>", ";", "@Bean", "${}", "#{}", "new", "{{}}"],
  },
  django: {
    keywords: ["model", "view", "template", "urls", "admin", "migrate", "forms", "queryset", "request", "render"],
    answers: ["MODEL", "VIEW", "ADMIN", "FORMS", "ROUTE", "QUERY", "RENDER", "MODELS", "SIGNAL", "SERIAL"],
    extraGuesses: ["TEMPLATE", "URLS", "SETTINGS", "SESSION", "CACHE", "MANAGE", "FIELD", "CLEAN", "SAVE", "DELETE", "FILTER", "ORM", "MIXIN", "TOKEN", "CSRF", "MIDDLE"],
    symbols: ["{% %}", "{{ }}", "__", "()", "[]", "{}", ":", "->", "@", "#", "**", "=="],
  },
  node: {
    keywords: ["require", "module", "exports", "process", "buffer", "stream", "fs", "path", "http", "npm"],
    answers: ["STREAM", "BUFFER", "EVENT", "MODULE", "EXPORT", "SERVER", "SOCKET", "CHUNK", "PIPE", "PATH"],
    extraGuesses: ["REQUIRE", "IMPORT", "LISTEN", "ROUTER", "CONSOLE", "TIMER", "WORKER", "SPAWN", "EMIT", "ASYNC", "AWAIT", "FETCH", "SOCKET", "PACKAGE", "SCRIPT", "READ", "WRITE", "FILE", "NPM"],
    symbols: ["=>", "{}", "()", "[]", "\"\"", "$", "./", "../", "&&", "||", "`${}`", "..."],
  },
  frontEnd: {
    keywords: ["DOM", "CSS", "HTML", "layout", "responsive", "event", "render", "bundle", "cache", "a11y"],
    answers: ["LAYOUT", "RENDER", "EVENT", "STYLE", "FRAME", "PIXEL", "BUNDLE", "CACHE", "SCROLL", "ROUTER"],
    extraGuesses: ["BROWSER", "CANVAS", "CLICK", "DRAG", "FOCUS", "FONT", "GRID", "HOVER", "IMAGE", "MODAL", "PAGE", "SCREEN", "THEME", "TOUCH", "WIDGET", "VIEWPORT", "ASSET", "SPRITE"],
    symbols: ["</>", "{}", "<>", "=>", "px", "rem", "#", ".", "%", "()", "[]", "@"],
  },
  backEnd: {
    keywords: ["API", "server", "route", "auth", "cache", "queue", "database", "REST", "token", "cron"],
    answers: ["SERVER", "CACHE", "QUEUE", "TOKEN", "ROUTE", "SOCKET", "SCHEMA", "BATCH", "WORKER", "PROXY"],
    extraGuesses: ["AUTH", "CRON", "REST", "ENDPOINT", "SOCKET", "STORE", "LOGGER", "MIGRATE", "SHARD", "LOCK", "HOOK", "PIPE", "STREAM", "HASH", "SALT", "REQUEST", "RESPONSE", "LATENCY"],
    symbols: ["{}", "[]", "()", "->", "=>", "::", "&&", "||", "200", "404", "500", "/"],
  },
  teamLead: {
    keywords: ["sprint", "backlog", "standup", "retro", "review", "roadmap", "scope", "mentor", "deadline", "blocker"],
    answers: ["SPRINT", "REVIEW", "SCOPE", "MENTOR", "BUDGET", "AGILE", "SCRUM", "STORY", "RETRO", "TEAM"],
    extraGuesses: ["BACKLOG", "STANDUP", "BLOCKER", "DEADLINE", "DELEGATE", "FEEDBACK", "GOAL", "PLAN", "RISK", "STORY", "EPIC", "TASK", "KANBAN", "VELOCITY", "ALIGN", "TRUST", "SYNC", "DEMO"],
    symbols: ["#", "@", "+1", "✓", "✗", "->", "=>", "[ ]", "[x]", "//", "TODO", "PR"],
  },
} as const satisfies Record<string, TechVocabulary>;

export type VocabularyTech = keyof typeof CODE_VOCABULARY;

export const VOCABULARY_TECHS = Object.keys(CODE_VOCABULARY) as VocabularyTech[];

export function hasVocabulary(tech: string): tech is VocabularyTech {
  return Object.prototype.hasOwnProperty.call(CODE_VOCABULARY, tech);
}

/** Vocabulary for a tech key; unknown techs fall back to a stable default. */
export function getVocabulary(tech?: string): TechVocabulary {
  return tech && hasVocabulary(tech) ? CODE_VOCABULARY[tech] : CODE_VOCABULARY.javaScript;
}

function isGuessable(word: string): boolean {
  return (
    word.length >= KEYWORD_GUESS_MIN_LENGTH &&
    word.length <= KEYWORD_GUESS_MAX_LENGTH &&
    /^[A-Z]+$/.test(word)
  );
}

/**
 * Words accepted as guesses for a tech: its answers, its extra guesses and the
 * shared dev words, restricted to 4-6 letters A-Z. Answers are always included.
 */
export function getValidGuesses(tech?: string): string[] {
  const vocabulary = getVocabulary(tech);
  const all = [
    ...vocabulary.answers,
    ...vocabulary.extraGuesses,
    ...SHARED_GUESSES,
  ].filter(isGuessable);
  return Array.from(new Set(all));
}

/** Answers that fit the 4-6 letter board for a tech. */
export function getGuessAnswers(tech?: string): string[] {
  return Array.from(new Set(getVocabulary(tech).answers.filter(isGuessable)));
}
