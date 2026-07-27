/** Shared toolbar button styles — premium B2B chrome */
export const MAP_TOOL_BTN =
  'inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-xs font-semibold transition-all select-none';

export function mapToolBtn(active: boolean): string {
  return active
    ? `${MAP_TOOL_BTN} bg-[#3b6fd9] text-white border-[#3b6fd9] shadow-sm`
    : `${MAP_TOOL_BTN} bg-[#222836] text-[#8b93a7] border-[#2d3548] hover:border-[#3b6fd9]/60 hover:text-[#e8ebf2]`;
}

/** Chrome toolbar tool with icon + caption */
export function mapChromeToolBtn(active: boolean): string {
  return active
    ? 'flex flex-col items-center justify-center gap-0.5 min-w-[3.25rem] px-2 py-1.5 rounded-lg border text-[9px] font-semibold tracking-wide transition-all select-none bg-[#3b6fd9] text-white border-[#3b6fd9] shadow-sm'
    : 'flex flex-col items-center justify-center gap-0.5 min-w-[3.25rem] px-2 py-1.5 rounded-lg border text-[9px] font-semibold tracking-wide transition-all select-none bg-[#222836] text-[#8b93a7] border-[#2d3548] hover:border-[#3b6fd9]/60 hover:text-[#e8ebf2]';
}

export function mapToolBtnMuted(disabled?: boolean): string {
  return `${MAP_TOOL_BTN} bg-[#222836] text-[#8b93a7] border-[#2d3548]${
    disabled ? ' opacity-40 cursor-not-allowed' : ' hover:border-[#3b6fd9]/50 hover:text-[#e8ebf2] hover:bg-[#252b3a]'
  }`;
}

export function mapChromePanel(): string {
  return 'bg-[#1a1f2b] border-[#2d3548] text-[#e8ebf2]';
}

export function mapFloatingPanel(): string {
  return 'rounded-xl border border-[#2d3548] bg-[#1a1f2b]/95 text-[#e8ebf2] shadow-[0_8px_32px_rgba(0,0,0,0.35)] backdrop-blur-sm';
}

export function mapLayerChip(active: boolean): string {
  return `inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[10px] font-semibold transition-all ${
    active
      ? 'bg-[#3b6fd9] text-white shadow-sm'
      : 'text-[#8b93a7] hover:bg-[#222836] hover:text-[#e8ebf2]'
  }`;
}
