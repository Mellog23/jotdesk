import { useLayoutEffect, useState } from 'react';

/** Track an element's inner size. Returns [ref callback, { w, h }]. */
export function useElementSize() {
  const [element, setElement] = useState(null);
  const [size, setSize] = useState({ w: 0, h: 0 });

  useLayoutEffect(() => {
    if (!element) return;
    const measure = () => setSize({ w: element.clientWidth, h: element.clientHeight });
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => observer.disconnect();
  }, [element]);

  return [setElement, size];
}
