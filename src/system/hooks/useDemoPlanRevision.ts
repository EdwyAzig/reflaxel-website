import { useEffect, useState } from 'react';
import { IS_WEBSITE_DEMO } from '@cms/demo/demoConfig';
import { DEMO_PLAN_CHANGED_EVENT } from '@cms/demo/demoPlanSession';

/** Re-render when the demo pricing plan changes (Essential / Professional / …). */
export function useDemoPlanRevision(): number {
  const [revision, setRevision] = useState(0);

  useEffect(() => {
    if (!IS_WEBSITE_DEMO) return;
    const bump = () => setRevision((n) => n + 1);
    window.addEventListener(DEMO_PLAN_CHANGED_EVENT, bump);
    return () => window.removeEventListener(DEMO_PLAN_CHANGED_EVENT, bump);
  }, []);

  return revision;
}
