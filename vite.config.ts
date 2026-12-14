import path from 'path';
import { fileURLToPath } from 'node:url';
import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import {rebitesManagementPlugin} from './server/rebites-management.mjs';
import lookupCompany from './netlify/functions/company-lookup.mts';

const projectDirectory = fileURLToPath(new URL('.', import.meta.url));
const sharedManagement = /\/src\/management\/(?:ManagementAccess|management-access|useLocalPromotion|storage|engine|validation|types|catalog)\./;
const privateWorkspace = (id: string) => {
  const module = id.replace(/\\/g, '/');
  return /\/src\/(?:marketing-workspace|studio)\//.test(module)
    || (/\/src\/management\//.test(module) && !sharedManagement.test(module));
};

export default defineConfig(({mode})=>{
const env=loadEnv(mode,projectDirectory,'VITE_');
const siteUrl=process.env.VITE_SITE_URL||env.VITE_SITE_URL||'https://reflaxel.com';
return {
  define:{'import.meta.env.VITE_SITE_URL':JSON.stringify(siteUrl),'import.meta.env.VITE_NOINDEX':JSON.stringify(['deploy-preview','branch-deploy'].includes(process.env.CONTEXT??''))},
  plugins: [react(),rebitesManagementPlugin(()=>({...loadEnv(mode,projectDirectory,''),...process.env})), {
    name: 'company-lookup-development',
    configureServer(server) {
      server.middlewares.use('/api/company-lookup', async (request, response) => {
        try {
          let body = '';
          if (request.method === 'POST') {
            for await (const chunk of request) {
              body += chunk;
              if (body.length > 256) {
                response.writeHead(413).end();
                return;
              }
            }
          }
          const headers = new Headers();
          for (const [key, value] of Object.entries(request.headers)) {
            if (value) headers.set(key, Array.isArray(value) ? value.join(', ') : value);
          }
          const result = await lookupCompany(new Request('http://localhost/api/company-lookup', {
            method: request.method, headers, body: request.method === 'POST' ? body : undefined,
          }));
          response.writeHead(result.status, Object.fromEntries(result.headers)).end(await result.text());
        } catch {
          response.writeHead(503).end();
        }
      });
    },
  }],
  optimizeDeps: { include: ['react-dom/server', 'fflate', '@supabase/supabase-js'] },
  resolve: {
    alias: {
      '@': path.resolve(projectDirectory, './src'),
      '@cms': path.resolve(projectDirectory, './src/system'),
    },
    dedupe: ['react', 'react-dom'],
  },
  build: {
    outDir: 'dist',
    rollupOptions: {
      output: {
        chunkFileNames: chunk => chunk.moduleIds.some(privateWorkspace)
          ? 'workspace-assets/[name]-[hash].js'
          : 'assets/[name]-[hash].js',
        manualChunks: {
          'vendor-react': ['react', 'react-dom', 'react-router-dom'],
          'vendor-motion': ['framer-motion'],
          'vendor-charts': ['recharts'],
          'vendor-pdf': ['jspdf', 'html2canvas'],
          'vendor-xlsx': ['xlsx'],
        },
      },
    },
  },
  server: {
    port: 5174,
    strictPort: true,
    fs: {
      allow: [path.resolve(projectDirectory, '..')],
    },
  },
};});
