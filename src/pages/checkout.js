// Đặt hàng: người gửi, người nhận, ngày + khung giờ giao, thanh toán; kiểm tra từng ô; trang xác nhận.
import {DISTRICTS, SLOTS, vnd} from '../data.js';
import {$, esc, linesHTML, sumHTML, go, ROSE_SVG} from '../main.js';
import {cart, saveOrder, lastOrder} from '../cart.js';

const pad = n => String(n).padStart(2, '0');
const ymd = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; // ngày theo giờ máy, không dùng UTC
const PHONE = /^(0|\+84)(3|5|7|8|9)\d{8}$/;
const MAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function field(id, label, input, msg, hint = '') {
  return `<div class="field" id="f-${id}"><label for="${id}">${label}</label>${input}${hint ? `<small>${hint}</small>` : ''}<span class="msg" id="m-${id}">${msg}</span></div>`;
}
const inp = (id, type = 'text', attrs = '') => `<input class="input" id="${id}" name="${id}" type="${type}" ${attrs}>`;

export function render({params, variant}) {
  if (variant === 'done') return done(params[0]);
  if (!cart.items.length) return {title: 'Đặt hàng', html: `<section class="page wrap"><div class="done">${ROSE_SVG}<h1>Giỏ đang trống</h1><p>Chọn hoa trước rồi quay lại đặt hàng nhé.</p><p style="margin-top:28px"><a class="btn" href="/cua-hang">Vào cửa hàng</a></p></div></section>`};
  const now = new Date(), late = now.getHours() >= 16;
  const first = new Date(now); if (late) first.setDate(first.getDate() + 1);
  const last = new Date(now); last.setDate(last.getDate() + 30);
  return {
    title: 'Đặt hàng',
    html: `<section class="page wrap">
      <span class="eyebrow">Bước cuối</span>
      <h1 class="page-title">Đặt hàng</h1>
      <div class="checkout">
        <form id="co" novalidate>
          <fieldset><legend>Người nhận hoa</legend>
            <div class="two">${field('rName', 'Họ tên người nhận', inp('rName', 'text', 'autocomplete="off" required'), 'Cho shop biết tên người nhận')}
              ${field('rPhone', 'Điện thoại người nhận', inp('rPhone', 'tel', 'inputmode="tel" required'), 'Số điện thoại chưa đúng (10 số, bắt đầu bằng 0)')}</div>
            <div class="two">${field('district', 'Quận / huyện', `<select id="district" name="district" required><option value="">Chọn quận / huyện</option>${DISTRICTS.map(d => `<option>${d}</option>`).join('')}</select>`, 'Chọn nơi giao', 'Hiện giao trong TP. Cần Thơ')}
              ${field('addr', 'Địa chỉ', inp('addr', 'text', 'autocomplete="street-address" required'), 'Nhập số nhà, tên đường')}</div>
            <label class="chk"><input type="checkbox" id="anon"> Giấu tên người gửi trên thiệp</label>
          </fieldset>
          <fieldset><legend>Ngày giờ giao</legend>
            ${field('date', 'Ngày giao', inp('date', 'date', `min="${ymd(first)}" max="${ymd(last)}" value="${ymd(first)}" required`), 'Chọn ngày giao trong 30 ngày tới', late ? 'Sau 16:00 shop nhận đơn cho ngày mai trở đi' : '')}
            <div class="field" id="f-slot"><span style="font-weight:500;font-size:15px" id="slotL">Khung giờ</span>
              <div class="slots" role="radiogroup" aria-labelledby="slotL" id="slots"></div><span class="msg" id="m-slot">Chọn một khung giờ còn trống</span></div>
          </fieldset>
          <fieldset><legend>Người gửi</legend>
            <div class="two">${field('sName', 'Họ tên của bạn', inp('sName', 'text', 'autocomplete="name" required'), 'Nhập tên của bạn')}
              ${field('sPhone', 'Điện thoại của bạn', inp('sPhone', 'tel', 'autocomplete="tel" inputmode="tel" required'), 'Số điện thoại chưa đúng (10 số, bắt đầu bằng 0)')}</div>
            ${field('email', 'Email <small>(không bắt buộc, để nhận ảnh hoa trước khi giao)</small>', inp('email', 'email', 'autocomplete="email"'), 'Email chưa đúng')}
          </fieldset>
          <fieldset><legend>Thanh toán</legend>
            <label class="radio"><input type="radio" name="pay" value="cod" checked><span><b>Trả tiền khi nhận hoa</b><small>Người nhận hoặc bạn thanh toán cho shipper.</small></span></label>
            <label class="radio"><input type="radio" name="pay" value="bank"><span><b>Chuyển khoản</b><small>Shop gửi thông tin chuyển khoản qua tin nhắn sau khi xác nhận đơn.</small></span></label>
            ${field('memo', 'Ghi chú cho shop <small>(không bắt buộc)</small>', '<textarea id="memo" maxlength="300" placeholder="Ví dụ: gọi trước khi giao 15 phút"></textarea>', '')}
          </fieldset>
          <button class="btn" type="submit" style="min-height:58px;font-size:17px">Đặt hàng · <span id="payTotal">${vnd(cart.total())}</span></button>
        </form>
        <aside class="aside" aria-label="Đơn hàng"><h2>Đơn của bạn</h2><div class="lines" id="coLines">${linesHTML(false)}</div><div class="sum" id="coSum">${sumHTML()}</div>
          <p style="font-size:14px;color:var(--mute);margin-top:12px"><a class="link" href="#" id="editCart">Sửa giỏ hàng</a></p></aside>
      </div>
    </section>`,
    mount(root) {
      const form = $('#co', root), dateI = $('#date', root);
      const drawSlots = () => {
        const today = dateI.value === ymd(new Date()), h = new Date().getHours();
        const prev = form.querySelector('input[name=slot]:checked')?.value;
        $('#slots', root).innerHTML = SLOTS.map((s, i) => {
          const off = today && +s.split(':')[0] < h + 2; // cần ít nhất 2 giờ để bó và giao
          return `<label><input type="radio" name="slot" value="${s}" ${off ? 'disabled' : ''} ${prev === s && !off ? 'checked' : ''}><span>${s}</span></label>`;
        }).join('');
      };
      drawSlots();
      dateI.addEventListener('change', drawSlots);
      $('#editCart', root).onclick = e => { e.preventDefault(); import('../main.js').then(m => m.openDrawer()); };
      const unsub = cart.subscribe(() => {
        if (!cart.items.length) return go('/dat-hang', true);
        $('#coLines', root).innerHTML = linesHTML(false); $('#coSum', root).innerHTML = sumHTML(); $('#payTotal', root).textContent = vnd(cart.total());
      });
      const rules = {
        rName: v => v.trim().length >= 2, rPhone: v => PHONE.test(v.replace(/[\s.-]/g, '')), district: v => !!v, addr: v => v.trim().length >= 5,
        date: v => !!v && v >= dateI.min && v <= dateI.max, sName: v => v.trim().length >= 2, sPhone: v => PHONE.test(v.replace(/[\s.-]/g, '')),
        email: v => !v || MAIL.test(v.trim()),
      };
      const check = id => { const ok = rules[id](form[id].value); $('#f-' + id, root).classList.toggle('err', !ok); form[id].setAttribute('aria-invalid', !ok); if (!ok) form[id].setAttribute('aria-describedby', 'm-' + id); return ok; };
      Object.keys(rules).forEach(id => form[id].addEventListener('blur', () => { if (form[id].value) check(id); }));
      form.addEventListener('submit', e => {
        e.preventDefault();
        const bad = Object.keys(rules).filter(id => !check(id));
        const slot = form.querySelector('input[name=slot]:checked')?.value;
        $('#f-slot', root).classList.toggle('err', !slot);
        if (bad.length || !slot) { (bad.length ? form[bad[0]] : form.querySelector('input[name=slot]:not(:disabled)'))?.focus(); return; }
        const code = 'MH' + Date.now().toString(36).toUpperCase().slice(-6);
        saveOrder({code, at: new Date().toISOString(), items: cart.items.map(x => ({...x, price: cart.linePrice(x)})), subtotal: cart.subtotal(), ship: cart.ship(), total: cart.total(),
          to: {name: form.rName.value.trim(), phone: form.rPhone.value.trim(), district: form.district.value, addr: form.addr.value.trim(), anon: $('#anon', root).checked},
          date: dateI.value, slot, from: {name: form.sName.value.trim(), phone: form.sPhone.value.trim(), email: form.email.value.trim()},
          pay: form.pay.value, memo: $('#memo', root).value.trim()});
        cart.clear();
        go('/dat-hang/xong/' + code);
      });
      return unsub;
    },
  };
}

function done(code) {
  const o = lastOrder(code);
  if (!o) return {title: 'Đơn hàng', html: `<section class="page wrap"><div class="done"><h1>Không thấy đơn ${esc(code)}</h1><p>Đơn chỉ được lưu trên trình duyệt đã đặt.</p></div></section>`};
  const [y, m, d] = o.date.split('-');
  return {
    title: 'Đặt hàng thành công',
    html: `<section class="page wrap"><div class="done">${ROSE_SVG}
      <h1>Cảm ơn ${esc(o.from.name.split(' ').at(-1))}!</h1>
      <p>Mộc Hồng đã nhận đơn <b>${esc(o.code)}</b>. Hoa sẽ tới tay ${esc(o.to.name)} ngày ${d}/${m}/${y}, khoảng ${esc(o.slot)}.</p>
      <div class="box">
        <div><span>Giao tới</span><b>${esc(o.to.addr)}, ${esc(o.to.district)}</b></div>
        <div><span>Người nhận</span><b>${esc(o.to.name)} · ${esc(o.to.phone)}</b></div>
        <div><span>Thanh toán</span><b>${o.pay === 'cod' ? 'Trả khi nhận hoa' : 'Chuyển khoản'}</b></div>
        <div><span>Số món</span><b>${o.items.reduce((s, x) => s + x.qty, 0)}</b></div>
        <div><span>Tổng</span><b>${vnd(o.total)}</b></div>
      </div>
      <p style="font-size:14px">Đây là cửa hàng mẫu: đơn chỉ lưu trên trình duyệt này và không được giao thật.</p>
      <p style="margin-top:26px"><a class="btn" href="/cua-hang">Tiếp tục xem hoa</a></p>
    </div></section>`,
  };
}
