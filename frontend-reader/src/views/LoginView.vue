<!-- trang đăng nhập dành cho độc giả (hỗ trợ đăng nhập bằng số điện thoại hoặc email) -->
<script setup>
import { reactive, ref } from "vue";
import { useRoute, useRouter } from "vue-router";
import { useAuthStore } from "@/stores/auth";
import { useToastStore } from "@/stores/toast";

const route = useRoute();
const router = useRouter();
const authStore = useAuthStore();
const toastStore = useToastStore();

const form = reactive({
  identifier: "",
  Password: "",
});
const submitting = ref(false);
const errorMessage = ref("");

// gửi thông tin đăng nhập lên backend, thành công thì chuyển về trang trước đó hoặc trang chủ
async function handleSubmit() {
  errorMessage.value = "";
  submitting.value = true;
  try {
    await authStore.login({
      identifier: form.identifier.trim(),
      Password: form.Password,
    });
    toastStore.success("Chào mừng bạn quay lại Thư viện CT449!");
    const target = String(route.query.redirect || "/");
    router.replace(target);
  } catch (err) {
    errorMessage.value = err.friendlyMessage || "Đăng nhập thất bại, vui lòng thử lại.";
  } finally {
    submitting.value = false;
  }
}

// điền nhanh tài khoản độc giả mẫu để thuận tiện kiểm thử khi trình bày đồ án
function fillDemoReader() {
  form.identifier = "0911000001";
  form.Password = "123456";
}
</script>

<template>
  <div class="row justify-content-center py-4">
    <div class="col-md-7 col-lg-5">
      <div class="lib-card p-4 p-md-5">
        <div class="text-center mb-4">
          <div
            class="d-inline-flex align-items-center justify-content-center rounded-4 text-white mb-3"
            style="width: 54px; height: 54px; background-color: var(--lib-primary)"
          >
            <i class="bi bi-person-badge fs-3"></i>
          </div>
          <h1 class="h4 fw-bold mb-1" style="color: var(--lib-primary)">Đăng nhập Độc giả</h1>
          <p class="small text-muted mb-0">
            Sử dụng số điện thoại hoặc email đã đăng ký thẻ thư viện
          </p>
        </div>

        <div v-if="errorMessage" class="alert alert-danger py-2 small">
          <i class="bi bi-exclamation-circle me-1"></i>{{ errorMessage }}
        </div>

        <form @submit.prevent="handleSubmit">
          <div class="mb-3">
            <label class="form-label small fw-semibold">Số điện thoại hoặc Email</label>
            <input
              v-model="form.identifier"
              type="text"
              class="form-control"
              placeholder="Ví dụ: 0911000001"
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

          <button type="submit" class="btn btn-lib-primary w-100 py-2" :disabled="submitting">
            <span v-if="submitting" class="spinner-border spinner-border-sm me-2"></span>
            Đăng nhập
          </button>
        </form>

        <!-- gợi ý tài khoản mẫu để test nhanh -->
        <div class="mt-4 p-3 rounded-3 small" style="background-color: var(--lib-surface-soft)">
          <div class="d-flex justify-content-between align-items-center">
            <div>
              <div class="fw-semibold" style="color: var(--lib-primary)">Tài khoản độc giả mẫu:</div>
              <div class="text-muted font-monospace">0911000001 · mật khẩu: 123456</div>
            </div>
            <button type="button" class="btn btn-sm btn-lib-outline" @click="fillDemoReader">
              Điền nhanh
            </button>
          </div>
        </div>

        <p class="text-center small text-muted mt-4 mb-0">
          Chưa có thẻ thư viện?
          <RouterLink to="/register" class="fw-semibold text-decoration-none" style="color: var(--lib-accent)">
            Đăng ký tài khoản ngay
          </RouterLink>
        </p>
      </div>
    </div>
  </div>
</template>
