// Finds GitHub-hosted runner labels in a workflow file that nobody has justified.
// A label is justified by `# hosted-ok: <reason>` on its own line or the line above.
const HOSTED = /(?<![\w./-])(ubuntu|windows|macos)-(latest|slim|\d[\w.]*)(-[\w.-]+)?(?![\w/:-])/i
const JUSTIFIED = /#\s*hosted-ok:\s*\S/i
const IGNORED_KEYS = /^\s*(-\s*)?(name|key|restore-keys|image|description|run|if):/

const withoutComment = (line) => line.replace(/(^|\s)#.*$/, '')

function findUnjustifiedHosted(text) {
  const lines = text.split(/\r?\n/)
  return lines.flatMap((line, i) => {
    const code = withoutComment(line)
    const match = code.match(HOSTED)
    if (!match || IGNORED_KEYS.test(code)) return []
    const above = i > 0 && /^\s*#/.test(lines[i - 1]) ? lines[i - 1] : ''
    if (JUSTIFIED.test(line) || JUSTIFIED.test(above)) return []
    return [{ line: i + 1, label: match[0] }]
  })
}

module.exports = { findUnjustifiedHosted }
