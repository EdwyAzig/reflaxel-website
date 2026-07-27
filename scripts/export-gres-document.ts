import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { buildDemoSupplierDocuments } from '../src/system/demo/supplierDocuments/buildDocuments.ts';
import { SupplierDocumentPreview } from '../src/system/demo/supplierDocuments/SupplierDocumentPreview.tsx';

const DOCUMENT_ID = 'doc-ship-001';
const OUTPUT_NAME = 'Fattura-1204-2026-Gres-Italia.html';

const doc = buildDemoSupplierDocuments().find((item) => item.id === DOCUMENT_ID);
if (!doc) {
  throw new Error(`Documento demo non trovato: ${DOCUMENT_ID}`);
}

const body = renderToStaticMarkup(React.createElement(SupplierDocumentPreview, { document: doc }));

const html = `<!DOCTYPE html>
<html lang="it">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>Fattura 1204/2026 — Gres Italia Distribuzione</title>
    <script src="https://cdn.tailwindcss.com"></script>
    <style>
      body {
        margin: 0;
        padding: 24px;
        background: #e2e8f0;
      }
      @media print {
        body {
          background: #fff;
          padding: 0;
        }
        .supplier-doc-preview > div {
          box-shadow: none !important;
          border: none !important;
        }
      }
    </style>
  </head>
  <body>${body}</body>
</html>`;

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const outDir = join(root, 'public', 'demo-docs', 'exports');
mkdirSync(outDir, { recursive: true });

const outPath = join(outDir, OUTPUT_NAME);
writeFileSync(outPath, html, 'utf8');

console.log(outPath);
