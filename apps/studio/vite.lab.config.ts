import { resolve } from 'node:path';
import { defineConfig } from 'vite';
import { studioReact } from './build/react.js';

// Plain Vite, not electron-vite: a "web" mode in `electron.vite.config.ts` would
// put the design lab in the path of every real build.

const repoRoot = resolve(import.meta.dirname, '../..');

export default defineConfig({
  root: resolve(import.meta.dirname, 'src/renderer/lab'),
  envDir: repoRoot,
  resolve: {
    alias: { '@renderer': resolve(import.meta.dirname, 'src/renderer/src') },
  },
  plugins: [studioReact()],
  // The lab draws the cloud build: its bridge already stubs a signed-in account, so the account slot renders.
  define: { 'import.meta.env.RENDERER_VITE_ONLOOK_CLOUD': JSON.stringify('true') },
  build: {
    outDir: resolve(import.meta.dirname, 'dist-web'),
    emptyOutDir: true,
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('@babel/parser')) return 'vendor-babel';
          if (id.includes('@xyflow')) return 'vendor-flow';
          if (id.includes('@codemirror') || id.includes('@lezer')) return 'vendor-codemirror';
          if (id.includes('lucide-react') || id.includes('@astryxdesign')) return 'vendor-ui';
          if (id.includes('lottie-web') || id.includes('pdf-lib')) return 'vendor-extras';
          if (id.includes('node_modules/react') || id.includes('node_modules/scheduler') || id.includes('motion')) return 'vendor-react';
          return undefined;
        },
      },
    },
  },
  server: {
    // Never 3000: that belongs to the user's own dev server and the proof fixture.
    port: Number(process.env.LAB_PORT ?? 5273),
    strictPort: false,
    fs: { allow: [repoRoot] },
  },
});
