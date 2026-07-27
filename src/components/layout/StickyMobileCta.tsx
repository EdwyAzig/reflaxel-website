import { Link } from 'react-router-dom';
import { LogIn } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { useContent } from '@/hooks/useContent';
import { getAppUrl } from '@/config/appUrl';

/** Sticky CTA bar for mobile — demo + area riservata */
export function StickyMobileCta() {
  const t = useContent();
  const appUrl = getAppUrl();

  return (
    <div
      className="lg:hidden fixed bottom-0 inset-x-0 z-40 p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] bg-white/95 backdrop-blur-md border-t border-slate-200 shadow-[0_-4px_24px_rgba(0,0,0,0.08)]"
      aria-label="Azioni rapide"
    >
      <div className="flex gap-2 max-w-lg mx-auto">
        <Link to="/demo" className="flex-1">
          <Button variant="outline" size="md" className="w-full">
            {t.stickyCta.demo}
          </Button>
        </Link>
        <a href={appUrl} className="flex-1">
          <Button size="md" className="w-full shadow-md shadow-cyan-500/20">
            <LogIn size={15} />
            {t.stickyCta.reserved}
          </Button>
        </a>
      </div>
    </div>
  );
}
