import { signal, computed} from "@preact/signals";

type CartMap = Record<string, number>;

export const cart = signal<CartMap>({});

/** Only [id, qty] pairs with qty > 0 */
export const cartItems = computed(() =>
  Object.entries(cart.value).filter(([, q]) => q > 0)
);

/** Total items across all lines */
export const cartCount = computed(() =>
  cartItems.value.reduce((sum, [, q]) => sum + q, 0)
);

/** Fires each time an item is added (used to bump the Cart tab) */
export const cartPulse = signal(0);

/* --- ops --- */
export function addToCart(id: string, n = 1) {
  const next: CartMap = { ...cart.value };
  next[id] = (next[id] || 0) + n;
  cart.value = next;
  cartPulse.value = Date.now(); // trigger pulse
}

export function decFromCart(id: string, n = 1) {
  const next: CartMap = { ...cart.value };
  const cur = next[id] || 0;
  if (cur <= n) delete next[id];
  else next[id] = cur - n;
  cart.value = next;
}

export function removeFromCart(id: string) {
  const next: CartMap = { ...cart.value };
  delete next[id];
  cart.value = next;
}

export function clearCart() {
  cart.value = {};
}

/** Read current qty for a product id */
export function qtyOf(id: string) {
  return cart.value[id] || 0;
}
