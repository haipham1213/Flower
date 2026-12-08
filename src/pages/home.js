// Trang chủ: cánh đồng hoa hồng 3D (khung dính, cuộn = đi sâu vào cánh đồng), rồi bán chạy, theo dịp, cách làm hoa.
import {PRODUCTS, OCCASIONS, img} from '../data.js';
import {$, cardHTML} from '../main.js';

const OCC_IMG = {'tinh-yeu': 'p07', 'sinh-nhat': 'p02', 'chuc-mung': 'p06', 'cam-on': 'p03'};
let field = null; // giữ cảnh 3D khi rời trang chủ rồi quay lại (không tải lại mô hình)

export function render() {
  const best = PRODUCTS.filter(p => p.best).slice(0, 4);
  return {
    over: true,
    html: `<section class="hero" id="hero" aria-label="Cánh đồng hoa hồng">
      <div class="hero-pin">
        <div class="hero-fallback" aria-hidden="true"></div>
        <div id="heroSlot"></div>
        <div class="hero-copy" id="heroCopy">
          <span class="eyebrow" style="color:#fff3ef;text-shadow:0 1px 14px rgba(60,10,20,.6)">Tiệm hoa hồng · Cần Thơ</span>
          <h1>Cả một cánh đồng <em>hồng</em><br>cho người bạn thương</h1>
          <p>Hoa cắt lúc sáng sớm, bó tay theo từng đơn và giao trong ngày ở nội thành.</p>
          <div class="row"><a class="btn" href="/cua-hang">Chọn bó hoa</a><a class="btn ghost" href="/cua-hang?kieu=hop">Xem hộp hoa</a></div>
        </div>
        <p class="hero-line" id="heroLine" aria-hidden="true">Mỗi bông được chọn khi sương còn trên cánh.</p>
        <span class="hero-scroll" aria-hidden="true">Cuộn xuống</span>
      </div>
    </section>

    <section class="sec wrap">
      <div class="sec-head"><div><span class="eyebrow">Được chọn nhiều nhất</span><h2>Bó hoa bán chạy</h2></div><a class="link" href="/cua-hang">Xem tất cả ${PRODUCTS.length} mẫu →</a></div>
      <div class="grid-p">${best.map(cardHTML).join('')}</div>
    </section>

    <section class="sec wrap" id="theo-dip">
      <div class="sec-head"><div><span class="eyebrow">Theo dịp</span><h2>Tặng hoa cho dịp nào?</h2></div></div>
      <div class="occ">${OCCASIONS.map(o => { const p = PRODUCTS.find(x => x.id === OCC_IMG[o.id]);
        return `<a href="/cua-hang?dip=${o.id}"><img src="${img(p, 400)}" alt="" loading="lazy" width="400" height="500"><b>${o.name}</b><span>${o.note}</span></a>`; }).join('')}</div>
    </section>

    <section class="sec wrap">
      <div class="sec-head"><div><span class="eyebrow">Cách Mộc Hồng làm hoa</span><h2>Từ vườn tới tay người nhận</h2></div></div>
      <ol class="steps">
        <li><b>01</b><h3>Cắt hoa sáng sớm</h3><p>Hồng được cắt khi trời còn mát, ngâm nước ngay để cánh căng và giữ tươi lâu.</p></li>
        <li><b>02</b><h3>Bó tay theo đơn</h3><p>Mỗi bó chỉ được bó khi có đơn, nên hoa bạn nhận là hoa vừa mới bó.</p></li>
        <li><b>03</b><h3>Giao kèm thiệp viết tay</h3><p>Lời nhắn của bạn được viết tay trên thiệp kraft, chụp ảnh gửi bạn trước khi giao.</p></li>
      </ol>
    </section>

    <section class="sec wrap">
      <div class="quote">
        <img src="${img(PRODUCTS.find(p => p.id === 'p11'))}" alt="Bó hoa Rực Rỡ: 41 hồng đỏ và hồng phấn" loading="lazy" width="800" height="1000">
        <div><span class="eyebrow">Bó lớn</span><h2>Có những điều chỉ nói được bằng bốn mươi mốt bông hồng.</h2>
          <p>Bó Rực Rỡ xen hồng đỏ và hồng phấn, gói giấy hồng và nơ hồng sẫm. Đặt trước một ngày để shop chọn đủ hoa đẹp nhất.</p>
          <p style="margin-top:28px"><a class="btn" href="/hoa/ruc-ro">Xem bó Rực Rỡ</a></p></div>
      </div>
    </section>`,
    mount(root) {
      const hero = $('#hero', root), copy = $('#heroCopy', root), line = $('#heroLine', root);
      const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
      let alive = true, vis = true;
      const prog = () => { const r = hero.getBoundingClientRect(); return Math.min(1, Math.max(0, -r.top / (r.height - innerHeight))); };
      const onScroll = () => {
        const p = prog();
        copy.style.opacity = Math.max(0, 1 - p * 2.6);
        line.style.opacity = Math.max(0, 1 - Math.abs(p - 0.55) * 4.5);
        field?.api.setProgress(p);
      };
      addEventListener('scroll', onScroll, {passive: true}); onScroll();
      // chỉ vẽ khi khung 3D còn trên màn hình
      const io = new IntersectionObserver(([en]) => { vis = en.isIntersecting; if (field && alive) vis ? field.api.start() : field.api.stop(); });
      io.observe(hero);
      const gl = !reduce && (() => { try { return !!document.createElement('canvas').getContext('webgl2'); } catch { return false; } })();
      if (gl) {
        const slot = $('#heroSlot', root);
        const show = () => {
          field.canvas.style.opacity = 0; field.canvas.style.transition = 'opacity 1.2s';
          requestAnimationFrame(() => { field.canvas.style.opacity = 1; });
          field.api.setProgress(prog()); if (vis) field.api.start();
        };
        if (field) { slot.replaceWith(field.canvas); show(); }
        else {
          const canvas = document.createElement('canvas'); canvas.setAttribute('aria-hidden', 'true');
          canvas.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;opacity:0';
          slot.replaceWith(canvas); // có kích thước thật trước khi dựng cảnh
          import('../three/field.js').then(m => m.createField(canvas, {lowEnd: (navigator.hardwareConcurrency || 8) <= 4 || innerWidth < 700}))
            .then(api => {
              field = {canvas, api};
              api.onStatic(() => { canvas.style.opacity = 0; }); // máy quá chậm: về nền gradient tĩnh
              if (alive) show();
            })
            .catch(err => { console.warn('[cánh đồng] không dựng được cảnh 3D', err); canvas.remove(); });
        }
      }
      return () => { alive = false; removeEventListener('scroll', onScroll); io.disconnect(); field?.api.stop(); };
    },
  };
}
