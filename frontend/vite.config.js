import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Cổng 5173 khác cổng 5500 của bản cũ, nên hai bản không dùng chung dữ liệu trong trình duyệt.
export default defineConfig({
  plugins: [react()],
  server: { port: 5173, strictPort: true },
});
