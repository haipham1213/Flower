// Giỏ hàng: lưu trong localStorage của trình duyệt (cửa hàng mẫu, không có máy chủ).
import {byId, SIZES, SHIP_FEE, FREE_SHIP} from './data.js';

const KEY = 'mochong-cart-v1', ORDERS = 'mochong-orders-v1';
const read = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } };
const write = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* chế độ riêng tư: giỏ chỉ sống trong phiên */ } };

let items = read(KEY, []).filter(it => byId(it.id)); // bỏ món đã ngừng bán
const subs = new Set();
const emit = () => { write(KEY, items); subs.forEach(f => f()); };

export const cart = {
  get items() { return items; },
  subscribe(f) { subs.add(f); return () => subs.delete(f); },
  // dòng = sản phẩm + cỡ + lời nhắn (cùng sản phẩm khác lời nhắn là hai thiệp khác nhau)
  add(id, size = 'chuan', qty = 1, note = '') {
    const it = items.find(x => x.id === id && x.size === size && x.note === note);
    if (it) it.qty = Math.min(99, it.qty + qty); else items.push({id, size, qty, note, key: Date.now().toString(36) + Math.random().toString(36).slice(2, 6)});
    emit();
  },
  setQty(key, qty) { const it = items.find(x => x.key === key); if (!it) return; if (qty <= 0) return this.remove(key); it.qty = Math.min(99, qty); emit(); },
  remove(key) { items = items.filter(x => x.key !== key); emit(); },
  clear() { items = []; emit(); },
  count() { return items.reduce((s, x) => s + x.qty, 0); },
  linePrice(it) { const p = byId(it.id), k = SIZES.find(s => s.id === it.size)?.k ?? 1; return Math.round(p.price * k / 1000) * 1000; },
  subtotal() { return items.reduce((s, x) => s + this.linePrice(x) * x.qty, 0); },
  ship() { const s = this.subtotal(); return s === 0 || s >= FREE_SHIP ? 0 : SHIP_FEE; },
  total() { return this.subtotal() + this.ship(); },
};

export function saveOrder(order) {
  const all = read(ORDERS, []);
  all.unshift(order);
  write(ORDERS, all.slice(0, 20));
}
export const lastOrder = code => read(ORDERS, []).find(o => o.code === code);
