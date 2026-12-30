import { ceciliaPlugin } from '@acidify/cecilia-plugin-sdk/vite';
import { defineConfig } from 'vite';

export default defineConfig(({ mode }) => ({
  build: {
    emptyOutDir: false,
  },
  plugins: [
    ceciliaPlugin({
      entry: 'src/renderer.tsx',
      zip: mode !== 'development',
    }),
  ],
}));
