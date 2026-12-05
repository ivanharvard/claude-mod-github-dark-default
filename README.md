# github-dark-code

A Claude Code mod that draws the fenced code blocks in Claude's replies, in the terminal, with the **GitHub Dark Default** color palette on its `#0d1117` background.

| Token | Color |
| --- | --- |
| Comments | `#8b949e` |
| Keywords, operators | `#ff7b72` |
| Strings | `#a5d6ff` |
| Numbers, constants, builtins | `#79c0ff` |
| Functions, decorators | `#d2a8ff` |
| Types, classes, shell variables | `#ffa657` |
| JSON keys | `#7ee787` |

Supported languages: Python, JavaScript/TypeScript, bash/sh/zsh/fish, C/C++/Java/C#/Kotlin/Swift, Go, Rust, Lua/Luau, JSON. Any other language keeps Claude Code's normal code block. Blocks keep the normal look while they stream in and switch to these colors once they close. `/copy` and the saved conversation are unchanged: only the drawing is.

The highlighter is a small built-in tokenizer, not GitHub's own grammars, so some tokens can be colored differently than on github.com.

## Install

At the prompt of a Claude Code terminal session:

```
/plugin install github-dark-code --marketplace ivanharvard/claude-mod-github-dark-default
```

Answer `y` to add the marketplace, then pick a scope (user scope is first).

From a shell:

```
claude plugin install github-dark-code --marketplace ivanharvard/claude-mod-github-dark-default
```

In the desktop app, where `/plugin` does not run: click + next to the prompt box, then Plugins, Add marketplace with `ivanharvard/claude-mod-github-dark-default`, then Add plugin. (The colors draw in the terminal only.)

## Tests

```
claude plugin test .
```

## License

MIT. See [LICENSE](LICENSE).
