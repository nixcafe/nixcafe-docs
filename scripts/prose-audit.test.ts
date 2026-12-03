import { describe, expect, test } from 'bun:test'
import { Glob } from 'bun'
import { auditMdx } from './prose-audit'

describe('auditMdx', () => {
  test('ignores code blocks and inline code', () => {
    const source = ['Set `a = 1;` here.', '```nix', '{ a = 1; }', '```', 'Plain prose.'].join('\n')
    expect(auditMdx('x.mdx', source)).toEqual([])
  })

  test('flags prose semicolons, dashes, curly quotes, and buzzwords', () => {
    const emDash = String.fromCodePoint(0x2014)
    const [open, close] = [0x201c, 0x201d].map((c) => String.fromCodePoint(c))
    const source = ['One; two.', `A ${emDash} B`, `${open}quoted${close}`, 'We leverage it.'].join(
      '\n',
    )
    expect(auditMdx('x.mdx', source).map((f) => f.rule)).toEqual([
      'semicolon in prose',
      'en or em dash',
      'curly quote',
      'buzzword',
    ])
  })

  test('flags HTML line breaks inside Mermaid fences only', () => {
    const source = ['```mermaid', 'a["x<br/>y"]', '```', '```html', '<br/>', '```'].join('\n')
    expect(auditMdx('x.mdx', source).map((f) => f.rule)).toEqual(['HTML break in Mermaid'])
  })
})

describe('site pages', async () => {
  const root = `${import.meta.dir}/..`
  const files = await Array.fromAsync(new Glob('apps/*/src/pages/**/*.mdx').scan(root))

  test('pages exist', () => {
    expect(files.length).toBeGreaterThan(0)
  })

  for (const file of files.sort()) {
    test(file, async () => {
      expect(auditMdx(file, await Bun.file(`${root}/${file}`).text())).toEqual([])
    })
  }
})
