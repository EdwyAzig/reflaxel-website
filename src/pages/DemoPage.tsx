import { LanguageSwitcher } from '@/components/layout/LanguageSwitcher';
// i18n: explicit source copy
import { translate as tr } from '@/i18n/core';
﻿import { useCallback, useEffect, useState } from 'react';
import CmsApp from '@cms/App';
import '@cms/cms-boot.css';
import '@cms/flexius-demo.css';
import '@cms/index.css';
import { registerDemoLogoutHandler } from '@cms/demo/demoSession';
import { startDemoIdleSession, stopDemoIdleSession, DEMO_IDLE_RESET_EVENT } from '@cms/demo/demoIdleSession';
import { api, resetDemoState } from '@cms/services/api';
import type { AuthUser } from '@cms/components/auth';
import { DemoLoginGate } from '@/components/demo/DemoLoginGate';
import { initCmsDemoTheme, clearCmsDemoTheme } from '@/components/demo/initCmsDemoTheme';

type DemoPhase = 'login' | 'app';

export function DemoPage() {
  const [phase, setPhase] = useState<DemoPhase>('login');
  const [appKey, setAppKey] = useState(0);

  const returnToLogin = useCallback(() => {
    stopDemoIdleSession();
    api.logout();
    resetDemoState();
    setPhase('login');
    setAppKey((k) => k + 1);
  }, []);

  const handleIdleReset = useCallback(() => {
    resetDemoState();
    setAppKey((k) => k + 1);
    window.dispatchEvent(new CustomEvent(DEMO_IDLE_RESET_EVENT));
  }, []);

  useEffect(() => {
    const prevTitle = document.title;
    document.title = tr("RE: Flaxel Software — Demo");
    return () => {
      document.title = prevTitle;
    };
  }, []);

  useEffect(() => {
    return () => clearCmsDemoTheme();
  }, []);

  useEffect(() => {
    if (phase === 'app') {
      registerDemoLogoutHandler(returnToLogin);
      initCmsDemoTheme();
      startDemoIdleSession(handleIdleReset);
    } else {
      registerDemoLogoutHandler(null);
      stopDemoIdleSession();
      initCmsDemoTheme();
    }
    return () => {
      registerDemoLogoutHandler(null);
      stopDemoIdleSession();
    };
  }, [phase, returnToLogin, handleIdleReset]);

  const handleEnter = useCallback((_user: AuthUser) => {
    resetDemoState();
    setPhase('app');
  }, []);

  if (phase === 'login') {
    return <><div className="demo-language"><LanguageSwitcher/></div><DemoLoginGate key={appKey} onEnter={handleEnter} /></>;
  }

  return (
    <div className="h-[100dvh] min-h-0 overflow-hidden cms-demo-root">
      <div className="demo-language"><LanguageSwitcher/></div><CmsApp key={appKey} />
    </div>
  );
}
