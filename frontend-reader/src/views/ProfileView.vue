<!-- trang hồ sơ cá nhân của độc giả: xem thẻ thư viện, cập nhật thông tin và đổi mật khẩu -->
<script setup>
import { onMounted, reactive, ref } from "vue";
import { authApi } from "@/services/library.service";
import { useAuthStore } from "@/stores/auth";
import { useToastStore } from "@/stores/toast";
import StatusBadge from "@/components/StatusBadge.vue";

const authStore = useAuthStore();
const toastStore = useToastStore();

const savingProfile = ref(false);
const savingPassword = ref(false);

const profileForm = reactive({
  HoLot: "",
  Ten: "",
  Email: "",
  NgaySinh: "",
  Phai: "Nam",
  DiaChi: "",
});

const passwordForm = reactive({
  currentPassword: "",
  newPassword: "",
  confirmPassword: "",
});

// nạp thông tin hồ sơ mới nhất lên form chỉnh sửa
function syncFormFromUser(user) {
  if (!user) return;
  profileForm.HoLot = user.HoLot || "";
  profileForm.Ten = user.Ten || "";
  profileForm.Email = user.Email || "";
  profileForm.Phai = user.Phai || "Khac";
  profileForm.DiaChi = user.DiaChi || "";
  profileForm.NgaySinh = user.NgaySinh
    ? new Date(user.NgaySinh).toISOString().slice(0, 10)
    : "";
}

async function handleSaveProfile() {
  savingProfile.value = true;
  try {
    const res = await authStore.updateProfile({
      HoLot: profileForm.HoLot.trim(),
      Ten: profileForm.Ten.trim(),
      Email: profileForm.Email.trim(),
      NgaySinh: profileForm.NgaySinh || null,
      Phai: profileForm.Phai,
      DiaChi: profileForm.DiaChi.trim(),
    });
    syncFormFromUser(res.data);
    toastStore.success(res.message || "Cập nhật hồ sơ thành công!");
  } catch (err) {
    toastStore.error(err.friendlyMessage || "Không thể cập nhật thông tin cá nhân.");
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
    syncFormFromUser(fresh);
  } catch (_) {
    syncFormFromUser(authStore.user);
  }
});
</script>

<template>
  <div>
    <h1 class="h3 fw-bold mb-4" style="color: var(--lib-primary)">Hồ sơ Độc giả</h1>

    <div class="row g-4">
      <!-- thẻ thông tin độc giả bên trái -->
      <div class="col-lg-4">
        <div class="lib-card p-4 text-center">
          <div
            class="d-inline-flex align-items-center justify-content-center rounded-circle text-white mx-auto mb-3 fs-2 fw-bold"
            style="width: 78px; height: 78px; background-color: var(--lib-primary)"
          >
            {{ (authStore.user?.Ten || "Đ").slice(0, 1).toUpperCase() }}
          </div>
          <h5 class="fw-bold mb-1">{{ authStore.user?.HoTen }}</h5>
          <div class="small text-muted font-monospace mb-3">
            Mã thẻ: {{ authStore.user?.MaDocGia }}
          </div>

          <div class="mb-3">
            <StatusBadge :status="authStore.user?.TrangThai || 'HoatDong'" />
          </div>

          <hr />

          <div class="text-start small vstack gap-2">
            <div class="d-flex justify-content-between">
              <span class="text-muted">Số điện thoại:</span>
              <strong>{{ authStore.user?.DienThoai }}</strong>
            </div>
            <div class="d-flex justify-content-between">
              <span class="text-muted">Số lần vi phạm:</span>
              <strong :class="(authStore.user?.SoLanViPham || 0) > 0 ? 'text-danger' : 'text-success'">
                {{ authStore.user?.SoLanViPham || 0 }}
              </strong>
            </div>
            <div class="d-flex justify-content-between">
              <span class="text-muted">Sách yêu thích:</span>
              <strong>{{ authStore.favoriteCodes.length }} cuốn</strong>
            </div>
          </div>
        </div>
      </div>

      <!-- cột cập nhật thông tin & đổi mật khẩu bên phải -->
      <div class="col-lg-8 vstack gap-4">
        <div class="lib-card p-4">
          <h2 class="h6 fw-bold mb-3" style="color: var(--lib-primary)">
            <i class="bi bi-pencil-square me-2"></i>Cập nhật thông tin cá nhân
          </h2>

          <form @submit.prevent="handleSaveProfile">
            <div class="row g-3">
              <div class="col-md-7">
                <label class="form-label small fw-semibold">Họ và tên lót *</label>
                <input v-model="profileForm.HoLot" type="text" class="form-control" required />
              </div>
              <div class="col-md-5">
                <label class="form-label small fw-semibold">Tên *</label>
                <input v-model="profileForm.Ten" type="text" class="form-control" required />
              </div>
              <div class="col-md-6">
                <label class="form-label small fw-semibold">Email</label>
                <input v-model="profileForm.Email" type="email" class="form-control" />
              </div>
              <div class="col-md-3">
                <label class="form-label small fw-semibold">Ngày sinh</label>
                <input v-model="profileForm.NgaySinh" type="date" class="form-control" />
              </div>
              <div class="col-md-3">
                <label class="form-label small fw-semibold">Giới tính</label>
                <select v-model="profileForm.Phai" class="form-select">
                  <option value="Nam">Nam</option>
                  <option value="Nu">Nữ</option>
                  <option value="Khac">Khác</option>
                </select>
              </div>
              <div class="col-12">
                <label class="form-label small fw-semibold">Địa chỉ</label>
                <input v-model="profileForm.DiaChi" type="text" class="form-control" />
              </div>
            </div>

            <button type="submit" class="btn btn-lib-primary mt-3 px-4" :disabled="savingProfile">
              <span v-if="savingProfile" class="spinner-border spinner-border-sm me-2"></span>
              Lưu thay đổi
            </button>
          </form>
        </div>

        <div class="lib-card p-4">
          <h2 class="h6 fw-bold mb-3" style="color: var(--lib-primary)">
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
                <label class="form-label small fw-semibold">Nhập lại mật khẩu mới *</label>
                <input
                  v-model="passwordForm.confirmPassword"
                  type="password"
                  class="form-control"
                  required
                />
              </div>
            </div>

            <button type="submit" class="btn btn-lib-accent mt-3 px-4" :disabled="savingPassword">
              <span v-if="savingPassword" class="spinner-border spinner-border-sm me-2"></span>
              Cập nhật mật khẩu
            </button>
          </form>
        </div>
      </div>
    </div>
  </div>
</template>
