import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { addCartItem, getCart, removeCartItem, updateCartItem } from '@/services/commerce';
import type { CartLine } from '@/types/models';
import { readGuestCart, writeGuestCart, type GuestCartItem } from '@/utils/session';
import { useAuth } from './AuthContext';

interface AddInput {
  productId: number;
  productVariantId?: number | null;
  quantity: number;
  name: string;
  model: string | null;
  specs: string;
  unitPrice: number;
  image: string | null;
  stock?: number | null;
}

interface CartContextValue {
  lines: CartLine[];
  count: number;
  subtotal: number;
  loading: boolean;
  error: string | null;
  refresh: () => Promise<void>;
  add: (input: AddInput) => Promise<void>;
  setQuantity: (line: CartLine, quantity: number) => Promise<void>;
  remove: (line: CartLine) => Promise<void>;
}

const CartContext = createContext<CartContextValue | null>(null);

let activeGuestSync: Promise<void> | null = null;

function guestToLines(items: GuestCartItem[]): CartLine[] {
  return items.map((item) => ({
    key: `local-${item.productId}-${item.productVariantId ?? 0}`,
    cartItemId: null,
    productId: item.productId,
    productVariantId: item.productVariantId,
    quantity: item.quantity,
    name: item.name,
    model: item.model,
    specs: item.specs,
    unitPrice: item.unitPrice,
    image: item.image,
    stock: item.stock ?? null,
    local: true,
  }));
}

export function CartProvider({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  const [lines, setLines] = useState<CartLine[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    if (!user) {
      setLines(guestToLines(readGuestCart()));
      setError(null);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      setLines(await getCart());
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not load the cart.');
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    let cancelled = false;
    async function sync() {
      if (!user) {
        setLines(guestToLines(readGuestCart()));
        setError(null);
        setLoading(false);
        return;
      }

      setLoading(true);
      setError(null);

      if (activeGuestSync) {
        await activeGuestSync.catch(() => undefined);
      }
      if (cancelled) return;

      const guest = readGuestCart();
      const failed: GuestCartItem[] = [];
      const syncErrors: string[] = [];

      const runSync = async () => {
        for (let index = 0; index < guest.length; index += 1) {
          if (cancelled) {
            failed.push(...guest.slice(index));
            break;
          }
          const item = guest[index];
          try {
            await addCartItem(item.productId, item.quantity, item.productVariantId);
            writeGuestCart([...failed, ...guest.slice(index + 1)]);
          } catch (err) {
            failed.push(item);
            syncErrors.push(`${item.name}: ${err instanceof Error ? err.message : 'Could not sync item.'}`);
          }
        }
      };

      const syncPromise = guest.length > 0 ? runSync() : Promise.resolve();
      activeGuestSync = syncPromise;
      try {
        await syncPromise;
      } finally {
        if (activeGuestSync === syncPromise) activeGuestSync = null;
      }

      if (cancelled) return;

      try {
        const next = await getCart();
        if (!cancelled) {
          setLines(next);
          setError(syncErrors.length ? syncErrors.join(' ') : null);
        }
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : 'Could not sync the cart.');
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    void sync();
    return () => {
      cancelled = true;
    };
  }, [user]);

  const add = useCallback(async (input: AddInput) => {
    if (!user) {
      const current = readGuestCart();
      const variantId = input.productVariantId ?? null;
      const index = current.findIndex((item) => item.productId === input.productId && item.productVariantId === variantId);
      const stockLimit = typeof input.stock === 'number' ? input.stock : (index >= 0 ? (current[index].stock ?? null) : null);

      if (stockLimit !== null && stockLimit <= 0) {
        throw new Error('This laptop is out of stock.');
      }

      if (index >= 0) {
        const currentQty = current[index].quantity;
        if (stockLimit !== null && currentQty >= stockLimit) {
          throw new Error(`Only ${stockLimit} available in stock.`);
        }
        const desired = currentQty + input.quantity;
        current[index] = {
          ...current[index],
          quantity: stockLimit !== null ? Math.min(desired, stockLimit) : desired,
          stock: stockLimit,
        };
      } else {
        const nextQty = Math.max(1, stockLimit !== null ? Math.min(input.quantity, stockLimit) : input.quantity);
        current.push({
          productId: input.productId,
          productVariantId: variantId,
          quantity: nextQty,
          name: input.name,
          model: input.model,
          specs: input.specs,
          unitPrice: input.unitPrice,
          image: input.image,
          stock: stockLimit,
        });
      }
      writeGuestCart(current);
      setLines(guestToLines(current));
      return;
    }
    await addCartItem(input.productId, input.quantity, input.productVariantId);
    await refresh();
  }, [refresh, user]);

  const setQuantity = useCallback(async (line: CartLine, quantity: number) => {
    const nextQuantity = Math.max(1, quantity);
    if (line.local || !user || !line.cartItemId) {
      const current = readGuestCart().map((item) => {
        if (item.productId !== line.productId || item.productVariantId !== line.productVariantId) return item;
        const stockLimit = item.stock ?? line.stock;
        const clamped = typeof stockLimit === 'number' && stockLimit > 0 ? Math.min(nextQuantity, stockLimit) : nextQuantity;
        return { ...item, quantity: clamped };
      });
      writeGuestCart(current);
      setLines(guestToLines(current));
      return;
    }
    await updateCartItem(line.cartItemId, nextQuantity);
    await refresh();
  }, [refresh, user]);

  const remove = useCallback(async (line: CartLine) => {
    if (line.local || !user || !line.cartItemId) {
      const current = readGuestCart().filter((item) => !(item.productId === line.productId && item.productVariantId === line.productVariantId));
      writeGuestCart(current);
      setLines(guestToLines(current));
      return;
    }
    await removeCartItem(line.cartItemId);
    await refresh();
  }, [refresh, user]);

  const count = lines.reduce((sum, line) => sum + line.quantity, 0);
  const subtotal = lines.reduce((sum, line) => sum + line.quantity * line.unitPrice, 0);
  const value = useMemo(
    () => ({ lines, count, subtotal, loading, error, refresh, add, setQuantity, remove }),
    [lines, count, subtotal, loading, error, refresh, add, setQuantity, remove],
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart(): CartContextValue {
  const context = useContext(CartContext);
  if (!context) throw new Error('useCart must be used within CartProvider');
  return context;
}
