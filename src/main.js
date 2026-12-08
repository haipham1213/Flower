// Mộc Hồng — khung trang: định tuyến (History API), đầu/chân trang, ngăn giỏ hàng, thông báo nhỏ.
import {cart} from './cart.js';
import {byId, img, vnd, SIZES, FREE_SHIP} from './data.js';
import * as home from './pages/home.js';
import * as shop from './pages/shop.js';
import * as product from './pages/product.js';
import * as checkout from './pages/checkout.js';

export const $ = (s, r = document) => r.querySelector(s);
export const esc = s => String(s).replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
export const ROSE_SVG = `<svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M16 6c-5 0-8 3.6-8 8.2C8 20 11.8 24 16 24s8-4 8-9.8C24 9.6 21 6 16 6z"/><path d="M16 10.5c-2.6 0-4 1.8-4 4 0 2.6 1.8 4.6 4 4.6s4-2 4-4.6c0-2.2-1.4-4-4-4z"/><path d="M16 14c-.9 0-1.5.7-1.5 1.5S15.1 17 16 17"/><path d="M16 24v4M16 27c-2-1.6-4-1.6-5.5-.4M16 26c1.8-1.2 3.6-1.2 5 0"/></svg>`;

const ROUTES = [
  [/^\/$/, home],
  [/^\/cua-hang\/?$/, shop],
  [/^\/hoa\/([\w-]+)\/?$/, product],
  [/^\/dat-hang\/?$/, checkout],
  [/^\/dat-hang\/xong\/([\w-]+)\/?$/, checkout, 'done'],
];

let cleanup = null;
function route() {
  const path = location.pathname, query = new URLSearchParams(location.search);
  cleanup?.(); cleanup = null;
  const main = $('#main');
  let hit = null;
  for (const [re, mod, variant] of ROUTES) { const m = path.match(re); if (m) { hit = {mod, params: m.slice(1), variant}; break; } }
  const view = hit ? hit.mod.render({params: hit.params, query, variant: hit.variant}) : notFound();
  document.title = view.title ? `${view.title} · Mộc Hồng` : 'Mộc Hồng · Tiệm hoa hồng';
  main.innerHTML = view.html;
  header(view.over);
  cleanup = view.mount?.(main) || null;
  if (!location.hash) scrollTo({top: 0, behavior: 'instant'});
  if (view.focus !== false && document.activeElement !== document.body) main.focus({preventScroll: true});
}
function notFound() {
  return {title: 'Không tìm thấy', html: `<section class="page wrap"><div class="done"><h1>Không thấy trang này</h1><p>Có thể đường dẫn đã cũ. Mời bạn xem các bó hoa đang có.</p><p style="margin-top:28px"><a class="btn" href="/cua-hang">Vào cửa hàng</a></p></div></section>`};
}
export function go(url, replace = false) {
  history[replace ? 'replaceState' : 'pushState']({}, '', url);
  route();
}
document.addEventListener('click', e => {
  const a = e.target.closest('a[href]');
  if (!a || a.target || e.metaKey || e.ctrlKey || e.shiftKey || e.button) return;
  const url = new URL(a.href);
  if (url.origin !== location.origin || /\.\w+$/.test(url.pathname)) return;
  e.preventDefault();
  if (url.pathname === location.pathname && url.search === location.search && url.hash) { document.querySelector(url.hash)?.scrollIntoView({behavior: 'smooth'}); return; }
  closeDrawer();
  go(url.pathname + url.search + url.hash);
});
addEventListener('popstate', route);

/* ---- đầu trang ---- */
let overHero = false;
function header(over) {
  overHero = !!over;
  const p = location.pathname;
  $('#top').innerHTML = `<div class="wrap bar">
    <a class="logo" href="/" aria-label="Mộc Hồng, về trang chủ">${ROSE_SVG}Mộc Hồng</a>
    <nav class="nav" aria-label="Chính">
      <a href="/cua-hang" ${p.startsWith('/cua-hang') ? 'aria-current="page"' : ''}>Cửa hàng</a>
      <a class="hide-s" href="/cua-hang?kieu=hop">Hộp hoa</a>
      <a class="hide-s" href="/#theo-dip">Theo dịp</a>
      <button class="cartbtn" type="button" id="cartBtn" aria-haspopup="dialog">Giỏ <b id="cartCount">${cart.count()}</b></button>
    </nav></div>`;
  $('#cartBtn').onclick = openDrawer;
  onScroll();
}
function onScroll() {
  const t = $('#top');
  const over = overHero && scrollY < innerHeight * 1.6;
  t.classList.toggle('over', over);
  t.classList.toggle('solid', !over && (scrollY > 8 || !overHero));
}
addEventListener('scroll', onScroll, {passive: true});

/* ---- chân trang ---- */
$('#foot').innerHTML = `<div class="wrap">
  <div class="grid">
    <div><h3>Mộc Hồng</h3><p>Tiệm hoa hồng nhỏ: hoa cắt sáng sớm, bó tay theo từng đơn, giao kèm thiệp viết tay trong nội thành Cần Thơ.</p></div>
    <div><h4>Mua hoa</h4><ul><li><a href="/cua-hang?kieu=bo">Bó hoa</a></li><li><a href="/cua-hang?kieu=hop">Hộp hoa</a></li><li><a href="/cua-hang?kieu=le">Hoa lẻ</a></li></ul></div>
    <div><h4>Theo dịp</h4><ul><li><a href="/cua-hang?dip=tinh-yeu">Tình yêu</a></li><li><a href="/cua-hang?dip=sinh-nhat">Sinh nhật</a></li><li><a href="/cua-hang?dip=chuc-mung">Chúc mừng</a></li><li><a href="/cua-hang?dip=cam-on">Cảm ơn</a></li></ul></div>
  </div>
  <div class="demo"><span>Website mẫu trong portfolio của Phạm Viết Hải. Đơn đặt trên trang không được giao thật.</span><span>Hoa và ảnh sản phẩm dựng bằng Blender · cánh đồng 3D bằng Three.js</span></div>
</div>`;

/* ---- ngăn giỏ hàng ---- */
const drawer = $('#drawer');
let lastFocus = null;
export function linesHTML(editable = true) {
  if (!cart.items.length) return `<div class="empty"><h3>Giỏ còn trống</h3><p>Chọn một bó hoa bạn thích nhé.</p><p style="margin-top:20px"><a class="btn" href="/cua-hang">Xem hoa</a></p></div>`;
  return cart.items.map(it => {
    const p = byId(it.id), size = SIZES.find(s => s.id === it.size);
    return `<div class="line" data-key="${it.key}">
      <img src="${img(p, 400)}" alt="" width="76" height="95" loading="lazy">
      <div><b>${esc(p.name)}</b><small>${size.name}${it.size === 'lon' ? ' · thêm hoa' : ''}</small>${it.note ? `<small class="note">Thiệp: “${esc(it.note)}”</small>` : ''}
        ${editable ? `<button class="rm" type="button" data-rm>Bỏ khỏi giỏ</button>` : `<small>× ${it.qty}</small>`}</div>
      <div class="r"><span class="price">${vnd(cart.linePrice(it) * it.qty)}</span>
        ${editable ? `<div class="qty" role="group" aria-label="Số lượng ${esc(p.name)}"><button type="button" data-q="-1" aria-label="Bớt một">−</button><output>${it.qty}</output><button type="button" data-q="1" aria-label="Thêm một">+</button></div>` : ''}</div>
    </div>`;
  }).join('');
}
export function sumHTML() {
  const s = cart.subtotal(), ship = cart.ship();
  return `<div class="row"><span>Tạm tính</span><span>${vnd(s)}</span></div>
    <div class="row"><span>Phí giao</span><span>${ship ? vnd(ship) : 'Miễn phí'}</span></div>
    ${s && s < FREE_SHIP ? `<div class="hint">Thêm ${vnd(FREE_SHIP - s)} để được giao miễn phí</div>` : ''}
    <div class="row total"><span>Tổng</span><span>${vnd(cart.total())}</span></div>`;
}
export function bindLines(root) {
  root.addEventListener('click', e => {
    const line = e.target.closest('.line'); if (!line) return;
    const it = cart.items.find(x => x.key === line.dataset.key); if (!it) return;
    if (e.target.closest('[data-rm]')) cart.remove(it.key);
    const q = e.target.closest('[data-q]'); if (q) cart.setQty(it.key, it.qty + +q.dataset.q);
  });
}
function drawDrawer() {
  drawer.innerHTML = `<div class="scrim" data-close></div>
    <section class="panel" role="dialog" aria-modal="true" aria-labelledby="dwT">
      <header><h2 id="dwT">Giỏ hoa</h2><button class="x" type="button" data-close aria-label="Đóng giỏ">✕</button></header>
      <div class="lines" id="dwLines">${linesHTML()}</div>
      ${cart.items.length ? `<div class="sum">${sumHTML()}<a class="btn" href="/dat-hang" style="margin-top:8px">Đặt hàng</a></div>` : ''}
    </section>`;
  bindLines($('#dwLines', drawer));
}
export function openDrawer() {
  lastFocus = document.activeElement;
  drawDrawer(); drawer.hidden = false;
  requestAnimationFrame(() => { drawer.classList.add('open'); $('.x', drawer).focus(); });
}
export function closeDrawer() {
  if (drawer.hidden) return;
  drawer.classList.remove('open');
  setTimeout(() => { drawer.hidden = true; }, 380);
  lastFocus?.focus?.();
}
drawer.addEventListener('click', e => { if (e.target.closest('[data-close]')) closeDrawer(); });
addEventListener('keydown', e => {
  if (e.key === 'Escape' && !drawer.hidden) closeDrawer();
  if (e.key === 'Tab' && !drawer.hidden) { // giữ focus trong ngăn giỏ
    const f = [...drawer.querySelectorAll('button,a[href]')]; if (!f.length) return;
    if (e.shiftKey && document.activeElement === f[0]) { e.preventDefault(); f.at(-1).focus(); }
    else if (!e.shiftKey && document.activeElement === f.at(-1)) { e.preventDefault(); f[0].focus(); }
  }
});
cart.subscribe(() => {
  const c = $('#cartCount'); if (c) c.textContent = cart.count();
  if (!drawer.hidden) { const y = $('#dwLines', drawer)?.scrollTop; drawDrawer(); const l = $('#dwLines', drawer); if (l) l.scrollTop = y; }
});

let toastT = 0;
export function toast(msg) {
  const t = $('#toast'); t.textContent = msg; t.classList.add('show');
  clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('show'), 2400);
}
// thêm nhanh từ thẻ sản phẩm (nút +)
document.addEventListener('click', e => {
  const b = e.target.closest('[data-add]'); if (!b) return;
  e.preventDefault(); e.stopPropagation();
  const p = byId(b.dataset.add); cart.add(p.id); toast(`Đã thêm “${p.name}” vào giỏ`);
});

export function cardHTML(p, i = 0) {
  return `<a class="card" href="/hoa/${p.slug}">
    <div class="ph"><img src="${img(p, 400)}" srcset="${img(p, 400)} 400w, ${img(p)} 800w" sizes="(max-width:600px) 90vw, 300px" alt="${esc(p.name)}: ${esc(p.short)}" width="400" height="500" loading="${i < 4 ? 'eager' : 'lazy'}">
      ${p.best ? '<span class="tag">Bán chạy</span>' : ''}</div>
    <button class="add" type="button" data-add="${p.id}" aria-label="Thêm ${esc(p.name)} vào giỏ"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg></button>
    <h3>${esc(p.name)}</h3>
    <div class="meta"><span>${esc(p.short)}</span><b class="price">${vnd(p.price)}</b></div>
  </a>`;
}

route();
