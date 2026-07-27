import React from 'react';
import { Copy, Trash2, ArrowUp, ArrowDown } from 'lucide-react';

interface InspectorElementActionsProps {
  canDuplicate?: boolean;
  canDelete?: boolean;
  canReorder?: boolean;
  onDuplicate?: () => void;
  onDelete?: () => void;
  onBringToFront?: () => void;
  onSendToBack?: () => void;
}

export const InspectorElementActions: React.FC<InspectorElementActionsProps> = ({
  canDuplicate = true,
  canDelete = true,
  canReorder = false,
  onDuplicate,
  onDelete,
  onBringToFront,
  onSendToBack,
}) => (
  <div className="px-5 pb-5 space-y-2">
    <p className="text-[10px] font-bold uppercase tracking-wider text-[#5c6478]">Azioni</p>
    <div className="grid grid-cols-2 gap-2">
      {onDuplicate && (
        <button
          type="button"
          disabled={!canDuplicate}
          onClick={onDuplicate}
          className="flex items-center justify-center gap-1.5 py-2 rounded-xl border border-[#2d3548] bg-[#222836] text-[#c5cad6] text-xs font-semibold hover:border-[#3b6fd9]/50 hover:text-[#e8ebf2] disabled:opacity-40"
        >
          <Copy size={13} /> Duplica
        </button>
      )}
      {onDelete && (
        <button
          type="button"
          disabled={!canDelete}
          onClick={onDelete}
          className="flex items-center justify-center gap-1.5 py-2 rounded-xl border border-[#5c3030] bg-[#2a1f1f] text-[#e8a0a0] text-xs font-semibold hover:bg-[#3a2525] disabled:opacity-40"
        >
          <Trash2 size={13} /> Elimina
        </button>
      )}
      {canReorder && onBringToFront && (
        <button
          type="button"
          onClick={onBringToFront}
          className="flex items-center justify-center gap-1.5 py-2 rounded-xl border border-[#2d3548] bg-[#222836] text-[#8b93a7] text-xs font-semibold hover:border-[#3b6fd9]/50 hover:text-[#e8ebf2]"
        >
          <ArrowUp size={13} /> Primo piano
        </button>
      )}
      {canReorder && onSendToBack && (
        <button
          type="button"
          onClick={onSendToBack}
          className="flex items-center justify-center gap-1.5 py-2 rounded-xl border border-[#2d3548] bg-[#222836] text-[#8b93a7] text-xs font-semibold hover:border-[#3b6fd9]/50 hover:text-[#e8ebf2]"
        >
          <ArrowDown size={13} /> Sfondo
        </button>
      )}
    </div>
  </div>
);
