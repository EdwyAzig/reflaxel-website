// i18n: explicit source copy
import { translate as tr, localizeHref } from '@/i18n/core';
import { forwardRef, useId, useRef, type PointerEvent } from 'react';
import { formats, type Layer, type Project } from './types';
import { wrapText } from './engine';
import { downloadFile } from './storage';

export const StudioCanvas = forwardRef<SVGSVGElement, {
  project: Project; selected?: string; guides?: boolean; onSelect?: (id: string) => void;
  onMove?: (id: string, x: number, y: number) => void; onStartMove?: () => void;
}>(function StudioCanvas({ project, selected, guides, onSelect, onMove, onStartMove }, ref) {
  const prefix = useId().replace(/:/g, '');
  const { width, height } = formats[project.format];
  const drag = useRef<{ id: string; startX: number; startY: number; x: number; y: number; matrix: DOMMatrix; moved: boolean } | null>(null);
  const start = (event: PointerEvent<SVGGElement>, layer: Layer) => {
    if (!onSelect) return;
    event.stopPropagation(); onSelect(layer.id);
    if (layer.locked || !onMove) return;
    const matrix = event.currentTarget.ownerSVGElement?.getScreenCTM()?.inverse();
    if (!matrix) return;
    const point = new DOMPoint(event.clientX, event.clientY).matrixTransform(matrix);
    drag.current = { id: layer.id, startX: point.x, startY: point.y, x: layer.x, y: layer.y, matrix, moved: false };
    event.currentTarget.setPointerCapture(event.pointerId);
  };
  const move = (event: PointerEvent<SVGGElement>) => {
    const d = drag.current; if (!d || !onMove) return;
    const point = new DOMPoint(event.clientX, event.clientY).matrixTransform(d.matrix);
    if (!d.moved) {
      if (Math.hypot(point.x - d.startX, point.y - d.startY) < 4) return;
      onStartMove?.(); d.moved = true;
    }
    let x = d.x + point.x - d.startX, y = d.y + point.y - d.startY;
    // Snap to an 8 px grid; use Alt for precise placement.
    if (!event.altKey) { x = Math.round(x / 8) * 8; y = Math.round(y / 8) * 8; }
    onMove(d.id, Math.round(x), Math.round(y));
  };
  return <svg ref={ref} viewBox={`0 0 ${width} ${height}`} width={width} height={height} xmlns="http://www.w3.org/2000/svg" role="img" aria-label={(tr("Composizione: ") + (project.name) + tr(""))} className="cs-artboard" style={{ touchAction: onMove ? 'none' : 'auto' }}>
    <title>{project.name}</title>
    <defs>
      <pattern id={`${prefix}-paper`} width="36" height="36" patternUnits="userSpaceOnUse"><circle cx="1" cy="1" r=".65" fill={project.ink} opacity=".07"/></pattern>
      {project.layers.map((l, index) => <g key={l.id}>
        <clipPath id={`${prefix}-clip-${index}`}><rect width={l.width} height={l.height} rx={l.radius ?? 0}/></clipPath>
        {l.type === 'text' && <clipPath id={`${prefix}-text-${index}`}><rect width={l.width} height={l.height}/></clipPath>}
        <filter id={`${prefix}-filter-${index}`} x="-50%" y="-50%" width="200%" height="200%" colorInterpolationFilters="sRGB">
          {l.type === 'image' && <><feComponentTransfer><feFuncR type="linear" slope={(l.brightness ?? 1) * (l.contrast ?? 1)} intercept={.5 * (1 - (l.contrast ?? 1))}/><feFuncG type="linear" slope={(l.brightness ?? 1) * (l.contrast ?? 1)} intercept={.5 * (1 - (l.contrast ?? 1))}/><feFuncB type="linear" slope={(l.brightness ?? 1) * (l.contrast ?? 1)} intercept={.5 * (1 - (l.contrast ?? 1))}/></feComponentTransfer><feColorMatrix type="saturate" values={String(l.saturation ?? 1)}/></>}
          {l.shadow && <feDropShadow dx="0" dy={project.card === 'neon' ? 0 : 18} stdDeviation={project.card === 'neon' ? 25 : 18} floodColor={project.card === 'neon' ? project.accent : '#161521'} floodOpacity=".32"/>}
        </filter>
      </g>)}
    </defs>
    <rect width={width} height={height} fill={project.background}/>
    <rect width={width} height={height} fill={`url(#${prefix}-paper)`}/>
    {project.layers.filter(l => !l.hidden).map(l => {
      const index = project.layers.indexOf(l);
      const lines = l.type === 'text' ? wrapText(l.text ?? '', l.width, l.fontSize ?? 28, l.fontFamily === 'Georgia') : [];
      return <g key={l.id} transform={`translate(${l.x} ${l.y}) rotate(${l.rotation} ${l.width / 2} ${l.height / 2})`} opacity={l.opacity}
        onPointerDown={e => start(e, l)} onPointerMove={move} onPointerUp={() => { drag.current = null; }} onPointerCancel={() => { drag.current = null; }} style={{ cursor: onSelect ? l.locked ? 'pointer' : 'move' : undefined }}>
        {l.type === 'rect' && <rect width={l.width} height={l.height} rx={l.radius ?? 0} fill={l.fill} filter={l.shadow ? `url(#${prefix}-filter-${index})` : undefined}/>}
        {l.type === 'ellipse' && <ellipse cx={l.width / 2} cy={l.height / 2} rx={l.width / 2} ry={l.height / 2} fill={l.fill}/>}
        {l.type === 'image' && l.src && <g filter={`url(#${prefix}-filter-${index})`}><image href={localizeHref(l.src)} width={l.width} height={l.height} preserveAspectRatio={l.fit === 'contain' ? 'xMidYMid meet' : 'xMidYMid slice'} clipPath={`url(#${prefix}-clip-${index})`}/></g>}
        {l.type === 'text' && <g clipPath={`url(#${prefix}-text-${index})`}><text fill={l.fill} fontFamily={l.fontFamily ?? 'sans-serif'} fontSize={l.fontSize ?? 28} fontWeight={l.fontWeight ?? 400}>{lines.map((line, i) => <tspan key={i} x="0" y={(l.fontSize ?? 28) * (.88 + i * 1.12)}>{line}</tspan>)}</text></g>}
        {onSelect && selected === l.id && <g data-editor-only="true" pointerEvents="none"><rect x="-7" y="-7" width={l.width + 14} height={l.height + 14} fill="none" stroke="#7660c3" strokeWidth="3" strokeDasharray={l.locked ? '12 8' : undefined}/>{[[0, 0], [l.width, 0], [0, l.height], [l.width, l.height]].map(([x, y], i) => <rect key={i} x={x - 6} y={y - 6} width="12" height="12" fill="white" stroke="#7660c3" strokeWidth="2"/>)}</g>}
      </g>;
    })}
    {guides && <g data-editor-only="true" pointerEvents="none"><rect x={width * .055} y={project.format === 'story' ? height * .12 : height * .04} width={width * .89} height={project.format === 'story' ? height * .76 : height * .92} fill="none" stroke="#7d60cc" strokeWidth="2" strokeDasharray="10 9"/><line x1={width / 2} x2={width / 2} y1="0" y2={height} stroke="#7d60cc" opacity=".3" strokeDasharray="8 8"/></g>}
  </svg>;
});

export async function exportArtboard(svg: SVGSVGElement, project: Project, type: 'png' | 'jpeg', transparent: boolean) {
  await document.fonts.ready;
  const copy = svg.cloneNode(true) as SVGSVGElement;
  copy.querySelectorAll('[data-editor-only]').forEach(n => n.remove());
  if (transparent) { copy.querySelectorAll(':scope > rect').forEach(n => n.remove()); }
  // Embed assets so the downloaded bitmap is independent of the website and object URLs.
  await Promise.all([...copy.querySelectorAll('image')].map(async img => {
    const src = img.getAttribute('href'); if (!src || src.startsWith('data:')) return;
    const response = await fetch(src); if (!response.ok) throw new Error(tr("Una fotografia non è disponibile. Ricaricala prima di esportare."));
    const blob = await response.blob();
    const data = await new Promise<string>((resolve, reject) => { const reader = new FileReader(); reader.onload = () => resolve(String(reader.result)); reader.onerror = reject; reader.readAsDataURL(blob); });
    img.setAttribute('href', data);
  }));
  const { width, height } = formats[project.format];
  copy.setAttribute('width', String(width)); copy.setAttribute('height', String(height));
  const source = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(new XMLSerializer().serializeToString(copy));
  const img = new Image(); img.src = source; await img.decode();
  const canvas = document.createElement('canvas'); canvas.width = width; canvas.height = height;
  const ctx = canvas.getContext('2d')!;
  if (type === 'jpeg') { ctx.fillStyle = project.background; ctx.fillRect(0, 0, width, height); }
  ctx.drawImage(img, 0, 0);
  const blob = await new Promise<Blob>((resolve, reject) => canvas.toBlob(b => b ? resolve(b) : reject(new Error(tr("Esportazione non riuscita."))), `image/${type}`, .95));
  downloadFile(blob, `${project.name.replace(/[^\p{L}\p{N}_-]+/gu, '-').slice(0, 70) || 'creazione'}.${type === 'jpeg' ? 'jpg' : 'png'}`);
}
