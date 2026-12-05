// A small tokenizer that colors code with the GitHub Dark Default palette.
// Pure: source text in, lines of colored spans out.

export const BG = '#0d1117'
export const FG = '#e6edf3'

const C = {
  comment: '#8b949e',
  keyword: '#ff7b72', // keywords and operators
  string: '#a5d6ff',
  constant: '#79c0ff', // numbers, true/false/null, builtins
  func: '#d2a8ff',
  type: '#ffa657', // classes and types, shell variables
  key: '#7ee787', // JSON keys
  plain: FG,
} as const

export type Span = { text: string; color: string }

type Lang = {
  lineComments: string[]
  blockComments: [string, string][]
  quotes: string[] // longest first
  keywords: Set<string>
  constants: Set<string>
  builtins: Set<string>
  capsAreTypes: boolean
  shell?: boolean
  json?: boolean
  stringPrefixes?: Set<string>
}

const words = (s: string) => new Set(s.split(/\s+/).filter(Boolean))

const LANGS: Record<string, Lang> = {
  python: {
    lineComments: ['#'],
    blockComments: [],
    quotes: ['"""', "'''", '"', "'"],
    keywords: words('and as assert async await break class continue def del elif else except finally for from global if import in is lambda nonlocal not or pass raise return try while with yield match case'),
    constants: words('True False None self cls'),
    builtins: words('print len range int str float list dict set tuple open isinstance super type enumerate zip map filter sorted min max sum abs any all repr hasattr getattr setattr input bytes bool object iter next round'),
    capsAreTypes: true,
    stringPrefixes: words('f r b u rb br fr rf F R B U'),
  },
  js: {
    lineComments: ['//'],
    blockComments: [['/*', '*/']],
    quotes: ['"', "'", '`'],
    keywords: words('break case catch class const continue debugger default delete do else export extends finally for function if import in instanceof let new return super switch throw try typeof var void while with yield async await of static get set from as interface type enum implements private public protected readonly declare namespace abstract keyof infer satisfies'),
    constants: words('true false null undefined NaN Infinity this'),
    builtins: words('string number boolean any unknown never object console Math JSON Promise Array Object'),
    capsAreTypes: true,
  },
  bash: {
    lineComments: ['#'],
    blockComments: [],
    quotes: ['"', "'"],
    keywords: words('if then else elif fi for while until do done case esac in function select time return exit break continue local export readonly declare unset source alias end set'),
    constants: words('true false'),
    builtins: words('echo cd printf read shift test eval exec trap wait kill pwd sudo'),
    capsAreTypes: false,
    shell: true,
  },
  clike: {
    lineComments: ['//'],
    blockComments: [['/*', '*/']],
    quotes: ['"', "'"],
    keywords: words('auto break case char const continue default do double else enum extern float for goto if inline int long register return short signed sizeof static struct switch typedef union unsigned void volatile while class namespace template typename public private protected virtual override new delete try catch throw using operator friend bool import package extends implements interface final abstract synchronized throws instanceof var foreach in out ref string object base readonly async await include define ifdef ifndef endif pragma'),
    constants: words('true false null nullptr NULL this'),
    builtins: words('printf malloc free std cout cin endl size_t System'),
    capsAreTypes: true,
  },
  go: {
    lineComments: ['//'],
    blockComments: [['/*', '*/']],
    quotes: ['"', "'", '`'],
    keywords: words('break case chan const continue default defer else fallthrough for func go goto if import interface map package range return select struct switch type var'),
    constants: words('true false nil iota'),
    builtins: words('int int8 int16 int32 int64 uint uint8 uint16 uint32 uint64 string bool byte rune error float32 float64 any len cap make new append panic recover print println copy delete close'),
    capsAreTypes: false,
  },
  rust: {
    lineComments: ['//'],
    blockComments: [['/*', '*/']],
    quotes: ['"'],
    keywords: words('as async await break const continue crate dyn else enum extern fn for if impl in let loop match mod move mut pub ref return static struct super trait type unsafe use where while'),
    constants: words('true false None Some Ok Err self Self'),
    builtins: words('i8 i16 i32 i64 i128 isize u8 u16 u32 u64 u128 usize f32 f64 bool char str String Vec Option Result Box'),
    capsAreTypes: true,
  },
  lua: {
    lineComments: ['--'],
    blockComments: [['--[[', ']]']],
    quotes: ['"', "'"],
    keywords: words('and break do else elseif end for function if in local not or repeat return then until while continue export type'),
    constants: words('true false nil self'),
    builtins: words('print pairs ipairs tostring tonumber require game workspace script math string table task'),
    capsAreTypes: false,
  },
  json: {
    lineComments: ['//'],
    blockComments: [['/*', '*/']],
    quotes: ['"'],
    keywords: new Set(),
    constants: words('true false null'),
    builtins: new Set(),
    capsAreTypes: false,
    json: true,
  },
}

const ALIASES: Record<string, string> = {
  python: 'python', py: 'python', python3: 'python', py3: 'python', ipython: 'python',
  javascript: 'js', js: 'js', jsx: 'js', mjs: 'js', cjs: 'js', typescript: 'js', ts: 'js', tsx: 'js',
  bash: 'bash', sh: 'bash', shell: 'bash', zsh: 'bash', fish: 'bash', console: 'bash', shellscript: 'bash',
  c: 'clike', cpp: 'clike', 'c++': 'clike', cc: 'clike', h: 'clike', hpp: 'clike', cxx: 'clike',
  java: 'clike', cs: 'clike', csharp: 'clike', kotlin: 'clike', kt: 'clike', swift: 'clike',
  go: 'go', golang: 'go',
  rust: 'rust', rs: 'rust',
  lua: 'lua', luau: 'lua',
  json: 'json', jsonc: 'json', json5: 'json',
}

const OPERATORS = '=+-*/%<>!&|^~?:'
const isIdStart = (c: string) => /[A-Za-z_]/.test(c)
const isIdChar = (c: string) => /[A-Za-z0-9_]/.test(c)
const NUMBER = /(?:0[xX][0-9a-fA-F_]+|0[bB][01_]+|\d[\d_]*(?:\.\d[\d_]*)?(?:[eE][+-]?\d+)?)[A-Za-z]*/y
const FUNC_INTRO = words('def function fn func')
const TYPE_INTRO = words('class struct interface enum trait impl type')

/** Lines of colored spans, or null for a language this tokenizer doesn't know. */
export function highlight(source: string, language: string): Span[][] | null {
  const name = ALIASES[language.toLowerCase()]
  if (name === undefined) {
    return null
  }
  const lang = LANGS[name]
  if (lang === undefined) {
    return null
  }
  const src = source.replace(/\t/g, '    ')
  const tokens: Span[] = []
  let lastWord = ''

  const push = (text: string, color: string) => {
    const prev = tokens[tokens.length - 1]
    if (prev !== undefined && prev.color === color) {
      prev.text += text
    } else {
      tokens.push({ text, color })
    }
  }

  // Scan a quoted string starting at i with delimiter q; returns the end index.
  const scanString = (i: number, q: string): number => {
    let j = i + q.length
    const multiline = q.length === 3 || q === '`' || lang.shell === true
    while (j < src.length) {
      if (src.charAt(j) === '\\' && !(lang.shell && q === "'")) {
        j += 2
        continue
      }
      if (src.startsWith(q, j)) {
        return j + q.length
      }
      if (src.charAt(j) === '\n' && !multiline) {
        return j
      }
      j++
    }
    return j
  }

  let i = 0
  while (i < src.length) {
    const c = src.charAt(i)
    const prevChar = i > 0 ? src.charAt(i - 1) : '\n'

    // Whitespace
    if (c === ' ' || c === '\n' || c === '\r') {
      if (c !== '\r') {
        push(c, C.plain)
      }
      i++
      continue
    }

    // Block comments
    const block = lang.blockComments.find(([open]) => src.startsWith(open, i))
    if (block !== undefined) {
      const end = src.indexOf(block[1], i + block[0].length)
      const stop = end === -1 ? src.length : end + block[1].length
      push(src.slice(i, stop), C.comment)
      i = stop
      continue
    }

    // Line comments (a shell # only starts a comment at the start of a word)
    const line = lang.lineComments.find(open => src.startsWith(open, i))
    if (line !== undefined && (!lang.shell || /\s/.test(prevChar))) {
      const end = src.indexOf('\n', i)
      const stop = end === -1 ? src.length : end
      push(src.slice(i, stop), C.comment)
      i = stop
      continue
    }

    // Strings
    const quote = lang.quotes.find(q => src.startsWith(q, i))
    if (quote !== undefined) {
      const stop = scanString(i, quote)
      const text = src.slice(i, stop)
      // A JSON string followed by ':' is a key.
      const isKey = lang.json === true && /^\s*:/.test(src.slice(stop, stop + 20))
      push(text, isKey ? C.key : C.string)
      i = stop
      continue
    }

    // Shell variables: $VAR, ${...}, $1, $@
    if (lang.shell && c === '$') {
      let stop = i + 1
      if (src.charAt(stop) === '{') {
        const end = src.indexOf('}', stop)
        stop = end === -1 ? src.length : end + 1
      } else if (src.charAt(stop) === '(') {
        push('$', C.keyword)
        i++
        continue
      } else if (stop < src.length && /[@#?*$!0-9]/.test(src.charAt(stop))) {
        stop++
      } else {
        while (stop < src.length && isIdChar(src.charAt(stop))) stop++
      }
      push(src.slice(i, stop), C.type)
      i = stop
      continue
    }

    // Decorators
    if (c === '@' && (name === 'python' || name === 'js') && isIdStart(src.charAt(i + 1) ?? '')) {
      let stop = i + 1
      while (stop < src.length && (isIdChar(src.charAt(stop)) || src.charAt(stop) === '.')) stop++
      push(src.slice(i, stop), C.func)
      i = stop
      continue
    }

    // Numbers
    if (/[0-9]/.test(c) && !isIdChar(prevChar)) {
      NUMBER.lastIndex = i
      const m = NUMBER.exec(src)
      if (m !== null) {
        push(m[0], C.constant)
        i += m[0].length
        continue
      }
    }

    // Identifiers
    if (isIdStart(c)) {
      let stop = i
      while (stop < src.length && isIdChar(src.charAt(stop))) stop++
      const word = src.slice(i, stop)

      // Python string prefixes: f"...", r'...'
      if (lang.stringPrefixes?.has(word)) {
        const q = lang.quotes.find(q => src.startsWith(q, stop))
        if (q !== undefined) {
          const end = scanString(stop, q)
          push(src.slice(i, end), C.string)
          i = end
          continue
        }
      }

      const after = src.slice(stop).match(/^[ ]*(.)/)?.[1] ?? ''
      let color: string = C.plain
      if (lang.keywords.has(word)) {
        color = C.keyword
      } else if (lang.constants.has(word) || lang.builtins.has(word)) {
        color = C.constant
      } else if (FUNC_INTRO.has(lastWord)) {
        color = C.func
      } else if (TYPE_INTRO.has(lastWord)) {
        color = C.type
      } else if (after === '(' || (name === 'rust' && src.charAt(stop) === '!')) {
        color = C.func
      } else if (lang.capsAreTypes && /^[A-Z][a-z0-9]/.test(word)) {
        color = C.type
      }
      push(word, color)
      lastWord = word
      i = stop
      continue
    }

    // Operators and punctuation
    if (OPERATORS.includes(c) && !(lang.json && c === ':')) {
      push(c, C.keyword)
    } else {
      push(c, C.plain)
    }
    if (c !== '.') {
      lastWord = ''
    }
    i++
  }

  // Split the token stream into lines.
  const lines: Span[][] = []
  let current: Span[] = []
  for (const tok of tokens) {
    const parts = tok.text.split('\n')
    parts.forEach((part, k) => {
      if (k > 0) {
        lines.push(current)
        current = []
      }
      if (part !== '') {
        current.push({ text: part, color: tok.color })
      }
    })
  }
  // A fence's source usually ends with a newline: drop that empty last line.
  if (current.length > 0 || lines.length === 0) {
    lines.push(current)
  }
  return lines
}
