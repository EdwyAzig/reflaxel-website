/**
 * Sync CMS frontend from repo root into website/src/system for the live demo.
 *
 * Preserves:
 *   - demo/* (mock config + seed data)
 *   - services/api.ts (in-memory mock API)
 *
 * Updates:
 *   - services/api.http.ts (HTTP reference copy of root services/api.ts)
 *   - All other CMS files with @/ → @cms/ import rewrite
 *   - App.tsx demo patches (auth bypass, no socket)
 */
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
/** Source: sibling folder Music/Gestionale Flexius */
const ROOT = path.resolve(__dirname, '../../Gestionale Flexius');
const DEST = path.resolve(__dirname, '../src/system');

const COPY_DIRS = [
  'components',
  'pages',
  'services',
  'contexts',
  'hooks',
  'utils',
  'data',
  'inbox',
  'types',
];

const COPY_FILES = ['App.tsx', 'types.ts', 'index.css', 'Logo_White.png'];

const SKIP_REL = new Set([
  'services/api.ts',
  'services/api.http.ts',
]);

const SKIP_DIR_PREFIX = 'demo';

function walkCopy(srcDir, destDir, rel = '') {
  if (!fs.existsSync(srcDir)) return 0;
  let count = 0;
  for (const name of fs.readdirSync(srcDir)) {
    const relPath = rel ? `${rel}/${name}` : name;
    if (relPath.startsWith(SKIP_DIR_PREFIX)) continue;
    if (SKIP_REL.has(relPath.replace(/\\/g, '/'))) continue;

    const src = path.join(srcDir, name);
    const dst = path.join(destDir, name);
    const st = fs.statSync(src);
    if (st.isDirectory()) {
      fs.mkdirSync(dst, { recursive: true });
      count += walkCopy(src, dst, relPath);
    } else {
      fs.mkdirSync(path.dirname(dst), { recursive: true });
      fs.copyFileSync(src, dst);
      count++;
    }
  }
  return count;
}

function rewriteImports(content) {
  return content
    .replace(/from '@\//g, "from '@cms/")
    .replace(/from "@\//g, 'from "@cms/')
    .replace(/import\('@\//g, "import('@cms/")
    .replace(/import\("@\//g, 'import("@cms/');
}

function patchTsFile(filePath) {
  const ext = path.extname(filePath);
  if (!['.ts', '.tsx'].includes(ext)) return;
  const raw = fs.readFileSync(filePath, 'utf8');
  const next = rewriteImports(raw);
  if (next !== raw) fs.writeFileSync(filePath, next, 'utf8');
}

function walkPatch(dir) {
  for (const name of fs.readdirSync(dir)) {
    const full = path.join(dir, name);
    if (fs.statSync(full).isDirectory()) {
      if (name === 'demo') continue;
      walkPatch(full);
    } else {
      patchTsFile(full);
    }
  }
}

function patchAppForDemo(source) {
  let s = source;

  s = s.replace(
    /import \{ io \} from 'socket\.io-client';\n/,
    "import { DEFAULT_DEMO_USER, getActiveDemoUser, IS_WEBSITE_DEMO } from './demo/demoConfig';\n",
  );

  s = s.replace(
    /import \{ getSocketClientOptions, isNetlifyHost \} from '\.\/utils\/backendUrl';\n/,
    '',
  );

  s = s.replace(
    'const [currentUser, setCurrentUser] = useState<AuthUser | null>(null);\n  const [isAuthChecking, setIsAuthChecking] = useState(true);',
    `const [currentUser, setCurrentUser] = useState<AuthUser | null>(\n    IS_WEBSITE_DEMO ? getActiveDemoUser() : null,\n  );\n  const [isAuthChecking, setIsAuthChecking] = useState(!IS_WEBSITE_DEMO);`,
  );

  s = s.replace(
    /const \[socketConnected, setSocketConnected\] = useState\(false\);\n/,
    '',
  );

  s = s.replace(
    /  \/\/ Check existing auth session on startup\n  useEffect\(\(\) => \{\n    \(async \(\) => \{/,
    `  // Check existing auth session on startup
  useEffect(() => {
    if (IS_WEBSITE_DEMO) {
      localStorage.setItem('wmsToken', 'demo-token');
      setIsAuthChecking(false);
      return;
    }
    (async () => {`,
  );

  // Replace entire WebSocket useEffect block
  s = s.replace(
    /  \/\/ ✨ WebSocket Real-time Updates[\s\S]*?  \}, \[\]\);\n\n  \/\/ Auto-refresh handled by AutoRefreshManager/,
    `  // ✨ WebSocket Real-time Updates (disabled in website demo copy)
  useEffect(() => {
    if (IS_WEBSITE_DEMO) return;
  }, []);

  // Auto-refresh handled by AutoRefreshManager`,
  );

  s = s.replace(
    /  const handleLogout = \(\) => \{\n    api\.logout\(\);\n    setCurrentUser\(null\);\n    setProducts\(\[\]\);\n    setClients\(\[\]\);\n    setOrders\(\[\]\);\n    setShipments\(\[\]\);\n    setPallets\(\[\]\);\n    setNotifications\(\[\]\);\n  \};/,
    `  const handleLogout = () => {
    if (IS_WEBSITE_DEMO) {
      if (triggerDemoLogout()) return;
      setCurrentUser(DEFAULT_DEMO_USER);
      return;
    }
    api.logout();
    setCurrentUser(null);
    setProducts([]);
    setClients([]);
    setOrders([]);
    setShipments([]);
    setPallets([]);
    setNotifications([]);
  };`,
  );

  // Idempotent re-apply if already partially patched
  s = s.replace(
    /  const handleLogout = \(\) => \{\n    if \(IS_WEBSITE_DEMO\) \{\n      setCurrentUser\(DEFAULT_DEMO_USER\);\n      return;\n    \}\n    api\.logout\(\);/,
    `  const handleLogout = () => {
    if (IS_WEBSITE_DEMO) {
      if (triggerDemoLogout()) return;
      setCurrentUser(DEFAULT_DEMO_USER);
      return;
    }
    api.logout();`,
  );

  if (!s.includes('triggerDemoLogout')) {
    s = s.replace(
      /import \{ DEFAULT_DEMO_USER, getActiveDemoUser, IS_WEBSITE_DEMO \} from '\.\/demo\/demoConfig';/,
      `import { DEFAULT_DEMO_USER, getActiveDemoUser, IS_WEBSITE_DEMO } from './demo/demoConfig';
import { triggerDemoLogout } from './demo/demoSession';`,
    );
  }

  s = patchDemoBootLoading(s);

  return s;
}

/** Fix boot loader stuck on "Sincronizzazione dati in corso" in website demo (React Strict Mode). */
function patchDemoBootLoading(s) {
  if (s.includes('bootGenerationRef')) return s;

  s = s.replace(
    'const bootStartedForUser = useRef<string | null>(null);',
    'const bootStartedForUser = useRef<string | null>(null);\n  const bootGenerationRef = useRef(0);',
  );

  s = s.replace(
    /  useEffect\(\(\) => \{\n    if \(!currentUser\?\.id\) return;\n    if \(bootStartedForUser\.current === currentUser\.id\) return;\n    bootStartedForUser\.current = currentUser\.id;\n\n    if \(isCustomerRole\(currentUser\.role\)\) \{\n      setIsBootLoading\(false\);\n      setBootError\(null\);\n      return;\n    \}\n\n    let cancelled = false;\n    \(async \(\) => \{/,
    `  useEffect(() => {
    if (!currentUser?.id) return;

    if (isCustomerRole(currentUser.role)) {
      setIsBootLoading(false);
      setBootError(null);
      bootStartedForUser.current = null;
      return;
    }

    const userId = currentUser.id;
    if (bootStartedForUser.current === userId) return;
    bootStartedForUser.current = userId;

    const generation = ++bootGenerationRef.current;
    let cancelled = false;

    void (async () => {`,
  );

  s = s.replace(
    `      try {
        setIsBootLoading(true);
        setBootError(null);
        console.log('🔍 Discovering server...');
        await serverUtils.resetServerCache();`,
    `      try {
        if (!IS_WEBSITE_DEMO) {
          setIsBootLoading(true);
        }
        setBootError(null);
        if (!IS_WEBSITE_DEMO) {
          console.log('🔍 Discovering server...');
          await serverUtils.resetServerCache();
        }`,
  );

  s = s.replace(
    '        if (cancelled) return;\n        applyCoreData(data, \'replace\');',
    '        if (cancelled || generation !== bootGenerationRef.current) return;\n        applyCoreData(data, \'replace\');',
  );

  s = s.replace(
    `      } catch (e: any) {
        if (cancelled) return;`,
    `      } catch (e: any) {
        if (cancelled || generation !== bootGenerationRef.current) return;`,
  );

  s = s.replace(
    `      } finally {
        if (!cancelled) {
          setIsBootLoading(false);`,
    `      } finally {
        if (generation === bootGenerationRef.current) {
          setIsBootLoading(false);`,
  );

  s = s.replace(
    '    return () => { cancelled = true; };',
    `    return () => {
      cancelled = true;
      bootStartedForUser.current = null;
    };`,
  );

  s = s.replace(
    'setIsBootLoading(!isCustomerRole(user.role));',
    'if (!IS_WEBSITE_DEMO) setIsBootLoading(!isCustomerRole(user.role));',
  );

  return s;
}

function patchDemoNavigationFiles() {
  const sidebarPath = path.join(DEST, 'components/Sidebar.tsx');
  const permissionsPath = path.join(DEST, 'components/permissions.ts');
  const mobileNavPath = path.join(DEST, 'components/mobile/MobileBottomNav.tsx');

  if (fs.existsSync(sidebarPath)) {
    let s = fs.readFileSync(sidebarPath, 'utf8');
    if (!s.includes('filterDemoNavGroups')) {
      s = s.replace(
        "import { isCustomerRole, isWorkerRole } from './permissions';",
        "import { isCustomerRole, isWorkerRole } from './permissions';\nimport { filterDemoNavGroups } from '../demo/demoNavFilter';",
      );
      s = s.replace(
        /return groups\.filter\(\(g\) => g\.items\.length > 0\);/,
        'return filterDemoNavGroups(groups);',
      );
      s = s.replace(
        /if \(isCustomer\) \{\n      return \[/,
        'if (isCustomer) {\n      return filterDemoNavGroups([',
      );
      s = s.replace(
        /if \(isWorker\) \{\n      return \[/,
        'if (isWorker) {\n      return filterDemoNavGroups([',
      );
      s = s.replace(
        /title: 'Catalogo',\s*\n\s*items: \[\s*\n\s*\{ id: 'catalog-admin'[\s\S]*?\},\s*\n\s*\],\s*\n\s*\},\s*\n\s*\{\s*\n\s*title: 'Magazzino\/Catalogo',/,
        "title: 'Magazzino/Catalogo',",
      );
      fs.writeFileSync(sidebarPath, s, 'utf8');
      console.log('✓ Sidebar demo nav filter patched');
    }
  }

  if (fs.existsSync(permissionsPath)) {
    let s = fs.readFileSync(permissionsPath, 'utf8');
    if (!s.includes('isDemoTabHidden')) {
      s = s.replace(
        "import { parseCatalogScanId } from '../utils/qrPayload';",
        "import { parseCatalogScanId } from '../utils/qrPayload';\nimport { IS_WEBSITE_DEMO } from '../demo/demoConfig';\nimport { isDemoTabHidden } from '../demo/demoNavFilter';",
      );
      s = s.replace(
        "if (isCustomerRole(role)) return 'catalog-showroom';",
        "if (isCustomerRole(role)) {\n    if (IS_WEBSITE_DEMO) return isMobile ? 'mobile-orders' : 'dashboard';\n    return 'catalog-showroom';\n  }",
      );
      s = s.replace(
        '  const tabBase = tab.split(\'?\')[0];\n  if (isCustomerRole(role)) {',
        "  const tabBase = tab.split('?')[0];\n  if (IS_WEBSITE_DEMO && isDemoTabHidden(tabBase)) return false;\n  if (isCustomerRole(role)) {",
      );
      s = s.replace(
        "  const query = redirected.includes('?') ? redirected.slice(redirected.indexOf('?')) : '';\n\n  if (isCustomerRole(role)) {",
        "  const query = redirected.includes('?') ? redirected.slice(redirected.indexOf('?')) : '';\n\n  if (IS_WEBSITE_DEMO && isDemoTabHidden(tabBase)) {\n    return getDefaultTabForRole(role, isMobile);\n  }\n\n  if (isCustomerRole(role)) {",
      );
      fs.writeFileSync(permissionsPath, s, 'utf8');
      console.log('✓ permissions demo nav filter patched');
    }
  }

  if (fs.existsSync(mobileNavPath)) {
    let s = fs.readFileSync(mobileNavPath, 'utf8');
    if (!s.includes('filterDemoNavGroups')) {
      s = s.replace(
        "import { isWorkerRole } from '../permissions';",
        "import { isWorkerRole } from '../permissions';\nimport { filterDemoNavGroups, filterDemoNavItems } from '@cms/demo/demoNavFilter';",
      );
      s = s.replace('if (isWorker) return WORKER_MORE_SECTIONS;', 'if (isWorker) return filterDemoNavGroups(WORKER_MORE_SECTIONS);');
      s = s.replace(
        /const officeItems = \[/,
        'const officeItems = filterDemoNavItems([',
      );
      s = s.replace(
        /const catalogItems = \[/,
        'const catalogItems = filterDemoNavItems([',
      );
      s = s.replace(
        /\];\s*\n\s*return \[\s*\n\s*\{ title: 'Ufficio', items: officeItems \}/,
        ']);\n    return filterDemoNavGroups([\n      { title: \'Ufficio\', items: officeItems }',
      );
      s = s.replace(/\]\.filter\(\(s\) => s\.items\.length > 0\);/, ']);');
      fs.writeFileSync(mobileNavPath, s, 'utf8');
      console.log('✓ MobileBottomNav demo nav filter patched');
    }
  }
}

function syncApiHttp() {
  const src = path.join(ROOT, 'services/api.ts');
  const dst = path.join(DEST, 'services/api.http.ts');
  if (!fs.existsSync(src)) {
    console.warn('⚠️  Root services/api.ts not found — skipping api.http.ts');
    return;
  }
  const content = rewriteImports(fs.readFileSync(src, 'utf8'));
  fs.writeFileSync(dst, content, 'utf8');
  console.log('✓ services/api.http.ts updated from root');
}

function main() {
  console.log('Syncing CMS → website/src/system …');
  console.log(`  Root: ${ROOT}`);
  console.log(`  Dest: ${DEST}`);

  fs.mkdirSync(DEST, { recursive: true });

  let copied = 0;
  for (const dir of COPY_DIRS) {
    copied += walkCopy(path.join(ROOT, dir), path.join(DEST, dir), dir);
  }

  for (const file of COPY_FILES) {
    const src = path.join(ROOT, file);
    const dst = path.join(DEST, file);
    if (!fs.existsSync(src)) continue;
    fs.mkdirSync(path.dirname(dst), { recursive: true });
    if (file === 'App.tsx') {
      const patched = patchAppForDemo(fs.readFileSync(src, 'utf8'));
      fs.writeFileSync(dst, patched, 'utf8');
    } else {
      fs.copyFileSync(src, dst);
    }
    copied++;
  }

  // Restore protected mock API (never overwrite from root)
  if (!fs.existsSync(path.join(DEST, 'services/api.ts'))) {
    console.error('❌ Missing services/api.ts mock — run demo setup first');
    process.exit(1);
  }

  syncApiHttp();
  walkPatch(DEST);
  patchTsFile(path.join(DEST, 'App.tsx'));
  patchTsFile(path.join(DEST, 'types.ts'));
  patchDemoNavigationFiles();

  console.log(`✓ Synced ${copied} files`);
  console.log('✓ Preserved: demo/, services/api.ts');
  console.log('Done. Run: npm run build (in website/)');
}

main();
