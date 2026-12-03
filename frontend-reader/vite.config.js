// file cấu hình vite cho cổng độc giả (chạy cố định ở cổng 3001)
// thiết lập alias @ trỏ vào thư mục src và proxy chuyển tiếp /api cùng /uploads sang backend 3000

import { fileURLToPath, URL } from "node:url";
import { defineConfig } from "vite";
import vue from "@vitejs/plugin-vue";

export default defineConfig({
  plugins: [vue()],

  // định nghĩa bí danh @ để import gọn gàng trong các file vue
  resolve: {
    alias: {
      "@": fileURLToPath(new URL("./src", import.meta.url)),
    },
  },

  // cấu hình server chạy dev ở cổng 3001 và chuyển tiếp gọi api + ảnh bìa sang backend 3000
  server: {
    port: 3001,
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
