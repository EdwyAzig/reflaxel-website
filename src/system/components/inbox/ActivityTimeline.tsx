import React from 'react';
import {
  Mail, Send, Paperclip, Briefcase, Users, FileText,
  ShoppingCart, Truck, CreditCard, CheckSquare, Archive, ListTodo,
} from 'lucide-react';
import type { ActivityEvent } from '../../inbox/activityTimeline';
import { formatActivityTime } from '../../inbox/activityTimeline';

const ICONS: Record<string, React.ComponentType<{ size?: number; className?: string }>> = {
  email_received: Mail,
  email_sent: Send,
  attachment_received: Paperclip,
  supplier_linked: Briefcase,
  client_linked: Users,
  purchase_request_linked: FileText,
  ddt_created: Truck,
  invoice_created: CreditCard,
  task_created: ListTodo,
  marked_handled: CheckSquare,
  archived: Archive,
};

interface ActivityTimelineProps {
  events: ActivityEvent[];
  loading?: boolean;
}

export function ActivityTimeline({ events, loading }: ActivityTimelineProps) {
  if (loading) {
    return (
      <div className="py-4 text-center text-slate-400 text-xs">Caricamento attività...</div>
    );
  }

  if (!events.length) {
    return (
      <p className="text-xs text-slate-400 italic py-2">Nessuna attività registrata.</p>
    );
  }

  return (
    <div className="space-y-0">
      {events.map((event, idx) => {
        const Icon = ICONS[event.type] || Mail;
        const isLast = idx === events.length - 1;
        return (
          <div key={event.id} className="flex gap-3 relative">
            {!isLast && (
              <div className="absolute left-[11px] top-6 bottom-0 w-px bg-slate-200" />
            )}
            <div className="w-6 h-6 rounded-full bg-slate-100 border border-slate-200 flex items-center justify-center shrink-0 z-10">
              <Icon size={12} className="text-slate-500" />
            </div>
            <div className="flex-1 min-w-0 pb-4">
              <div className="flex justify-between items-start gap-2">
                <p className="text-xs font-bold text-slate-800">{event.label}</p>
                <span className="text-[10px] text-slate-400 whitespace-nowrap shrink-0">
                  {formatActivityTime(event.timestamp)}
                </span>
              </div>
              {event.detail && (
                <p className="text-[11px] text-slate-600 mt-0.5 truncate">{event.detail}</p>
              )}
              {event.actor && (
                <p className="text-[10px] text-slate-400 mt-0.5">da {event.actor}</p>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}
