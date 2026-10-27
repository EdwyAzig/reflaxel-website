// i18n: explicit source copy
import { translate as tr, localizeHref } from '@/i18n/core';
import { useEffect } from 'react';
import { getAppUrl } from '@/config/appUrl';

/** Opens the configured RE: Flaxel client workspace. */
export function LoginRedirectPage() {
  useEffect(() => {
    window.location.replace(localizeHref(getAppUrl())??getAppUrl());
  }, []);

  return (
    <div className="flex min-h-[50vh] items-center justify-center bg-white">
      <p className="text-sm text-slate-500">{tr("Reindirizzamento all&apos;area riservata...")}</p>
    </div>
  );
}
