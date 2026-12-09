import path from 'path';
import { fileURLToPath } from 'node:url';
import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import {rebitesManagementPlugin} from './server/rebites-management.mjs';

const projectDirectory = fileURLToPath(new URL('.', import.meta.url));

export default defineConfig(({mode})=>{
const env=loadEnv(mode,projectDirectory,'VITE_');
const siteUrl=process.env.VITE_SITE_URL||env.VITE_SITE_URL||'https://reflaxel.com';
return {
  define:{'import.meta.env.VITE_SITE_URL':JSON.stringify(siteUrl),'import.meta.env.VITE_NOINDEX':JSON.stringify(['deploy-preview','branch-deploy'].includes(process.env.CONTEXT??''))},
  plugins: [react(),rebitesManagementPlugin(()=>({...loadEnv(mode,projectDirectory,''),...process.env}))],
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
