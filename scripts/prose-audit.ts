// Style checks for the MDX pages of every site. Prose means everything outside fenced
// code blocks and inline code spans.

export type Finding = { file: string; line: number; rule: string; text: string }

const BUZZWORDS = [
  'at a glance',
  'comprehensive',
  'delve',
  'effortless',
  'effortlessly',
  'elevate',
  'empower',
  'leverage',
  'robust',
  'seamless',
  'seamlessly',
  'streamline',
  'supercharge',
]

const buzzwordPattern = new RegExp(`\\b(${BUZZWORDS.join('|')})\\b`, 'i')

// Code points keep this file plain ASCII: en and em dash, and curly single and double quotes.
const DASHES = new Set([0x2013, 0x2014].map((c) => String.fromCodePoint(c)))
const CURLY_QUOTES = new Set([0x2018, 0x2019, 0x201c, 0x201d].map((c) => String.fromCodePoint(c)))

const hasAny = (line: string, chars: Set<string>) => [...line].some((c) => chars.has(c))

const stripInlineCode = (line: string) => line.replace(/(`+)[^`]*?\1/g, '')

export function auditMdx(file: string, source: string): Finding[] {
  const findings: Finding[] = []
  let fence: string | undefined
  let fenceLang = ''

  source.split('\n').forEach((raw, index) => {
    const line = index + 1
    const report = (rule: string) => findings.push({ file, line, rule, text: raw.trim() })

    if (hasAny(raw, DASHES)) report('en or em dash')
    if (hasAny(raw, CURLY_QUOTES)) report('curly quote')

    const marker = raw.match(/^\s*(`{3,}|~{3,})(\S*)/)
    if (fence) {
      if (marker?.[1].startsWith(fence) && marker[2] === '') fence = undefined
      else if (fenceLang === 'mermaid' && /<br\s*\/?>/i.test(raw)) report('HTML break in Mermaid')
      return
    }
    if (marker) {
      fence = marker[1]
      fenceLang = marker[2]
      return
    }

    const prose = stripInlineCode(raw)
    if (prose.includes(';')) report('semicolon in prose')
    if (buzzwordPattern.test(prose)) report('buzzword')
  })

  return findings
}
