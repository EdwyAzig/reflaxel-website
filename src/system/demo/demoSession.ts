/** Website demo: DemoPage registers handler so CMS logout returns to login gate. */
let logoutHandler: (() => void) | null = null;

export function registerDemoLogoutHandler(handler: (() => void) | null) {
  logoutHandler = handler;
}

export function triggerDemoLogout(): boolean {
  if (!logoutHandler) return false;
  logoutHandler();
  return true;
}
