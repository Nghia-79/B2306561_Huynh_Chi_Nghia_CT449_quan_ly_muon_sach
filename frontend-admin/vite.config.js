// file cấu hình vite cho cổng thủ thư và quản trị viên (chạy cố định ở cổng 3002)
// chuyển tiếp các yêu cầu /api và /uploads sang server backend ở cổng 3000

import { fileURLToPath, URL } from "node:url";
import { defineConfig } from "vite";
import vue from "@vitejs/plugin-vue";

export default defineConfig({
  plugins: [vue()],

  // định nghĩa bí danh @ trỏ vào thư mục src
  resolve: {
    alias: {
      "@": fileURLToPath(new URL("./src", import.meta.url)),
    },
  },

  // chạy dev ở cổng 3002 tách biệt hoàn toàn với cổng độc giả 3001
  server: {
    port: 3002,
    strictPort: true,
    proxy: {
      "/api": {
        target: "http://localhost:3000",
        changeOrigin: true,
      },
      "/uploads": {
        target: "http://localhost:3000",
        changeOrigin: true,
      },
    },
  },
});
