import { describe, it, expect, beforeEach } from 'vitest'
import { Note, InlineNote, RegexNote } from '../note'
import { FormatConverter } from '../format'
import type { CachedMetadata } from 'obsidian'
import type { FIELDS_DICT } from '../interfaces/field-interface'
import type { FileData } from '../interfaces/settings-interface'

const emptyCache: CachedMetadata = {}
const formatter = new FormatConverter(emptyCache, 'test-vault')

const basicFieldsDict: FIELDS_DICT = {
    'Basic': ['Front', 'Back'],
    'Cloze': ['Text', 'Back Extra'],
}

function makeFileData(overrides: Partial<FileData> = {}): FileData {
    return {
        fields_dict: basicFieldsDict,
        custom_regexps: {},
        file_link_fields: { Basic: 'Front', Cloze: 'Text' },
        context_fields: { Basic: 'Front', Cloze: 'Text' },
        template: {
            deckName: 'Default',
            modelName: '',
            fields: {},
            options: { allowDuplicate: false, duplicateScope: 'deck' },
            tags: [],
        },
        EXISTING_IDS: [12345, 67890],
        vault_name: 'test-vault',
        FROZEN_REGEXP: /FROZEN/g,
        DECK_REGEXP: /TARGET DECK: (.*)/,
        TAG_REGEXP: /FILE TAGS: (.*)/,
        NOTE_REGEXP: /START\n([\s\S]*?\n)END/g,
        INLINE_REGEXP: /STARTI \[(.*?)\] (.*?) ENDI/g,
        EMPTY_REGEXP: /DELETE\nID: (\d+)/g,
        curly_cloze: false,
        highlights_to_cloze: false,
        comment: false,
        add_context: false,
        add_obs_tags: false,
        ...overrides,
    }
}

describe('Note', () => {
    describe('getNoteType', () => {
        it('returns the first line as the note type', () => {
            const n = new Note('Basic\nFront: Q\nBack: A', basicFieldsDict, false, false, formatter)
            expect(n.note_type).toBe('Basic')
        })
    })

    describe('getIdentifier', () => {
        it('returns null when no ID line', () => {
            const n = new Note('Basic\nFront: Q\nBack: A', basicFieldsDict, false, false, formatter)
            expect(n.identifier).toBeNull()
        })

        it('extracts integer ID from plain ID line', () => {
            const n = new Note('Basic\nFront: Q\nBack: A\nID: 12345', basicFieldsDict, false, false, formatter)
            expect(n.identifier).toBe(12345)
        })

        it('extracts ID from HTML comment', () => {
            const n = new Note('Basic\nFront: Q\nBack: A\n<!--ID: 67890-->', basicFieldsDict, false, false, formatter)
            expect(n.identifier).toBe(67890)
        })
    })

    describe('getTags', () => {
        it('returns empty array when no Tags line', () => {
            const n = new Note('Basic\nFront: Q\nBack: A', basicFieldsDict, false, false, formatter)
            expect(n.tags).toEqual([])
        })

        it('splits space-separated tags', () => {
            const n = new Note('Basic\nFront: Q\nBack: A\nTags: foo bar baz', basicFieldsDict, false, false, formatter)
            expect(n.tags).toEqual(['foo', 'bar', 'baz'])
        })

        it('extracts tags appearing before an ID line', () => {
            const n = new Note('Basic\nFront: Q\nBack: A\nTags: foo\nID: 12345', basicFieldsDict, false, false, formatter)
            expect(n.tags).toEqual(['foo'])
            expect(n.identifier).toBe(12345)
        })
    })

    describe('getFields', () => {
        it('assigns lines to the first field by default', () => {
            const n = new Note('Basic\nHello world', basicFieldsDict, false, false, formatter)
            const fields = n.getFields()
            expect(fields['Front']).toContain('Hello world')
            expect(fields['Back']).toBe('')
        })

        it('switches fields on a field-name prefix', () => {
            const n = new Note('Basic\nFront: What is 2+2?\nBack: 4', basicFieldsDict, false, false, formatter)
            const fields = n.getFields()
            expect(fields['Front']).toContain('What is 2+2?')
            expect(fields['Back']).toContain('4')
        })

        it('sets no_note_type when note type is not in fields_dict', () => {
            const n = new Note('UnknownType\nFront: Q', basicFieldsDict, false, false, formatter)
            expect(n.no_note_type).toBe(true)
        })
    })

    describe('parse', () => {
        it('builds AnkiConnectNoteAndID with null identifier for new notes', () => {
            const n = new Note('Basic\nFront: Q\nBack: A', basicFieldsDict, false, false, formatter)
            const result = n.parse('Default', '', {}, makeFileData(), '')
            expect(result.identifier).toBeNull()
            expect(result.note.modelName).toBe('Basic')
            expect(result.note.deckName).toBe('Default')
        })
    })
})

describe('InlineNote', () => {
    describe('getNoteType', () => {
        it('extracts note type from bracket syntax', () => {
            const n = new InlineNote('[Basic] Front: Q Back: A', basicFieldsDict, false, false, formatter)
            expect(n.note_type).toBe('Basic')
        })
    })

    describe('getIdentifier', () => {
        it('returns null when no ID', () => {
            const n = new InlineNote('[Basic] Front: Q Back: A', basicFieldsDict, false, false, formatter)
            expect(n.identifier).toBeNull()
        })

        it('extracts ID from inline format', () => {
            const n = new InlineNote('[Basic] Front: Q Back: A ID: 12345', basicFieldsDict, false, false, formatter)
            expect(n.identifier).toBe(12345)
        })
    })

    describe('getTags', () => {
        it('returns empty array when no tags', () => {
            const n = new InlineNote('[Basic] Front: Q Back: A', basicFieldsDict, false, false, formatter)
            expect(n.tags).toEqual([])
        })

        it('extracts tags from inline format', () => {
            const n = new InlineNote('[Basic] Front: Q Back: A Tags: t1 t2', basicFieldsDict, false, false, formatter)
            expect(n.tags).toEqual(['t1', 't2'])
        })
    })

    describe('getFields', () => {
        it('distributes words across fields', () => {
            const n = new InlineNote('[Basic] front text Back: back text', basicFieldsDict, false, false, formatter)
            const fields = n.getFields()
            expect(fields['Front']).toContain('front text')
            expect(fields['Back']).toContain('back text')
        })
    })
})

describe('RegexNote', () => {
    it('constructs with identifier when id=true', () => {
        const match = ['full match', 'front text', 'back text', '12345'] as unknown as RegExpMatchArray
        const rn = new RegexNote(match, 'Basic', basicFieldsDict, false, true, false, false, formatter)
        expect(rn.identifier).toBe(12345)
    })

    it('constructs with null identifier when id=false', () => {
        const match = ['full match', 'front text', 'back text'] as unknown as RegExpMatchArray
        const rn = new RegexNote(match, 'Basic', basicFieldsDict, false, false, false, false, formatter)
        expect(rn.identifier).toBeNull()
    })

    it('extracts tags when tags=true', () => {
        const match = ['full', 'front', 'back', 'Tags: t1 t2'] as unknown as RegExpMatchArray
        const rn = new RegexNote(match, 'Basic', basicFieldsDict, true, false, false, false, formatter)
        expect(rn.tags).toEqual(['t1', 't2'])
    })

    describe('getFields', () => {
        it('maps capture groups to field names in order', () => {
            const match = ['full', 'question text', 'answer text'] as unknown as RegExpMatchArray
            const rn = new RegexNote(match, 'Basic', basicFieldsDict, false, false, false, false, formatter)
            const fields = rn.getFields()
            expect(fields['Front']).toContain('question text')
            expect(fields['Back']).toContain('answer text')
        })
    })
})
