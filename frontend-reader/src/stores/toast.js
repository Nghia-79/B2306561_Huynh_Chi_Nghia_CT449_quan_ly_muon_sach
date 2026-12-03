// file pinia store quản lý các thông báo nổi (toast) ở góc màn hình cho cổng độc giả
// giúp mọi trang báo thành công, cảnh báo hoặc lỗi gọn gàng thay vì dùng alert mặc định

import { ref } from "vue";
import { defineStore } from "pinia";

let nextId = 1;

export const useToastStore = defineStore("readerToast", () => {
  const items = ref([]);

  // thêm một thông báo mới và tự động ẩn sau duration mili-giây
  function push(message, type = "success", duration = 3500) {
    const id = nextId++;
    items.value.push({ id, message, type });

    if (duration > 0) {
      setTimeout(() => {
        remove(id);
      }, duration);
    }
  }

  // đóng một thông báo theo id
  function remove(id) {
    items.value = items.value.filter((item) => item.id !== id);
  }

  // các hàm gọi tắt theo loại thông báo
  function success(message) {
    push(message, "success");
  }

  function error(message) {
    push(message, "danger", 4500);
  }

  function warning(message) {
    push(message, "warning", 4000);
  }

  function info(message) {
    push(message, "info");
  }

  return {
    items,
    push,
    remove,
    success,
    error,
    warning,
    info,
  };
});
