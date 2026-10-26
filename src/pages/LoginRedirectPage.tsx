import { useEffect } from 'react';
import { getAppUrl } from '@/config/appUrl';

/** Opens the configured RE: Flaxel client workspace. */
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
