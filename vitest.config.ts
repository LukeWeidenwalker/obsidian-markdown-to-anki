import { defineConfig } from 'vitest/config'
import { resolve } from 'path'

export default defineConfig({
    test: {
        globals: true,
        environment: 'node',
    },
    resolve: {
        alias: {
            // Obsidian is only available in the Obsidian runtime; provide stubs for unit tests
            'obsidian': resolve(__dirname, 'src/__mocks__/obsidian.ts'),
        }
    }
})
