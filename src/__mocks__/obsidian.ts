// Minimal stubs for the Obsidian API used in unit tests.
// The real module is only available inside the Obsidian runtime.

export class Plugin {}
export class PluginSettingTab {
    app: App
    containerEl: HTMLElement = {} as HTMLElement
    constructor(app: App, _plugin: Plugin) { this.app = app }
}
export class Setting {
    settingEl: HTMLElement = {} as HTMLElement
    infoEl: HTMLElement = { remove: () => {} } as unknown as HTMLElement
    controlEl: HTMLElement = { className: '' } as unknown as HTMLElement
    constructor(_containerEl: HTMLElement) {}
    setName(_name: string) { return this }
    setDesc(_desc: string | DocumentFragment) { return this }
    addText(_cb: (t: { setValue: (v: string) => { onChange: (cb: (v: string) => void) => void } }) => void) { return this }
    addTextArea(_cb: unknown) { return this }
    addDropdown(_cb: unknown) { return this }
    addToggle(_cb: unknown) { return this }
    addSlider(_cb: unknown) { return this }
    addButton(_cb: unknown) { return this }
}
export class Notice {
    constructor(_msg: string) {}
}
export class TFile {
    path: string = ''
}
export class TFolder {
    path: string = ''
    children: unknown[] = []
}
export class TAbstractFile {}

export interface App {
    vault: {
        read: (file: TFile) => Promise<string>
        modify: (file: TFile, content: string) => Promise<void>
        getMarkdownFiles: () => TFile[]
        getAbstractFileByPath: (path: string) => TFile | TFolder | null
        adapter: { getFullPath: (path: string) => string }
    }
    metadataCache: {
        getCache: (path: string) => CachedMetadata
        getFirstLinkpathDest: (linkpath: string, sourcePath: string) => TFile | null
    }
}

export interface CachedMetadata {
    embeds?: Array<{ original: string; link: string; displayText: string }>
    links?: Array<{ original: string; link: string; displayText: string }>
    headings?: Array<{ heading: string; level: number; position: { start: { offset: number }; end: { offset: number } } }>
}

export interface HeadingCache {
    heading: string
    level: number
    position: { start: { offset: number }; end: { offset: number } }
}

export interface FileSystemAdapter {
    getFullPath(path: string): string
}

export function addIcon(_id: string, _svg: string) {}
