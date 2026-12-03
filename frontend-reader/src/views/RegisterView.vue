<!-- trang đăng ký thẻ độc giả mới trực tuyến -->
<script setup>
import { reactive, ref } from "vue";
import { useRouter } from "vue-router";
import { useAuthStore } from "@/stores/auth";
import { useToastStore } from "@/stores/toast";

const router = useRouter();
const authStore = useAuthStore();
const toastStore = useToastStore();

const form = reactive({
  HoLot: "",
  Ten: "",
  DienThoai: "",
  Email: "",
  NgaySinh: "",
  Phai: "Nam",
  DiaChi: "",
  Password: "",
  confirmPassword: "",
});
const submitting = ref(false);
const errorMessage = ref("");

// kiểm tra khớp mật khẩu và gửi yêu cầu tạo thẻ độc giả mới
async function handleSubmit() {
  errorMessage.value = "";

  if (form.Password.length < 6) {
    errorMessage.value = "Mật khẩu phải có ít nhất 6 ký tự.";
    return;
  }
  if (form.Password !== form.confirmPassword) {
    errorMessage.value = "Mật khẩu nhập lại không khớp.";
    return;
  }

  submitting.value = true;
  try {
    await authStore.register({
      HoLot: form.HoLot.trim(),
      Ten: form.Ten.trim(),
      DienThoai: form.DienThoai.trim(),
      Email: form.Email.trim(),
      NgaySinh: form.NgaySinh || null,
      Phai: form.Phai,
      DiaChi: form.DiaChi.trim(),
      Password: form.Password,
    });
    toastStore.success("Đăng ký thẻ thư viện thành công!");
    router.replace("/");
  } catch (err) {
    errorMessage.value = err.friendlyMessage || "Đăng ký thất bại, vui lòng kiểm tra lại thông tin.";
  } finally {
    submitting.value = false;
  }
}
</script>

<template>
  <div class="row justify-content-center py-3">
    <div class="col-md-9 col-lg-7">
      <div class="lib-card p-4 p-md-5">
        <div class="text-center mb-4">
          <h1 class="h4 fw-bold mb-1" style="color: var(--lib-primary)">Đăng ký Thẻ Độc Giả</h1>
          <p class="small text-muted mb-0">
            Điền thông tin cá nhân để tạo thẻ thư viện và bắt đầu mượn sách trực tuyến
          </p>
        </div>

        <div v-if="errorMessage" class="alert alert-danger py-2 small">
          <i class="bi bi-exclamation-circle me-1"></i>{{ errorMessage }}
        </div>

        <form @submit.prevent="handleSubmit">
          <div class="row g-3">
            <div class="col-md-7">
              <label class="form-label small fw-semibold">Họ và tên lót *</label>
              <input
                v-model="form.HoLot"
                type="text"
                class="form-control"
                placeholder="Ví dụ: Nguyễn Văn"
                required
              />
            </div>
            <div class="col-md-5">
              <label class="form-label small fw-semibold">Tên *</label>
              <input
                v-model="form.Ten"
                type="text"
                class="form-control"
                placeholder="Ví dụ: An"
                required
              />
            </div>

            <div class="col-md-6">
              <label class="form-label small fw-semibold">Số điện thoại *</label>
              <input
                v-model="form.DienThoai"
                type="tel"
                class="form-control"
                placeholder="09xxxxxxxx"
                required
              />
            </div>
            <div class="col-md-6">
              <label class="form-label small fw-semibold">Email (tùy chọn)</label>
              <input
                v-model="form.Email"
                type="email"
                class="form-control"
                placeholder="ten@example.com"
              />
            </div>

            <div class="col-md-6">
              <label class="form-label small fw-semibold">Ngày sinh</label>
              <input v-model="form.NgaySinh" type="date" class="form-control" />
            </div>
            <div class="col-md-6">
              <label class="form-label small fw-semibold">Giới tính</label>
              <select v-model="form.Phai" class="form-select">
                <option value="Nam">Nam</option>
                <option value="Nu">Nữ</option>
                <option value="Khac">Khác</option>
              </select>
            </div>

            <div class="col-12">
              <label class="form-label small fw-semibold">Địa chỉ liên hệ</label>
              <input
                v-model="form.DiaChi"
                type="text"
                class="form-control"
                placeholder="Số nhà, đường, quận/huyện, tỉnh/thành..."
              />
            </div>

            <div class="col-md-6">
              <label class="form-label small fw-semibold">Mật khẩu (tối thiểu 6 ký tự) *</label>
              <input
                v-model="form.Password"
                type="password"
                class="form-control"
                required
              />
            </div>
            <div class="col-md-6">
              <label class="form-label small fw-semibold">Nhập lại mật khẩu *</label>
              <input
                v-model="form.confirmPassword"
                type="password"
                class="form-control"
                required
              />
            </div>
          </div>

          <button type="submit" class="btn btn-lib-primary w-100 py-2 mt-4" :disabled="submitting">
            <span v-if="submitting" class="spinner-border spinner-border-sm me-2"></span>
            Hoàn tất đăng ký thẻ
          </button>
        </form>

        <p class="text-center small text-muted mt-4 mb-0">
          Đã có tài khoản độc giả?
          <RouterLink to="/login" class="fw-semibold text-decoration-none" style="color: var(--lib-accent)">
            Đăng nhập ngay
          </RouterLink>
        </p>
      </div>
    </div>
  </div>
</template>
