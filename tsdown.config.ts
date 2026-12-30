import { defineConfig } from 'tsdown';

export default defineConfig({
  entry: { main: 'src/main.ts' },
  outDir: 'dist',
  format: 'esm',
  platform: 'node',
  target: 'node24',
  clean: false,
  dts: false,
  minify: true,
  outExtensions: () => ({ js: '.mjs' }),
  deps: {
    alwaysBundle: ['@acidify/cecilia-plugin-sdk', '@saltify/typeproto'],
    neverBundle: [/^node:/],
  },
});
