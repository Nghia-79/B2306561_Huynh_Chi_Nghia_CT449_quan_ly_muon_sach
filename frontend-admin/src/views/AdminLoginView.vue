<!-- trang đăng nhập dành riêng cho thủ thư và quản trị viên trên cổng 3002 -->
<script setup>
import { reactive, ref } from "vue";
import { useRoute, useRouter } from "vue-router";
import { useAdminAuthStore } from "@/stores/auth";
import { useToastStore } from "@/stores/toast";

const route = useRoute();
const router = useRouter();
const authStore = useAdminAuthStore();
const toastStore = useToastStore();

const form = reactive({
  identifier: "",
  Password: "",
});
const submitting = ref(false);
const errorMessage = ref("");

// gửi thông tin đăng nhập nhân viên lên backend (hỗ trợ SĐT hoặc mã nhân viên MSNV)
async function handleSubmit() {
  errorMessage.value = "";
  submitting.value = true;
  try {
    const res = await authStore.login({
      identifier: form.identifier.trim(),
      Password: form.Password,
    });
    toastStore.success(`Xin chào ${res.data.user.HoTenNV}!`);
    const target = String(route.query.redirect || "/");
    router.replace(target);
  } catch (err) {
    errorMessage.value = err.friendlyMessage || "Đăng nhập thất bại, vui lòng thử lại.";
  } finally {
    submitting.value = false;
  }
}

// điền nhanh tài khoản mẫu để tiện chuyển vai trò Admin / Thủ thư khi demo bảo vệ
function fillDemo(identifier) {
  form.identifier = identifier;
  form.Password = "123456";
}
</script>

<template>
  <div
    class="min-vh-100 d-flex align-items-center justify-content-center p-3"
    style="background: linear-gradient(135deg, #162e23 0%, #1b4332 60%, #2a5643 100%)"
  >
    <div class="admin-card p-4 p-md-5 w-100 shadow-lg" style="max-width: 440px">
      <div class="text-center mb-4">
        <div
          class="d-inline-flex align-items-center justify-content-center rounded-4 text-dark mb-3"
          style="width: 56px; height: 56px; background-color: #e2b170"
        >
          <i class="bi bi-shield-lock-fill fs-3"></i>
        </div>
        <h1 class="h4 fw-bold mb-1" style="color: var(--admin-primary)">
          Cổng Quản Trị Thư Viện
        </h1>
        <p class="small text-muted mb-0">
          Dành riêng cho Thủ thư và Quản trị viên hệ thống
        </p>
      </div>

      <div v-if="errorMessage" class="alert alert-danger py-2 small">
        <i class="bi bi-exclamation-circle me-1"></i>{{ errorMessage }}
      </div>

      <form @submit.prevent="handleSubmit">
        <div class="mb-3">
          <label class="form-label small fw-semibold">Số điện thoại hoặc Mã nhân viên (MSNV)</label>
          <input
            v-model="form.identifier"
            type="text"
            class="form-control"
            placeholder="Ví dụ: 0901000001 hoặc NV001"
            required
            autofocus
          />
        </div>

        <div class="mb-4">
          <label class="form-label small fw-semibold">Mật khẩu</label>
          <input
            v-model="form.Password"
            type="password"
            class="form-control"
            placeholder="Nhập mật khẩu..."
            required
          />
        </div>

        <button type="submit" class="btn btn-admin-primary w-100 py-2" :disabled="submitting">
          <span v-if="submitting" class="spinner-border spinner-border-sm me-2"></span>
          Đăng nhập cổng quản trị
        </button>
      </form>

      <!-- hộp điền nhanh 2 tài khoản mẫu để test phân quyền Admin và Thủ thư -->
      <div class="mt-4 p-3 rounded-3 small" style="background-color: var(--admin-soft)">
        <div class="fw-semibold mb-2" style="color: var(--admin-primary)">
          Tài khoản demo (mật khẩu: 123456):
        </div>
        <div class="d-flex gap-2">
          <button
            type="button"
            class="btn btn-sm btn-outline-dark flex-grow-1"
            @click="fillDemo('NV001')"
          >
            <i class="bi bi-shield-check me-1"></i>Admin (NV001)
          </button>
          <button
            type="button"
            class="btn btn-sm btn-outline-secondary flex-grow-1"
            @click="fillDemo('NV002')"
          >
            <i class="bi bi-person-badge me-1"></i>Thủ thư (NV002)
          </button>
        </div>
      </div>

      <div class="text-center mt-4">
        <a
          href="http://localhost:3001"
          class="small text-muted text-decoration-none"
        >
          <i class="bi bi-arrow-left me-1"></i>Chuyển sang Cổng Độc giả (:3001)
        </a>
      </div>
    </div>
  </div>
</template>
