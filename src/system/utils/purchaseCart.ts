const CART_KEY = 'aldem-purchase-cart';

export interface PurchaseCartItem {
  productId: string;
  supplierCode: string;
  name: string;
  supplierId: string;
  supplierName?: string;
  unit: string;
  quantity: number;
  expectedNetPrice?: number;
}

export function getPurchaseCart(): PurchaseCartItem[] {
  try {
    const raw = localStorage.getItem(CART_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export function savePurchaseCart(items: PurchaseCartItem[]) {
  localStorage.setItem(CART_KEY, JSON.stringify(items));
  window.dispatchEvent(new CustomEvent('purchase-cart-updated'));
}

export function addToPurchaseCart(item: Omit<PurchaseCartItem, 'quantity'> & { quantity?: number }) {
  const cart = getPurchaseCart();
  const existing = cart.find((i) => i.productId === item.productId);
  if (existing) {
    existing.quantity += item.quantity ?? 1;
  } else {
    cart.push({ ...item, quantity: item.quantity ?? 1 });
  }
  savePurchaseCart(cart);
  return cart;
}

export function removeFromPurchaseCart(productId: string) {
  const cart = getPurchaseCart().filter((i) => i.productId !== productId);
  savePurchaseCart(cart);
  return cart;
}

export function clearPurchaseCart() {
  savePurchaseCart([]);
}
