// file pinia store quản lý thông báo nổi góc màn hình cho cổng quản trị

import { ref } from "vue";
import { defineStore } from "pinia";

let nextId = 1;

export const useToastStore = defineStore("adminToast", () => {
  const items = ref([]);

  function push(message, type = "success", duration = 3500) {
    const id = nextId++;
    items.value.push({ id, message, type });

    if (duration > 0) {
      setTimeout(() => remove(id), duration);
    }
  }

  function remove(id) {
    items.value = items.value.filter((item) => item.id !== id);
  }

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
