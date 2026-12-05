import { expect, test } from 'claude-code/testing'

import { highlight } from './highlight'

const colorOf = (lines: ReturnType<typeof highlight>, text: string) =>
  lines?.flat().find(s => s.text === text)?.color

test('python tokens get GitHub Dark Default colors', async () => {
  const lines = highlight('# hi\n@cache\ndef add(a, b=2):\n    return f"{a}" + "x"\n', 'python')

  expect(lines).toHaveLength(4)
  expect(colorOf(lines, '# hi')).toBe('#8b949e')
  expect(colorOf(lines, '@cache')).toBe('#d2a8ff')
  expect(colorOf(lines, 'def')).toBe('#ff7b72')
  expect(colorOf(lines, 'add')).toBe('#d2a8ff')
  expect(colorOf(lines, '2')).toBe('#79c0ff')
  expect(colorOf(lines, 'f"{a}"')).toBe('#a5d6ff')
})

test('shell variables, comments and JSON keys', async () => {
  const sh = highlight('echo "$HOME" # done\nX=${Y}\n', 'bash')
  expect(colorOf(sh, '# done')).toBe('#8b949e')
  expect(colorOf(sh, '${Y}')).toBe('#ffa657')

  const json = highlight('{"name": "x", "n": 1}', 'json')
  expect(colorOf(json, '"name"')).toBe('#7ee787')
  expect(colorOf(json, '"x"')).toBe('#a5d6ff')
})

test('unknown languages fall back to the normal code block', async () => {
  expect(highlight('x', 'brainfuck')).toBeNull()
  expect(highlight('x', '')).toBeNull()
})

test('a finished block is drawn with colored spans in the terminal', async $ => {
  const ui = await $.ui.mount({
    plugin: 'github-dark-code',
    surface: 'terminal',
    component: 'CodeBlock',
    props: { language: 'ts', source: 'const x = 1\n', isClosed: true },
  })

  const texts = await ui.findAll({ type: 'Text' })
  expect(texts.find(t => t.text === 'const')?.props.color).toBe('#ff7b72')
  expect(texts.find(t => t.text === '1')?.props.color).toBe('#79c0ff')
  await ui.unmount()
})
