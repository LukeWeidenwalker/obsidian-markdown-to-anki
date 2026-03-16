import { describe, it, expect, beforeEach } from 'vitest'
import { FormatConverter } from '../format'
import type { CachedMetadata } from 'obsidian'

const emptyCache: CachedMetadata = {}

describe('FormatConverter', () => {
    let fc: FormatConverter

    beforeEach(() => {
        fc = new FormatConverter(emptyCache, 'test-vault')
    })

    describe('obsidian_to_anki_math', () => {
        it('converts inline math $x$ to \\(x\\)', () => {
            expect(fc.obsidian_to_anki_math('$x$')).toBe('\\(x\\)')
        })

        it('converts display math $$x$$ to \\[x\\]', () => {
            expect(fc.obsidian_to_anki_math('$$x + y = z$$')).toBe('\\[x + y = z\\]')
        })

        it('leaves plain text unchanged', () => {
            expect(fc.obsidian_to_anki_math('hello world')).toBe('hello world')
        })

        it('converts multiple inline math expressions', () => {
            const result = fc.obsidian_to_anki_math('$a$ and $b$')
            expect(result).toBe('\\(a\\) and \\(b\\)')
        })
    })

    describe('curly_to_cloze', () => {
        it('converts {text} to {{c1::text}}', () => {
            expect(fc.curly_to_cloze('{hello}')).toBe('{{c1::hello}}')
        })

        it('auto-increments counter for multiple clozes', () => {
            expect(fc.curly_to_cloze('{first} {second}')).toBe('{{c1::first}} {{c2::second}}')
        })

        it('resets counter to 1 after each call', () => {
            fc.curly_to_cloze('{a} {b}')
            expect(fc.curly_to_cloze('{c}')).toBe('{{c1::c}}')
        })

        it('respects explicit cloze ID with colon: {c2:text}', () => {
            expect(fc.curly_to_cloze('{c2:text}')).toBe('{{c2::text}}')
        })

        it('respects explicit cloze ID with pipe: {c2|text}', () => {
            expect(fc.curly_to_cloze('{c2|text}')).toBe('{{c2::text}}')
        })

        it('does not convert {{already-anki-format}}', () => {
            const input = '{{c1::already formatted}}'
            expect(fc.curly_to_cloze(input)).toBe(input)
        })

        it('leaves plain text without braces unchanged', () => {
            expect(fc.curly_to_cloze('no clozes here')).toBe('no clozes here')
        })
    })

    describe('cloze_unset_num is instance-scoped', () => {
        it('two instances have independent counters', () => {
            const fc2 = new FormatConverter(emptyCache, 'vault')
            // Exhaust fc1's counter with two clozes
            fc.curly_to_cloze('{a} {b}')
            // fc2 must still start at c1
            expect(fc2.curly_to_cloze('{c}')).toBe('{{c1::c}}')
        })
    })

    describe('censor / decensor', () => {
        it('replaces all regex matches with a mask', () => {
            const [censored, matches] = fc.censor('hello `code` world', /`[^`]+`/g, 'MASK')
            expect(censored).toBe('hello MASK world')
            expect(matches).toEqual(['`code`'])
        })

        it('restores the original text via decensor', () => {
            const [censored, matches] = fc.censor('a `x` b `y`', /`[^`]+`/g, 'MASK')
            expect(fc.decensor(censored, 'MASK', matches, false)).toBe('a `x` b `y`')
        })

        it('HTML-escapes the replacement when escape=true', () => {
            const [censored, matches] = fc.censor('<b>', /<b>/g, 'MASK')
            expect(fc.decensor(censored, 'MASK', matches, true)).toBe('&lt;b&gt;')
        })
    })

    describe('getAndFormatMedias', () => {
        it('returns text unchanged when cache has no embeds', () => {
            const result = fc.getAndFormatMedias('some text ![[image.png]]')
            expect(result).toBe('some text ![[image.png]]')
        })

        it('replaces image embeds from cache', () => {
            const cacheWithEmbed: CachedMetadata = {
                embeds: [{ original: '![[photo.jpg]]', link: 'photo.jpg', displayText: 'photo' }]
            }
            const fc2 = new FormatConverter(cacheWithEmbed, 'vault')
            const result = fc2.getAndFormatMedias('Look: ![[photo.jpg]] nice')
            expect(result).toContain('<img src="photo.jpg"')
            expect(fc2.detectedMedia.has('photo.jpg')).toBe(true)
        })
    })

    describe('format', () => {
        it('converts markdown bold to HTML strong', () => {
            const result = fc.format('**bold**', false, false)
            expect(result).toContain('<strong>bold</strong>')
        })

        it('converts markdown italic to HTML em', () => {
            const result = fc.format('*italic*', false, false)
            expect(result).toContain('<em>italic</em>')
        })

        it('wraps highlights in <mark> tags', () => {
            const result = fc.format('==highlighted==', false, false)
            expect(result).toContain('<mark>highlighted</mark>')
        })

        it('strips outer <p> tags when result is a single paragraph', () => {
            const result = fc.format('simple text', false, false)
            expect(result).not.toMatch(/^<p>/)
        })

        it('preserves math through markdown conversion', () => {
            const result = fc.format('$x^2$', false, false)
            expect(result).toContain('\\(x^2\\)')
        })

        it('applies cloze conversion when cloze=true', () => {
            const result = fc.format('{answer}', true, false)
            expect(result).toContain('{{c1::answer}}')
        })

        it('converts highlights to cloze when highlights_to_cloze=true and cloze=true', () => {
            const result = fc.format('==answer==', true, true)
            expect(result).toContain('{{c1::answer}}')
        })
    })
})
