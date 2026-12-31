import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import {defineConfig} from 'vite';

export default defineConfig(() => {
  return {
    plugins: [
      react(),
      tailwindcss(),
      // Copies src/assets into dist/ so root-relative URLs like
      // "/src/assets/images/..." (e.g. generate_image output) still resolve
      // in production builds. Do not remove.
      {
        name: 'copy-unbundled-src-assets',
        apply: 'build',
        closeBundle(error?: Error): void {
          if (error) {
            return;
          }
          const distDir = path.resolve(import.meta.dirname, 'dist');
          const srcAssets = path.resolve(import.meta.dirname, 'src/assets');
          const distAssets = path.resolve(distDir, 'src/assets');
          if (fs.existsSync(distDir) && fs.existsSync(srcAssets)) {
            fs.cpSync(srcAssets, distAssets, {recursive: true, force: true});
          }
        },
      },
      // Vite 8's /@vite/client still calls transport.connect() even when
      // server.hmr and server.ws are both false, causing a failing connection
      // to port 24678 behind the preview proxy. Skip the client WebSocket
      // connection cleanly when HMR or WS is disabled while keeping CSS style
      // helpers (updateStyle/removeStyle) and ErrorOverlay working.
      {
        name: 'disable-hmr-client-ws',
        apply: 'serve',
        enforce: 'post',
        transform(code: string, id: string) {
          if (this.environment.config.server.hmr !== false && this.environment.config.server.ws !== false) {
            return null;
          }
          const cleanId = id.replace(/\\/g, '/').split('?')[0];
          if (
            !cleanId.endsWith('/@vite/client') &&
            !cleanId.endsWith('/vite/dist/client/client.mjs')
          ) {
            return null;
          }
          const updated = code
            .replace(
              'console.debug("[vite] connecting...");',
              '/* HMR/WS disabled: skipping client WebSocket connection */',
            )
            .replace(
              'transport.connect(createHMRHandler(handleMessage));',
              '/* HMR/WS disabled: transport.connect skipped */',
            );
          return updated === code ? null : {code: updated, map: null};
        },
      },
    ],
    // Pre-bundle pre-installed React hook libraries at boot so lazy discovery
    // with HMR disabled cannot split React across mismatched .vite/deps hashes.
    optimizeDeps: {
      include: ['react', 'react-dom', 'react-dom/client', 'lucide-react'],
    },
    resolve: {
      dedupe: ['react', 'react-dom'],
      alias: {
        '@': path.resolve(import.meta.dirname, '.'),
      },
    },
    build: {
      chunkSizeWarningLimit: 600,
      rolldownOptions: {
        output: {
          codeSplitting: {
            groups: [
              {
                name: 'react-vendor',
                test: /[\\/]node_modules[\\/](react|react-dom|scheduler)[\\/]/,
                priority: 40,
              },
              {
                name: 'firebase-vendor',
                test: /[\\/]node_modules[\\/](firebase|@firebase)[\\/]/,
                priority: 30,
              },
              {
                name: 'motion-vendor',
                test: /[\\/]node_modules[\\/](framer-motion|motion-dom|motion-utils)[\\/]/,
                priority: 25,
              },
              {
                name: 'icons-vendor',
                test: /[\\/]node_modules[\\/]lucide-react[\\/]/,
                priority: 20,
              },
            ],
          },
        },
      },
    },
    server: {
      // Disable HMR, WebSocket server, and file watching cleanly in this
      // preview environment so Vite never opens a broken HMR socket.
      hmr: false,
      ws: false,
      watch: null,
    },
  };
});
