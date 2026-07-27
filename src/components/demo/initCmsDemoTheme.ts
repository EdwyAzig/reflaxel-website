import { applyTheme } from '@cms/utils/theme';
import '@cms/flexius-demo.css';

/** Apply Flexius Showroom Manager theme + CMS design tokens for the demo. */
export function initCmsDemoTheme() {
  applyTheme('light', 'indigo');
  document.documentElement.classList.add('cms-demo-active', 'cms-demo-root', 'flexius-demo-theme');
  document.body.classList.add('cms-demo-root');
}

export function clearCmsDemoTheme() {
  document.documentElement.classList.remove('cms-demo-active', 'cms-demo-root', 'flexius-demo-theme');
  document.body.classList.remove('cms-demo-root');
}
