import type { Register } from 'claude-code'

import { BG, FG, highlight } from './highlight'

// Draws each finished fenced code block in a reply with GitHub Dark Default colors.
// While a block streams in, and for languages the tokenizer doesn't know,
// Claude Code draws it as usual.
export const register: Register = on => {
  on('ui.render', { component: 'CodeBlock' }, ($, e, next) => {
    if (!e.props.isClosed) {
      return next(e)
    }
    const lines = highlight(e.props.source, e.props.language)
    if (lines === null) {
      return next(e)
    }

    const { Box, Text } = $.ui.resolve(e)

    return (
      <Box flexDirection="column" backgroundColor={BG} paddingX={1}>
        {lines.map(spans => (
          <Text color={FG}>
            {spans.length === 0 ? ' ' : spans.map(s => <Text color={s.color}>{s.text}</Text>)}
          </Text>
        ))}
      </Box>
    )
  })
}
