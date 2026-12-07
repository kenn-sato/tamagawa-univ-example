import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  // ビルド後のファイルを ./docs/ からの相対パスで参照する
  base: './',
  plugins: [react()],
  worker: { format: 'es' },
  build: {
    outDir: 'docs',
    emptyOutDir: true,
  },
});
