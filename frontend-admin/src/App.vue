<!-- component gốc của cổng quản trị, đồng bộ hồ sơ nhân viên khi tải lại trang và gắn toast -->
<script setup>
import { onMounted } from "vue";
import { useRouter } from "vue-router";
import { useAdminAuthStore } from "@/stores/auth";
import ToastContainer from "@/components/ToastContainer.vue";

const router = useRouter();
const authStore = useAdminAuthStore();

// kiểm tra lại phiên khi tải trang; nếu token hết hạn hoặc không hợp lệ thì đẩy về trang đăng nhập
onMounted(() => {
  if (authStore.token) {
    authStore.fetchProfile().catch(() => {
      router.replace("/login");
    });
  }
});
</script>

<template>
  <router-view />
  <ToastContainer />
</template>
