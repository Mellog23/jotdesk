import { useCallback, useEffect, useMemo, useState } from 'react';
import { readStorage, writeStorage } from '../utils/helpers';

export const MIN_WIDTH = 320;
export const MIN_HEIGHT = 280;
const DEFAULT = { w: 480, h: 540 };

const between = (value, min, max) => Math.min(Math.max(value, min), Math.max(min, max));

/** Keep a window fully inside the workspace, shrinking it if it has to. */
export function clampRect({ x, y, w, h }, bounds) {
  const width = Math.min(Math.max(w, MIN_WIDTH), bounds.w);
  const height = Math.min(Math.max(h, MIN_HEIGHT), bounds.h);
  return { w: width, h: height, x: between(x, 0, bounds.w - width), y: between(y, 0, bounds.h - height) };
}

const topZ = (list) => list.reduce((max, win) => Math.max(max, win.z), 0);

/** Which notes are open, and where. Layout is remembered per browser. */
export function useWindows(userId) {
  const key = `jotdesk:windows:${userId}`;
  const [windows, setWindows] = useState(() => readStorage(key, []));

  useEffect(() => writeStorage(key, windows), [key, windows]);

  const patch = useCallback(
    (id, changes) => setWindows((list) => list.map((win) => (win.id === id ? { ...win, ...changes } : win))),
    [],
  );

  const actions = useMemo(
    () => ({
      open(id, bounds) {
        setWindows((list) => {
          const z = topZ(list) + 1;
          if (list.some((win) => win.id === id)) {
            return list.map((win) => (win.id === id ? { ...win, z, minimized: false } : win));
          }
          // Cascade so each new window leaves the previous title bars visible.
          const step = (list.length % 6) * 36;
          const rect = clampRect(
            { ...DEFAULT, x: Math.max(24, bounds.w * 0.32) + step, y: 32 + step },
            bounds,
          );
          return [...list, { id, z, minimized: false, maximized: false, ...rect }];
        });
      },
      focus(id) {
        setWindows((list) => {
          const target = list.find((win) => win.id === id);
          if (!target || target.z === topZ(list)) return list;
          return list.map((win) => (win.id === id ? { ...win, z: topZ(list) + 1 } : win));
        });
      },
      close: (id) => setWindows((list) => list.filter((win) => win.id !== id)),
      minimize: (id) => patch(id, { minimized: true }),
      toggleMaximize: (id) =>
        setWindows((list) => list.map((win) => (win.id === id ? { ...win, maximized: !win.maximized } : win))),
      place: (id, rect) => patch(id, rect),
      /** Drop windows whose note no longer exists. */
      prune: (ids) =>
        setWindows((list) => (list.every((win) => ids.has(win.id)) ? list : list.filter((win) => ids.has(win.id)))),
    }),
    [patch],
  );

  return { windows, windowActions: actions };
}
