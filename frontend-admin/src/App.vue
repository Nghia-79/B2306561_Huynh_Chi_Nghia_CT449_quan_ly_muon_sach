<!-- component gốc của cổng quản trị, đồng bộ hồ sơ nhân viên khi tải lại trang và gắn toast -->
<script setup>
import { onMounted } from "vue";
import { useAdminAuthStore } from "@/stores/auth";
import ToastContainer from "@/components/ToastContainer.vue";

const authStore = useAdminAuthStore();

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
