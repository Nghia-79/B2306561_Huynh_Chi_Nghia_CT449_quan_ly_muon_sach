<!-- trang hồ sơ cá nhân của nhân viên đang đăng nhập: cập nhật thông tin và đổi mật khẩu -->
<script setup>
import { onMounted, reactive, ref } from "vue";
import { authApi } from "@/services/admin.service";
import { useAdminAuthStore } from "@/stores/auth";
import { useToastStore } from "@/stores/toast";
import StatusBadge from "@/components/StatusBadge.vue";

const authStore = useAdminAuthStore();
const toastStore = useToastStore();

const savingProfile = ref(false);
const savingPassword = ref(false);

const profileForm = reactive({
  HoTenNV: "",
  SoDienThoai: "",
  DiaChi: "",
});

const passwordForm = reactive({
  currentPassword: "",
  newPassword: "",
  confirmPassword: "",
});

function syncForm(user) {
  if (!user) return;
  profileForm.HoTenNV = user.HoTenNV || "";
  profileForm.SoDienThoai = user.SoDienThoai || "";
  profileForm.DiaChi = user.DiaChi || "";
}

async function handleSaveProfile() {
  savingProfile.value = true;
  try {
    const res = await authStore.updateProfile({
      HoTenNV: profileForm.HoTenNV.trim(),
      SoDienThoai: profileForm.SoDienThoai.trim(),
      DiaChi: profileForm.DiaChi.trim(),
    });
    syncForm(res.data);
    toastStore.success(res.message || "Cập nhật hồ sơ nhân viên thành công!");
  } catch (err) {
    toastStore.error(err.friendlyMessage || "Không thể cập nhật thông tin.");
  } finally {
    savingProfile.value = false;
  }
}

async function handleChangePassword() {
  if (passwordForm.newPassword.length < 6) {
    toastStore.error("Mật khẩu mới phải có ít nhất 6 ký tự.");
    return;
  }
  if (passwordForm.newPassword !== passwordForm.confirmPassword) {
    toastStore.error("Mật khẩu xác nhận không khớp.");
    return;
  }

  savingPassword.value = true;
  try {
    const res = await authApi.changePassword({
      currentPassword: passwordForm.currentPassword,
      newPassword: passwordForm.newPassword,
    });
    toastStore.success(res.message || "Đổi mật khẩu thành công!");
    passwordForm.currentPassword = "";
    passwordForm.newPassword = "";
    passwordForm.confirmPassword = "";
  } catch (err) {
    toastStore.error(err.friendlyMessage || "Không thể đổi mật khẩu.");
  } finally {
    savingPassword.value = false;
  }
}

onMounted(async () => {
  try {
    const fresh = await authStore.fetchProfile();
    syncForm(fresh);
  } catch (_) {
    syncForm(authStore.user);
  }
});
</script>

<template>
  <div class="row g-4">
    <div class="col-lg-4">
      <div class="admin-card p-4 text-center">
        <div
          class="d-inline-flex align-items-center justify-content-center rounded-circle text-white mx-auto mb-3 fs-2 fw-bold"
          style="width: 78px; height: 78px; background-color: var(--admin-primary)"
        >
          {{ (authStore.user?.HoTenNV || "N").slice(0, 1).toUpperCase() }}
        </div>
        <h5 class="fw-bold mb-1">{{ authStore.user?.HoTenNV }}</h5>
        <div class="small text-muted font-monospace mb-3">MSNV: {{ authStore.user?.MSNV }}</div>
        <div class="d-flex justify-content-center gap-2">
          <StatusBadge :status="authStore.user?.ChucVu || 'ThuThu'" />
          <StatusBadge :status="authStore.user?.TrangThai || 'HoatDong'" />
        </div>
      </div>
    </div>

    <div class="col-lg-8 vstack gap-4">
      <div class="admin-card p-4">
        <h2 class="h6 fw-bold mb-3" style="color: var(--admin-primary)">
          <i class="bi bi-pencil-square me-2"></i>Thông tin tài khoản nhân viên
        </h2>
        <form @submit.prevent="handleSaveProfile">
          <div class="row g-3">
            <div class="col-md-6">
              <label class="form-label small fw-semibold">Họ và tên *</label>
              <input v-model="profileForm.HoTenNV" type="text" class="form-control" required />
            </div>
            <div class="col-md-6">
              <label class="form-label small fw-semibold">Số điện thoại *</label>
              <input v-model="profileForm.SoDienThoai" type="tel" class="form-control" required />
            </div>
            <div class="col-12">
              <label class="form-label small fw-semibold">Địa chỉ</label>
              <input v-model="profileForm.DiaChi" type="text" class="form-control" />
            </div>
          </div>
          <button type="submit" class="btn btn-admin-primary mt-3 px-4" :disabled="savingProfile">
            <span v-if="savingProfile" class="spinner-border spinner-border-sm me-2"></span>
            Lưu thay đổi
          </button>
        </form>
      </div>

      <div class="admin-card p-4">
        <h2 class="h6 fw-bold mb-3" style="color: var(--admin-primary)">
          <i class="bi bi-key me-2"></i>Đổi mật khẩu
        </h2>
        <form @submit.prevent="handleChangePassword">
          <div class="row g-3">
            <div class="col-md-4">
              <label class="form-label small fw-semibold">Mật khẩu hiện tại *</label>
              <input
                v-model="passwordForm.currentPassword"
                type="password"
                class="form-control"
                required
              />
            </div>
            <div class="col-md-4">
              <label class="form-label small fw-semibold">Mật khẩu mới *</label>
              <input
                v-model="passwordForm.newPassword"
                type="password"
                class="form-control"
                required
              />
            </div>
            <div class="col-md-4">
              <label class="form-label small fw-semibold">Nhập lại mật khẩu *</label>
              <input
                v-model="passwordForm.confirmPassword"
                type="password"
                class="form-control"
                required
              />
            </div>
          </div>
          <button type="submit" class="btn btn-admin-accent mt-3 px-4" :disabled="savingPassword">
            <span v-if="savingPassword" class="spinner-border spinner-border-sm me-2"></span>
            Cập nhật mật khẩu
          </button>
        </form>
      </div>
    </div>
  </div>
</template>
