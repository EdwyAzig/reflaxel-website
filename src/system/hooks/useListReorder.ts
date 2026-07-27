import { useCallback, useRef, useState } from 'react';
import { reorderListItems } from '@cms/utils/orderUtils';

interface UseListReorderOptions<T> {
  items: T[];
  onReorder: (items: T[]) => void;
  disabled?: boolean;
}

export function useListReorder<T>({ items, onReorder, disabled = false }: UseListReorderOptions<T>) {
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const [overIndex, setOverIndex] = useState<number | null>(null);
  const touchStartY = useRef(0);
  const touchIndex = useRef<number | null>(null);

  const commitReorder = useCallback(
    (from: number, to: number) => {
      if (disabled || from === to) return;
      onReorder(reorderListItems(items, from, to));
    },
    [disabled, items, onReorder],
  );

  const resetDrag = useCallback(() => {
    setDragIndex(null);
    setOverIndex(null);
    touchIndex.current = null;
  }, []);

  const getDragHandleProps = (index: number) => ({
    draggable: !disabled,
    onDragStart: (e: React.DragEvent) => {
      if (disabled) return;
      e.dataTransfer.effectAllowed = 'move';
      e.dataTransfer.setData('text/plain', String(index));
      setDragIndex(index);
    },
    onDragEnd: resetDrag,
    onTouchStart: (e: React.TouchEvent) => {
      if (disabled) return;
      touchStartY.current = e.touches[0].clientY;
      touchIndex.current = index;
      setDragIndex(index);
    },
    onTouchMove: (e: React.TouchEvent) => {
      if (disabled || touchIndex.current === null) return;
      const y = e.touches[0].clientY;
      const delta = y - touchStartY.current;
      const step = Math.round(delta / 56);
      const target = Math.max(0, Math.min(items.length - 1, touchIndex.current + step));
      setOverIndex(target);
    },
    onTouchEnd: () => {
      if (disabled || touchIndex.current === null) {
        resetDrag();
        return;
      }
      const from = touchIndex.current;
      const to = overIndex ?? from;
      commitReorder(from, to);
      resetDrag();
    },
  });

  const getDropTargetProps = (index: number) => ({
    onDragOver: (e: React.DragEvent) => {
      if (disabled) return;
      e.preventDefault();
      e.dataTransfer.dropEffect = 'move';
      setOverIndex(index);
    },
    onDragLeave: () => {
      setOverIndex((prev) => (prev === index ? null : prev));
    },
    onDrop: (e: React.DragEvent) => {
      if (disabled) return;
      e.preventDefault();
      const from = dragIndex ?? Number(e.dataTransfer.getData('text/plain'));
      commitReorder(from, index);
      resetDrag();
    },
  });

  const isDragging = dragIndex !== null;
  const isDragOver = (index: number) => overIndex === index && dragIndex !== index;

  return {
    dragIndex,
    overIndex,
    isDragging,
    isDragOver,
    getDragHandleProps,
    getDropTargetProps,
    resetDrag,
  };
}
