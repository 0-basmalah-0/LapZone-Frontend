import { createContext, useCallback, useContext, useMemo, useState } from 'react';
import { readIdList, writeIdList } from '@/utils/session';

interface SavedContextValue {
  wishlist: number[];
  compare: number[];
  toggleWishlist: (id: number) => void;
  toggleCompare: (id: number) => boolean;
  clearCompare: () => void;
}

const SavedContext = createContext<SavedContextValue | null>(null);

export function SavedProvider({ children }: { children: React.ReactNode }) {
  const [wishlist, setWishlist] = useState<number[]>(() => readIdList('wishlist'));
  const [compare, setCompare] = useState<number[]>(() => readIdList('compare'));

  const toggleWishlist = useCallback((id: number) => {
    setWishlist((current) => {
      const next = current.includes(id) ? current.filter((item) => item !== id) : [...current, id];
      writeIdList('wishlist', next);
      return next;
    });
  }, []);

  const toggleCompare = useCallback((id: number) => {
    let added = false;
    setCompare((current) => {
      if (current.includes(id)) {
        const next = current.filter((item) => item !== id);
        writeIdList('compare', next);
        return next;
      }
      if (current.length >= 3) return current;
      added = true;
      const next = [...current, id];
      writeIdList('compare', next);
      return next;
    });
    return added || compare.includes(id);
  }, [compare]);

  const clearCompare = useCallback(() => {
    writeIdList('compare', []);
    setCompare([]);
  }, []);

  const value = useMemo(
    () => ({ wishlist, compare, toggleWishlist, toggleCompare, clearCompare }),
    [wishlist, compare, toggleWishlist, toggleCompare, clearCompare],
  );

  return <SavedContext.Provider value={value}>{children}</SavedContext.Provider>;
}

export function useSaved(): SavedContextValue {
  const context = useContext(SavedContext);
  if (!context) throw new Error('useSaved must be used within SavedProvider');
  return context;
}
