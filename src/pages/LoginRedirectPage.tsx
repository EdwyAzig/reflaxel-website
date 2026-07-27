import { useEffect } from 'react';
import { getAppUrl } from '@/config/appUrl';

/** Redirects to the production gestionale (app.flexius.it). */
export function LoginRedirectPage() {
  useEffect(() => {
    window.location.replace(getAppUrl());
  }, []);

  return (
    <div className="flex min-h-[50vh] items-center justify-center bg-white">
      <p className="text-sm text-slate-500">Reindirizzamento all&apos;area riservata...</p>
    </div>
  );
}
