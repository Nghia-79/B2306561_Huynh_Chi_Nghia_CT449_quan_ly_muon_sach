<!-- component hiển thị các thông báo nổi (toast) ở góc dưới bên phải màn hình -->
<script setup>
import { useToastStore } from "@/stores/toast";

const toastStore = useToastStore();

// ánh xạ loại thông báo sang icon bootstrap icons phù hợp
function iconFor(type) {
  const map = {
    success: "bi-check-circle-fill",
    danger: "bi-exclamation-triangle-fill",
    warning: "bi-exclamation-circle-fill",
    info: "bi-info-circle-fill",
  };
  return map[type] || "bi-info-circle-fill";
}
</script>

<template>
  <div
    class="toast-container position-fixed bottom-0 end-0 p-3"
    style="z-index: 1090; max-width: 380px"
  >
    <div
      v-for="item in toastStore.items"
      :key="item.id"
      class="toast show align-items-center border-0 shadow mb-2"
      :class="`text-bg-${item.type}`"
      role="alert"
    >
      <div class="d-flex align-items-center px-3 py-2">
        <i class="bi me-2 fs-5" :class="iconFor(item.type)"></i>
        <div class="toast-body px-0 py-1 flex-grow-1 small fw-medium">
          {{ item.message }}
        </div>
        <button
          type="button"
          class="btn-close btn-close-white ms-2"
          aria-label="Đóng"
          @click="toastStore.remove(item.id)"
        ></button>
      </div>
    </div>
  </div>
</template>
