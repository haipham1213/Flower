import {defineConfig} from 'vite';
// field.js (Three.js + bộ giải nén meshopt) chỉ tải ở trang chủ, sau khi trang đã hiện chữ: cho phép chunk lớn
export default defineConfig({build: {chunkSizeWarningLimit: 900}});
