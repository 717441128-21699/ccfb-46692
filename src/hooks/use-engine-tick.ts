import { useEffect } from 'react';
import { useStore } from '@/store/use-store';

/** 每秒驱动一次领域引擎（升级判定、模拟时钟推进） */
export function useEngineTick() {
  const tick = useStore((s) => s._tick);
  const hydrated = useStore((s) => s.hydrated);
  useEffect(() => {
    if (!hydrated) return;
    const id = setInterval(() => tick(), 1000);
    return () => clearInterval(id);
  }, [tick, hydrated]);
}
