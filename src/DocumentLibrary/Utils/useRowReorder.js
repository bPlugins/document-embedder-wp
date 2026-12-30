import { useEffect, useRef, useState } from "react";

const EDGE = 60; // px from the edge of the scroll area where auto-scroll starts
const MAX_SPEED = 14; // px per frame

/** Old indexes in their new order after moving one item: (4, 0, 2) → [1, 2, 0, 3]. */
export const getMovedOrder = (length, from, to) => {
  const order = Array.from({ length }, (_, i) => i);
  order.splice(to, 0, order.splice(from, 1)[0]);
  return order;
};

const getScroller = (node) => {
  for (let el = node?.parentElement; el; el = el.parentElement) {
    const { overflowY } = window.getComputedStyle(el);
    if (/(auto|scroll)/.test(overflowY) && el.scrollHeight > el.clientHeight) return el;
  }
  return document.scrollingElement || document.documentElement;
};

/**
 * Reorder table rows from a handle, with a mouse, touch, pen or the arrow keys.
 *
 * Pointer events rather than HTML5 drag and drop, which does not work on touch
 * screens. onMove runs once, on drop, so the preview is not redrawn mid-drag.
 *
 * @param {number}   count  Number of rows.
 * @param {Function} onMove Called with (from, to) when a row changes place.
 */
const useRowReorder = (count, onMove) => {
  const bodyRef = useRef(null);
  const dragRef = useRef(null);
  const frameRef = useRef(0);
  const focusRef = useRef(null);
  // slot is the gap the row would drop into: 0 is above the first row, count is below the last.
  const [drag, setDrag] = useState(null);

  const getHandle = (index) => bodyRef.current?.rows[index]?.querySelector(".bpldl-drag-handle");

  const updateSlot = () => {
    const current = dragRef.current;
    if (!current || !bodyRef.current) return;

    const rows = Array.from(bodyRef.current.rows);
    const below = rows.findIndex((row) => {
      const rect = row.getBoundingClientRect();
      return current.y < rect.top + rect.height / 2;
    });
    const slot = below === -1 ? rows.length : below;

    if (slot !== current.slot) {
      current.slot = slot;
      setDrag({ from: current.from, slot });
    }
  };

  const autoScroll = () => {
    const current = dragRef.current;
    if (!current) return;

    const { scroller, y } = current;
    const isPage = scroller === document.scrollingElement || scroller === document.documentElement;
    const rect = scroller.getBoundingClientRect();
    const top = isPage ? 0 : Math.max(0, rect.top);
    const bottom = isPage ? window.innerHeight : Math.min(window.innerHeight, rect.bottom);

    let speed = 0;
    if (y < top + EDGE) speed = -Math.min(1, (top + EDGE - y) / EDGE) * MAX_SPEED;
    else if (y > bottom - EDGE) speed = Math.min(1, (y - bottom + EDGE) / EDGE) * MAX_SPEED;

    // Only once the pointer has moved, so pressing a handle near an edge does not scroll.
    if (speed && current.moved) {
      scroller.scrollTop += speed;
      updateSlot();
    }
    frameRef.current = window.requestAnimationFrame(autoScroll);
  };

  const stop = () => {
    window.cancelAnimationFrame(frameRef.current);
    dragRef.current = null;
    setDrag(null);
  };

  useEffect(() => () => window.cancelAnimationFrame(frameRef.current), []);

  // Rows are keyed by position, so after a move the focus has to follow the document.
  useEffect(() => {
    if (focusRef.current === null) return;
    getHandle(focusRef.current)?.focus();
    focusRef.current = null;
  });

  const move = (from, to) => {
    if (to === from || to < 0 || to >= count) return;
    focusRef.current = to;
    onMove(from, to);
  };

  const getHandleProps = (index) => ({
    onPointerDown: (e) => {
      if (e.button !== 0 || !e.isPrimary) return;
      e.preventDefault();
      e.currentTarget.focus({ preventScroll: true });
      e.currentTarget.setPointerCapture(e.pointerId);
      dragRef.current = {
        from: index,
        slot: index,
        y: e.clientY,
        startY: e.clientY,
        moved: false,
        scroller: getScroller(bodyRef.current),
      };
      setDrag({ from: index, slot: index });
      frameRef.current = window.requestAnimationFrame(autoScroll);
    },
    onPointerMove: (e) => {
      const current = dragRef.current;
      if (!current) return;
      current.y = e.clientY;
      if (!current.moved && Math.abs(e.clientY - current.startY) < 4) return;
      current.moved = true;
      updateSlot();
    },
    onPointerUp: () => {
      const current = dragRef.current;
      if (!current) return;
      stop();
      if (current.moved) {
        move(current.from, current.slot > current.from ? current.slot - 1 : current.slot);
      }
    },
    onPointerCancel: stop,
    onKeyDown: (e) => {
      if (e.key === "Escape" && dragRef.current) {
        e.preventDefault();
        stop();
      } else if ((e.key === "ArrowUp" || e.key === "ArrowDown") && !dragRef.current) {
        e.preventDefault();
        move(index, index + (e.key === "ArrowUp" ? -1 : 1));
      }
    },
  });

  const getRowClass = (index) => {
    if (!drag) return "";
    if (index === drag.from) return "is-dragging";
    // The gaps on either side of the dragged row leave it where it is: no line there.
    if (drag.slot === drag.from || drag.slot === drag.from + 1) return "";
    if (index === drag.slot) return "is-drop-before";
    if (index === count - 1 && drag.slot === count) return "is-drop-after";
    return "";
  };

  return { bodyRef, isDragging: drag !== null, getHandleProps, getRowClass };
};

export default useRowReorder;
