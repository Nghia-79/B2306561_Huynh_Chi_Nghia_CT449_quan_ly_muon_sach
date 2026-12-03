<!-- component gốc của cổng độc giả, hiển thị router-view và hộp thông báo nổi toàn cục -->
<script setup>
import { onMounted } from "vue";
import { useAuthStore } from "@/stores/auth";
import ToastContainer from "@/components/ToastContainer.vue";

const authStore = useAuthStore();

// khi tải lại trình duyệt, nếu có token cũ thì gọi /api/auth/me để đồng bộ hồ sơ mới nhất
onMounted(() => {
  if (authStore.token) {
    authStore.fetchProfile().catch(() => {});
  }
});
</script>

<template>
  <router-view />
  <ToastContainer />
</template>
