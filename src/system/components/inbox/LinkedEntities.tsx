import React from 'react';
import type { LinkedEntityChip } from '../../inbox/conversationHelpers';
import { Briefcase, Users, FileText, ShoppingCart, Truck, CreditCard } from 'lucide-react';

const ENTITY_ICONS: Record<LinkedEntityChip['type'], React.ComponentType<{ size?: number; className?: string }>> = {
  supplier: Briefcase,
  client: Users,
  purchaseRequest: FileText,
  order: ShoppingCart,
  shipment: Truck,
  invoice: CreditCard,
};

interface LinkedEntitiesProps {
  entities: LinkedEntityChip[];
  compact?: boolean;
}

export function LinkedEntities({ entities, compact }: LinkedEntitiesProps) {
  if (!entities.length) {
    return (
      <p className={`text-slate-400 italic ${compact ? 'text-[11px]' : 'text-xs'}`}>
        Nessun collegamento business
      </p>
    );
  }

  return (
    <div className="flex flex-wrap gap-2">
      {entities.map((entity) => {
        const Icon = ENTITY_ICONS[entity.type];
        return (
          <span
            key={`${entity.type}-${entity.label}`}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 bg-white border border-slate-200 rounded-lg font-semibold text-slate-700 ${
              compact ? 'text-[10px]' : 'text-xs'
            }`}
          >
            <Icon size={compact ? 11 : 13} className="text-slate-400 shrink-0" />
            {entity.label}
          </span>
        );
      })}
    </div>
  );
}
