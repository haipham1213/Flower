// Chi tiết sản phẩm: ảnh lớn, cỡ bó, số lượng, lời nhắn trên thiệp, thêm vào giỏ / mua ngay, gợi ý cùng dịp.
import {bySlug, PRODUCTS, SIZES, OCCASIONS, TYPES, vnd, img, FREE_SHIP} from '../data.js';
import {$, esc, cardHTML, go, openDrawer} from '../main.js';
import {cart} from '../cart.js';

const ICON = {
  truck: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 6h11v9H3zM14 9h4l3 3v3h-7"/><circle cx="7" cy="17" r="2"/><circle cx="17" cy="17" r="2"/></svg>',
  card: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="M7 10h10M7 14h6"/></svg>',
  drop: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3s6 6.5 6 11a6 6 0 0 1-12 0c0-4.5 6-11 6-11z"/></svg>',
};

export function render({params}) {
  const p = bySlug(params[0]);
  if (!p) return {title: 'Không tìm thấy', html: `<section class="page wrap"><div class="done"><h1>Không thấy mẫu hoa này</h1><p style="margin-top:28px"><a class="btn" href="/cua-hang">Về cửa hàng</a></p></div></section>`};
  const related = PRODUCTS.filter(x => x.id !== p.id && x.occ.some(o => p.occ.includes(o))).slice(0, 4);
  const price = k => Math.round(p.price * k / 1000) * 1000;
  return {
    title: p.name,
    html: `<section class="page wrap">
      <div class="pd">
        <div class="ph"><img src="${img(p)}" alt="${esc(p.name)}: ${esc(p.short)}" width="800" height="1000"></div>
        <div>
          <nav class="crumbs" aria-label="Đường dẫn"><a href="/cua-hang">Cửa hàng</a> / <a href="/cua-hang?kieu=${p.type}">${TYPES.find(t => t.id === p.type).name}</a> / ${esc(p.name)}</nav>
          <h1>${esc(p.name)}</h1>
          <div class="price" id="price">${vnd(p.price)}</div>
          <p class="lead">${esc(p.short)}</p>
          <p class="desc">${esc(p.desc)}</p>
          <p class="desc">Hợp cho: ${p.occ.map(o => `<a class="link" href="/cua-hang?dip=${o}">${OCCASIONS.find(x => x.id === o).name.toLowerCase()}</a>`).join(', ')}.</p>
          ${p.type === 'le' ? '' : `<div class="opt"><span>Cỡ</span><div class="pills" role="group" aria-label="Chọn cỡ">${SIZES.map((s, i) => `<button type="button" class="pill" data-size="${s.id}" aria-pressed="${i === 0}"><b>${s.name} · ${vnd(price(s.k))}</b><small>${s.note}</small></button>`).join('')}</div></div>`}
          <div class="opt field"><label for="note">Lời nhắn trên thiệp <small>(không bắt buộc)</small></label>
            <textarea id="note" maxlength="160" placeholder="Ví dụ: Chúc mừng sinh nhật em. Mãi vui nhé!"></textarea><small id="noteC">0 / 160 ký tự · viết tay trên thiệp kraft</small></div>
          <div class="buy">
            <div class="qty" role="group" aria-label="Số lượng"><button type="button" data-q="-1" aria-label="Bớt một">−</button><output id="qty">1</output><button type="button" data-q="1" aria-label="Thêm một">+</button></div>
            <button class="btn" type="button" id="add">Thêm vào giỏ</button>
            <button class="btn ghost" type="button" id="now">Mua ngay</button>
          </div>
          <ul class="perks">
            <li>${ICON.truck}<span>Giao trong ngày ở nội thành Cần Thơ khi đặt trước 16:00. Miễn phí giao cho đơn từ ${vnd(FREE_SHIP)}.</span></li>
            <li>${ICON.card}<span>Thiệp kraft viết tay theo lời nhắn của bạn, không in tên người gửi nếu bạn muốn giấu.</span></li>
            <li>${ICON.drop}<span>Cắt chéo gốc và thay nước mỗi ngày, hoa giữ tươi khoảng 5–7 ngày.</span></li>
          </ul>
        </div>
      </div>
      ${related.length ? `<section class="sec"><div class="sec-head"><h2>Có thể bạn cũng thích</h2></div><div class="grid-p">${related.map(cardHTML).join('')}</div></section>` : ''}
    </section>`,
    mount(root) {
      let size = 'chuan', qty = 1;
      const note = $('#note', root);
      root.querySelectorAll('[data-size]').forEach(b => b.onclick = () => {
        size = b.dataset.size;
        root.querySelectorAll('[data-size]').forEach(x => x.setAttribute('aria-pressed', x === b));
        $('#price', root).textContent = vnd(price(SIZES.find(s => s.id === size).k));
      });
      root.querySelectorAll('.buy [data-q]').forEach(b => b.onclick = () => { qty = Math.max(1, Math.min(99, qty + +b.dataset.q)); $('#qty', root).textContent = qty; });
      note.oninput = () => { $('#noteC', root).textContent = `${note.value.length} / 160 ký tự · viết tay trên thiệp kraft`; };
      const add = () => cart.add(p.id, size, qty, note.value.trim());
      $('#add', root).onclick = () => { add(); openDrawer(); }; // ngăn giỏ mở ra là đủ báo đã thêm
      $('#now', root).onclick = () => { add(); go('/dat-hang'); };
    },
  };
}
