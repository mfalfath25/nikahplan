import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  base: process.env.VITE_BASE_PATH ?? (process.env.GITHUB_ACTIONS ? '/nikahplan/' : '/'),
  plugins: [react(), tailwindcss()],
  test: {
    environment: 'node',
    globals: true,
  },
});
