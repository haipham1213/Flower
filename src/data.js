// Dữ liệu mẫu của Mộc Hồng. Ảnh sản phẩm render bằng Blender (3d/bouquets.py), cùng mã id.
export const OCCASIONS = [
  {id: 'tinh-yeu', name: 'Tình yêu', note: 'Kỷ niệm, tỏ tình, ngày đôi lứa'},
  {id: 'sinh-nhat', name: 'Sinh nhật', note: 'Rực rỡ, vui tươi'},
  {id: 'chuc-mung', name: 'Chúc mừng', note: 'Tốt nghiệp, thăng chức, khai trương'},
  {id: 'cam-on', name: 'Cảm ơn', note: 'Nhẹ nhàng, tinh tế'},
];
export const COLORS = [
  {id: 'do', name: 'Đỏ', hex: '#a80f27'},
  {id: 'hong', name: 'Hồng', hex: '#e57f9c'},
  {id: 'trang', name: 'Trắng', hex: '#f1ebe2'},
  {id: 'dao', name: 'Cam đào', hex: '#f2996e'},
  {id: 'tim', name: 'Tím', hex: '#b496d2'},
  {id: 'vang', name: 'Vàng', hex: '#f2c230'},
];
export const TYPES = [
  {id: 'bo', name: 'Bó hoa'},
  {id: 'hop', name: 'Hộp hoa'},
  {id: 'le', name: 'Hoa lẻ'},
];

export const PRODUCTS = [
  {id: 'p01', slug: 'dem-do', name: 'Đêm Đỏ', type: 'bo', stems: 24, colors: ['do'], occ: ['tinh-yeu'], price: 1250000, best: true,
   short: '24 hồng đỏ Đà Lạt, giấy đen, nơ vàng đồng.',
   desc: 'Bó hồng đỏ cổ điển cho những dịp cần nói điều quan trọng. Hai mươi bốn bông hồng đỏ thẫm, cành dài, gói trong giấy đen mờ và buộc nơ lụa vàng đồng.'},
  {id: 'p02', slug: 'ma-hong', name: 'Má Hồng', type: 'bo', stems: 15, colors: ['hong'], occ: ['sinh-nhat', 'tinh-yeu'], price: 690000, best: true,
   short: '15 hồng phấn, giấy hồng nhạt, điểm hoa baby.',
   desc: 'Mười lăm bông hồng phấn xen hoa baby trắng, gói giấy hồng nhạt hai lớp. Tươi tắn mà không phô trương, hợp cho sinh nhật hay một lời cảm ơn ngọt ngào.'},
  {id: 'p03', slug: 'suong-mai', name: 'Sương Mai', type: 'bo', stems: 12, colors: ['trang'], occ: ['cam-on', 'chuc-mung'], price: 590000,
   short: '12 hồng trắng kem, hoa baby, giấy kem.',
   desc: 'Hồng trắng kem và hoa baby, gói giấy màu kem buộc nơ nâu nhạt. Một bó hoa yên tĩnh để cảm ơn, chúc mừng hay đơn giản là làm sáng một góc bàn.'},
  {id: 'p04', slug: 'hoang-hon', name: 'Hoàng Hôn', type: 'bo', stems: 18, colors: ['dao'], occ: ['sinh-nhat', 'chuc-mung'], price: 790000, best: true,
   short: '18 hồng cam đào, giấy kraft, nơ kem.',
   desc: 'Mười tám bông hồng cam đào màu nắng chiều, gói giấy kraft nâu và nơ kem. Ấm áp, trẻ trung, hợp cho sinh nhật bạn bè và đồng nghiệp.'},
  {id: 'p05', slug: 'mong-tim', name: 'Mộng Tím', type: 'bo', stems: 15, colors: ['tim'], occ: ['tinh-yeu', 'cam-on'], price: 750000,
   short: '15 hồng tím lavender, giấy tím nhạt.',
   desc: 'Hồng tím lavender hiếm và dịu, gói giấy tím nhạt và nơ tím than. Dành cho người thích một màu khác đi một chút.'},
  {id: 'p06', slug: 'nang-vang', name: 'Nắng Vàng', type: 'bo', stems: 12, colors: ['vang'], occ: ['chuc-mung'], price: 560000,
   short: '12 hồng vàng, giấy trắng, nơ vàng.',
   desc: 'Mười hai bông hồng vàng rực trong giấy trắng, buộc nơ vàng. Món quà rạng rỡ cho lễ tốt nghiệp, thăng chức hay ngày khai trương.'},
  {id: 'p07', slug: 'hop-tinh-thu', name: 'Hộp Tình Thư', type: 'hop', stems: 20, colors: ['do'], occ: ['tinh-yeu'], price: 980000, best: true,
   short: '20 hồng đỏ cắm xốp trong hộp tròn đen viền vàng.',
   desc: 'Hai mươi bông hồng đỏ cắm sát nhau thành vòm tròn trong hộp mũ màu đen viền vàng. Hộp có xốp giữ nước, hoa tươi lâu mà không cần bình.'},
  {id: 'p08', slug: 'hop-keo-ngot', name: 'Hộp Kẹo Ngọt', type: 'hop', stems: 19, colors: ['hong', 'trang'], occ: ['sinh-nhat', 'cam-on'], price: 890000,
   short: 'Hồng phấn, hồng kem và trắng trong hộp tròn hồng.',
   desc: 'Ba sắc hồng phấn, hồng kem và trắng xen kẽ trong hộp tròn màu hồng. Ngọt ngào như một hộp kẹo, cầm theo dễ, đặt bàn đẹp.'},
  {id: 'p09', slug: 'pastel', name: 'Pastel', type: 'bo', stems: 21, colors: ['hong', 'trang', 'dao'], occ: ['sinh-nhat', 'cam-on'], price: 850000,
   short: 'Hồng kem, trắng và đào, giấy kem, nơ hồng đất.',
   desc: 'Phối ba màu pastel: hồng kem, trắng và cam đào, điểm hoa baby, gói giấy kem và nơ hồng đất. Mềm mại, hợp mọi lứa tuổi.'},
  {id: 'p10', slug: 'mot-doa', name: 'Một Đoá', type: 'le', stems: 1, colors: ['do'], occ: ['tinh-yeu', 'cam-on'], price: 120000,
   short: 'Một bông hồng đỏ cành dài, gói kraft.',
   desc: 'Đôi khi một bông là đủ. Một bông hồng đỏ cành dài, gói giấy kraft hình nón và buộc nơ đỏ.'},
  {id: 'p11', slug: 'ruc-ro', name: 'Rực Rỡ', type: 'bo', stems: 41, colors: ['do', 'hong'], occ: ['tinh-yeu', 'chuc-mung'], price: 2200000,
   short: '41 hồng đỏ và hồng phấn, bó lớn.',
   desc: 'Bó lớn bốn mươi mốt bông hồng đỏ và hồng phấn xen nhau, gói giấy hồng và nơ hồng sẫm. Cho những dịp cần thật nổi bật.'},
  {id: 'p12', slug: 'hop-binh-minh', name: 'Hộp Bình Minh', type: 'hop', stems: 19, colors: ['vang', 'dao'], occ: ['chuc-mung', 'sinh-nhat'], price: 920000,
   short: 'Hồng vàng, cam và đào trong hộp tròn vàng.',
   desc: 'Sắc vàng, cam và đào như nắng sớm, cắm vòm trong hộp tròn màu vàng nhạt viền cam đất. Quà chúc mừng tươi sáng.'},
];

export const SIZES = [
  {id: 'chuan', name: 'Tiêu chuẩn', k: 1, note: 'Như ảnh'},
  {id: 'lon', name: 'Lớn', k: 1.35, note: 'Thêm khoảng 1/3 số hoa'},
];
export const DISTRICTS = ['Ninh Kiều', 'Cái Răng', 'Bình Thủy', 'Ô Môn', 'Thốt Nốt', 'Phong Điền'];
export const SLOTS = ['8:00 – 10:00', '10:00 – 12:00', '14:00 – 16:00', '16:00 – 18:00', '18:00 – 20:00'];
export const SHIP_FEE = 30000, FREE_SHIP = 1000000;

export const bySlug = s => PRODUCTS.find(p => p.slug === s);
export const byId = id => PRODUCTS.find(p => p.id === id);
export const vnd = n => n.toLocaleString('vi-VN') + ' ₫';
export const img = (p, w = 800) => `/products/${p.id}${w === 800 ? '' : '-' + w}.webp`;
