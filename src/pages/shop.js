// Cửa hàng: lọc theo dịp, màu, kiểu, khoảng giá; tìm theo tên; sắp xếp. Bộ lọc ghi vào URL để chia sẻ được.
import {PRODUCTS, OCCASIONS, COLORS, TYPES} from '../data.js';
import {$, esc, cardHTML, go} from '../main.js';

const MAX = Math.max(...PRODUCTS.map(p => p.price));
const SORTS = [['noi-bat', 'Nổi bật'], ['gia-tang', 'Giá thấp → cao'], ['gia-giam', 'Giá cao → thấp'], ['ten', 'Tên A → Z']];

function filterList(q) {
  const dip = q.getAll('dip'), mau = q.getAll('mau'), kieu = q.getAll('kieu'), tim = (q.get('q') || '').trim().toLowerCase();
  const max = +q.get('gia') || MAX, sx = q.get('sx') || 'noi-bat';
  const norm = s => s.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd');
  let list = PRODUCTS.filter(p =>
    (!dip.length || p.occ.some(o => dip.includes(o))) &&
    (!mau.length || p.colors.some(c => mau.includes(c))) &&
    (!kieu.length || kieu.includes(p.type)) &&
    p.price <= max &&
    (!tim || norm((p.name + ' ' + p.short).toLowerCase()).includes(norm(tim))));
  if (sx === 'gia-tang') list.sort((a, b) => a.price - b.price);
  if (sx === 'gia-giam') list.sort((a, b) => b.price - a.price);
  if (sx === 'ten') list.sort((a, b) => a.name.localeCompare(b.name, 'vi'));
  if (sx === 'noi-bat') list.sort((a, b) => (b.best | 0) - (a.best | 0));
  return {list, dip, mau, kieu, tim, max, sx};
}

export function render({query}) {
  const f = filterList(query);
  const n = (key, val) => PRODUCTS.filter(p => key === 'dip' ? p.occ.includes(val) : key === 'mau' ? p.colors.includes(val) : p.type === val).length;
  const box = (key, items, sel, extra = () => '') => items.map(it => `<label class="chk"><input type="checkbox" name="${key}" value="${it.id}" ${sel.includes(it.id) ? 'checked' : ''}>${extra(it)}${it.name}<small>${n(key, it.id)}</small></label>`).join('');
  const title = f.kieu.length === 1 ? TYPES.find(t => t.id === f.kieu[0]).name : f.dip.length === 1 ? 'Hoa ' + OCCASIONS.find(o => o.id === f.dip[0]).name.toLowerCase() : 'Cửa hàng';
  return {
    title,
    html: `<section class="page wrap">
      <span class="eyebrow">${PRODUCTS.length} mẫu hoa hồng</span>
      <h1 class="page-title">${esc(title)}</h1>
      <div class="shop">
        <form class="filters" id="filters" aria-label="Bộ lọc">
          <fieldset><legend>Kiểu</legend>${box('kieu', TYPES, f.kieu)}</fieldset>
          <fieldset><legend>Dịp</legend>${box('dip', OCCASIONS, f.dip)}</fieldset>
          <fieldset><legend>Màu hoa</legend>${box('mau', COLORS, f.mau, c => `<i style="background:${c.hex}"></i>`)}</fieldset>
          <fieldset><legend>Giá tối đa</legend><div class="range"><input type="range" name="gia" min="100000" max="${MAX}" step="50000" value="${f.max}" aria-label="Giá tối đa"><output id="giaOut">${f.max.toLocaleString('vi-VN')} ₫</output></div></fieldset>
          <button class="btn ghost ftoggle" type="button" data-close-f>Xem ${f.list.length} mẫu</button>
          <a class="link" href="/cua-hang">Xoá bộ lọc</a>
        </form>
        <div>
          <div class="toolbar">
            <label class="search"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/></svg>
              <input type="search" id="q" placeholder="Tìm theo tên hoa" value="${esc(f.tim)}" aria-label="Tìm theo tên hoa"></label>
            <button class="btn ghost ftoggle" type="button" id="openF" style="min-height:46px">Bộ lọc</button>
            <span class="count" aria-live="polite">${f.list.length} mẫu</span>
            <select class="sel" id="sx" aria-label="Sắp xếp">${SORTS.map(([v, t]) => `<option value="${v}" ${v === f.sx ? 'selected' : ''}>${t}</option>`).join('')}</select>
          </div>
          ${f.list.length ? `<div class="grid-p">${f.list.map(cardHTML).join('')}</div>`
            : `<div class="empty"><h3>Chưa có mẫu phù hợp</h3><p>Thử bỏ bớt một vài bộ lọc.</p><p style="margin-top:20px"><a class="btn ghost" href="/cua-hang">Xem tất cả</a></p></div>`}
        </div>
      </div>
    </section>`,
    mount(root) {
      const form = $('#filters', root);
      const apply = () => {
        const q = new URLSearchParams();
        for (const el of form.querySelectorAll('input[type=checkbox]:checked')) q.append(el.name, el.value);
        const gia = +form.gia.value; if (gia < MAX) q.set('gia', gia);
        const tim = $('#q', root).value.trim(); if (tim) q.set('q', tim);
        const sx = $('#sx', root).value; if (sx !== 'noi-bat') q.set('sx', sx);
        const y = scrollY, active = document.activeElement?.id || document.activeElement?.name + ':' + document.activeElement?.value;
        const open = form.classList.contains('open');
        go('/cua-hang' + (q.toString() ? '?' + q : ''), true);
        scrollTo({top: y, behavior: 'instant'});
        const nf = $('#filters'); if (open) nf.classList.add('open');
        // giữ focus ở đúng ô vừa bấm sau khi vẽ lại
        const [nm, val] = active.split(':');
        (document.getElementById(active) || document.querySelector(`[name="${nm}"][value="${val}"]`) || document.querySelector(`[name="${nm}"]`))?.focus({preventScroll: true});
      };
      form.addEventListener('change', apply);
      form.gia.addEventListener('input', () => { $('#giaOut', root).textContent = (+form.gia.value).toLocaleString('vi-VN') + ' ₫'; });
      $('#sx', root).addEventListener('change', apply);
      let t = 0; $('#q', root).addEventListener('input', () => { clearTimeout(t); t = setTimeout(apply, 350); });
      $('#openF', root).onclick = () => { form.classList.add('open'); form.querySelector('input').focus(); };
      form.querySelector('[data-close-f]').onclick = () => form.classList.remove('open');
    },
    focus: false,
  };
}
