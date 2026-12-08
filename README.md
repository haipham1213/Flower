# Mộc Hồng — tiệm hoa hồng

Website mẫu của một tiệm hoa hồng, làm cho portfolio của Phạm Viết Hải. Trang chủ là cánh đồng hoa hồng 3D lúc hoàng hôn; phần còn lại là một cửa hàng frontend hoàn chỉnh: danh mục có bộ lọc, chi tiết sản phẩm, giỏ hàng, đặt hàng và trang xác nhận.

> Cửa hàng mẫu: không có máy chủ, giỏ hàng và đơn đặt lưu trong `localStorage` của trình duyệt, đơn không được giao thật.

## Điểm đáng xem

- **Cánh đồng 3D** (`src/three/field.js`, Three.js): khoảng 2.200 bông hồng 3D gần camera (InstancedMesh) và 12.000 bông vẽ bằng điểm ở xa; cỏ, thân, đầu hoa và hoa xa lay theo **cùng một hàm gió** trong vertex shader; cánh hoa bay; bầu trời hoàng hôn bằng shader; lối mòn để camera đi giữa cánh đồng khi cuộn trang.
- **Hậu kỳ** một pass: lấy nét theo độ sâu (bông chính lúc đầu, giữa cánh đồng khi đi sâu vào), tối viền, hạt phim. **Tự hạ chất lượng từng bậc** khi máy chậm (bỏ hậu kỳ → giảm hoa và độ phân giải → nền tĩnh).
- **Hoa hồng dựng bằng toán** trong Blender (`3d/rose_lib.py`): cánh xếp theo góc vàng 137,5°, mỗi cánh lệch dáng (dài, rộng, xoắn, gợn mép khác nhau), tâm có cánh nhỏ cuộn chặt thành nụ xoắn, cánh khum như lòng chén và cuộn mép. Cánh đồng trộn **4 dáng hoa** (nụ, hé, nở, nở bung) kèm đài và **lá kép răng cưa**; shader cánh làm gốc đậm, mép sáng, gân mảnh và **xuyên sáng** khi ngược nắng. `3d/preview_field_rose.py` render ảnh xem trước 4 dáng.
- **12 ảnh sản phẩm render bằng Cycles** (`3d/bouquets.py`: bó giấy xếp nếp, hộp tròn, đoá lẻ).
- **Cửa hàng**: bộ lọc theo kiểu / dịp / màu / giá + tìm kiếm không dấu, ghi vào URL để chia sẻ được; cỡ bó, lời nhắn trên thiệp; ngăn giỏ có giữ focus; form đặt hàng kiểm tra từng ô, khung giờ tự khoá khi đã quá gần giờ giao.

## Chạy

```bash
npm install
npm run dev        # http://localhost:5173  (thêm ?debug3d để tắt tự hạ chất lượng)
npm run build      # ra dist/, deploy Vercel (vercel.json chuyển mọi đường dẫn về index.html)
```

Dựng lại mô hình và ảnh (cần Blender 4.2+ trên PATH):

```bash
npm run models     # 3d/build_rose.py → public/models/*.glb (nén meshopt bằng gltfpack)
npm run products   # 3d/bouquets.py → ảnh PNG → public/products/*.webp
```

## Cấu trúc

```
index.html            khung trang
src/main.js           định tuyến History API, đầu/chân trang, ngăn giỏ, thẻ sản phẩm
src/data.js           12 sản phẩm, dịp, màu, quận giao, khung giờ
src/cart.js           giỏ hàng + lưu đơn (localStorage)
src/pages/            home · shop · product · checkout
src/three/field.js    cánh đồng hoa hồng 3D + hậu kỳ
3d/                   script Blender: hoa hồng, bó hoa, chuyển ảnh webp
public/models         rose_hero.glb, rose_field.glb
public/products       ảnh sản phẩm 800 px và 400 px
```

Công nghệ: Vite, Three.js, JavaScript thuần (không framework), Blender (bpy) + Cycles, gltfpack, sharp.
