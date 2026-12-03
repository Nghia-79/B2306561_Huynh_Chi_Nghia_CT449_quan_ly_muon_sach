<!-- trang quản lý nhân viên thư viện (chỉ hiển thị và cho phép truy cập đối với Admin) -->
<script setup>
import { onMounted, reactive, ref } from "vue";
import { staffApi } from "@/services/admin.service";
import { useAdminAuthStore } from "@/stores/auth";
import { useToastStore } from "@/stores/toast";
import StatusBadge from "@/components/StatusBadge.vue";

const authStore = useAdminAuthStore();
const toastStore = useToastStore();

const loading = ref(true);
const busyCode = ref("");
const staffList = ref([]);

const filters = reactive({
  search: "",
  ChucVu: "all",
  TrangThai: "all",
});

// trạng thái modal thêm/sửa nhân viên
const modalOpen = ref(false);
const editingCode = ref("");
const saving = ref(false);
const form = reactive({
  HoTenNV: "",
  SoDienThoai: "",
  DiaChi: "",
  ChucVu: "ThuThu",
  Password: "",
});

async function fetchStaff() {
  loading.value = true;
  try {
    const params = {};
    if (filters.search.trim()) params.search = filters.search.trim();
    if (filters.ChucVu !== "all") params.ChucVu = filters.ChucVu;
    if (filters.TrangThai !== "all") params.TrangThai = filters.TrangThai;

    const res = await staffApi.getAll(params);
    staffList.value = res.data || [];
  } catch (err) {
    toastStore.error(err.friendlyMessage || "Không thể tải danh sách nhân viên.");
  } finally {
    loading.value = false;
  }
}

function openCreateModal() {
  editingCode.value = "";
  Object.assign(form, {
    HoTenNV: "",
    SoDienThoai: "",
    DiaChi: "",
    ChucVu: "ThuThu",
    Password: "",
  });
  modalOpen.value = true;
}

function openEditModal(staff) {
  editingCode.value = staff.MSNV;
  Object.assign(form, {
    HoTenNV: staff.HoTenNV || "",
    SoDienThoai: staff.SoDienThoai || "",
    DiaChi: staff.DiaChi || "",
    ChucVu: staff.ChucVu || "ThuThu",
    Password: "",
  });
  modalOpen.value = true;
}

function closeModal() {
  modalOpen.value = false;
}

async function handleSave() {
  saving.value = true;
  try {
    const payload = {
      HoTenNV: form.HoTenNV.trim(),
      SoDienThoai: form.SoDienThoai.trim(),
      DiaChi: form.DiaChi.trim(),
      ChucVu: form.ChucVu,
    };
    if (form.Password.trim()) {
      payload.Password = form.Password;
    }

    const res = editingCode.value
      ? await staffApi.update(editingCode.value, payload)
      : await staffApi.create(payload);

    toastStore.success(res.message);
    closeModal();
    await fetchStaff();
  } catch (err) {
    toastStore.error(err.friendlyMessage || "Không thể lưu thông tin nhân viên.");
  } finally {
    saving.value = false;
  }
}

async function toggleLock(staff) {
  const nextStatus = staff.TrangThai === "BiKhoa" ? "HoatDong" : "BiKhoa";
  const label = nextStatus === "BiKhoa" ? "khóa tài khoản" : "mở khóa tài khoản";
  if (!window.confirm(`Bạn có chắc muốn ${label} nhân viên ${staff.HoTenNV} (${staff.MSNV})?`)) {
    return;
  }

  busyCode.value = staff.MSNV;
  try {
    const res = await staffApi.updateStatus(staff.MSNV, { TrangThai: nextStatus });
    toastStore.success(res.message);
    await fetchStaff();
  } catch (err) {
    toastStore.error(err.friendlyMessage || "Không thể cập nhật trạng thái tài khoản.");
  } finally {
    busyCode.value = "";
  }
}

onMounted(fetchStaff);
</script>

<template>
  <div>
    <!-- thanh lọc và nút tạo tài khoản nhân viên -->
    <div class="admin-card p-3 mb-4">
      <div class="row g-2 align-items-center">
        <div class="col-md-5">
          <form class="input-group" @submit.prevent="fetchStaff">
            <input
              v-model="filters.search"
              type="text"
              class="form-control"
              placeholder="Tìm MSNV, họ tên, số điện thoại..."
            />
            <button type="submit" class="btn btn-admin-primary px-3">
              <i class="bi bi-search"></i>
            </button>
          </form>
        </div>

        <div class="col-md-2">
          <select v-model="filters.ChucVu" class="form-select" @change="fetchStaff">
            <option value="all">Mọi chức vụ</option>
            <option value="Admin">Quản trị viên</option>
            <option value="ThuThu">Thủ thư</option>
          </select>
        </div>

        <div class="col-md-2">
          <select v-model="filters.TrangThai" class="form-select" @change="fetchStaff">
            <option value="all">Mọi trạng thái</option>
            <option value="HoatDong">Hoạt động</option>
            <option value="BiKhoa">Bị khóa</option>
          </select>
        </div>

        <div class="col-md-3 text-md-end">
          <button type="button" class="btn btn-admin-accent w-100" @click="openCreateModal">
            <i class="bi bi-person-plus me-1"></i>Thêm nhân viên
          </button>
        </div>
      </div>
    </div>

    <!-- bảng danh sách nhân sự -->
    <div class="admin-card p-3">
      <div v-if="loading" class="text-center py-5">
        <div class="spinner-border text-success" role="status"></div>
      </div>

      <div v-else-if="staffList.length === 0" class="text-center text-muted py-5">
        Không tìm thấy nhân viên nào.
      </div>

      <div v-else class="table-responsive">
        <table class="table admin-table small mb-0">
          <thead>
            <tr>
              <th>MSNV</th>
              <th>Họ và tên</th>
              <th>Số điện thoại & Địa chỉ</th>
              <th>Chức vụ</th>
              <th class="text-center">Phiếu đã xử lý</th>
              <th>Trạng thái</th>
              <th class="text-end">Thao tác</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="staff in staffList" :key="staff.MSNV">
              <td class="font-monospace fw-bold">{{ staff.MSNV }}</td>
              <td class="fw-semibold">
                {{ staff.HoTenNV }}
                <span
                  v-if="staff.MSNV === authStore.user?.MSNV"
                  class="badge bg-secondary-subtle text-secondary ms-1"
                >
                  Bạn
                </span>
              </td>
              <td>
                <div>{{ staff.SoDienThoai }}</div>
                <div class="text-muted" style="font-size: 0.76rem">{{ staff.DiaChi || "—" }}</div>
              </td>
              <td>
                <StatusBadge :status="staff.ChucVu" />
              </td>
              <td class="text-center">
                <span class="badge bg-light text-dark border px-2 py-1">
                  {{ staff.SoPhieuDaXuLy ?? 0 }} phiếu
                </span>
              </td>
              <td>
                <StatusBadge :status="staff.TrangThai || 'HoatDong'" />
              </td>
              <td class="text-end text-nowrap">
                <button
                  type="button"
                  class="btn btn-sm btn-outline-primary me-1"
                  @click="openEditModal(staff)"
                >
                  <i class="bi bi-pencil"></i> Sửa
                </button>
                <button
                  type="button"
                  class="btn btn-sm"
                  :class="staff.TrangThai === 'BiKhoa' ? 'btn-success' : 'btn-outline-danger'"
                  :disabled="busyCode === staff.MSNV || staff.MSNV === authStore.user?.MSNV"
                  :title="staff.MSNV === authStore.user?.MSNV ? 'Không thể tự khóa tài khoản của bạn' : ''"
                  @click="toggleLock(staff)"
                >
                  {{ staff.TrangThai === "BiKhoa" ? "Mở khóa" : "Khóa" }}
                </button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <!-- hộp thoại modal thêm/sửa nhân viên -->
    <div
      v-if="modalOpen"
      class="modal fade show d-block"
      tabindex="-1"
      style="background-color: rgba(0, 0, 0, 0.45)"
    >
      <div class="modal-dialog modal-dialog-centered">
        <form class="modal-content border-0 shadow" @submit.prevent="handleSave">
          <div class="modal-header">
            <h5 class="modal-title fw-bold" style="color: var(--admin-primary)">
              {{ editingCode ? `Cập nhật nhân viên (${editingCode})` : "Tạo tài khoản nhân viên" }}
            </h5>
            <button type="button" class="btn-close" @click="closeModal"></button>
          </div>
          <div class="modal-body">
            <div class="mb-3">
              <label class="form-label small fw-semibold">Họ và tên *</label>
              <input v-model="form.HoTenNV" type="text" class="form-control" required />
            </div>
            <div class="row g-3 mb-3">
              <div class="col-md-6">
                <label class="form-label small fw-semibold">Số điện thoại *</label>
                <input v-model="form.SoDienThoai" type="tel" class="form-control" required />
              </div>
              <div class="col-md-6">
                <label class="form-label small fw-semibold">Chức vụ *</label>
                <select
                  v-model="form.ChucVu"
                  class="form-select"
                  :disabled="editingCode === authStore.user?.MSNV"
                >
                  <option value="ThuThu">Thủ thư</option>
                  <option value="Admin">Quản trị viên (Admin)</option>
                </select>
              </div>
            </div>
            <div class="mb-3">
              <label class="form-label small fw-semibold">Địa chỉ</label>
              <input v-model="form.DiaChi" type="text" class="form-control" />
            </div>
            <div>
              <label class="form-label small fw-semibold">
                {{ editingCode ? "Đặt lại mật khẩu mới (để trống nếu giữ nguyên)" : "Mật khẩu đăng nhập *" }}
              </label>
              <input
                v-model="form.Password"
                type="password"
                class="form-control"
                :required="!editingCode"
                placeholder="Tối thiểu 6 ký tự"
              />
            </div>
          </div>
          <div class="modal-footer">
            <button type="button" class="btn btn-light border" @click="closeModal">Hủy</button>
            <button type="submit" class="btn btn-admin-primary px-4" :disabled="saving">
              <span v-if="saving" class="spinner-border spinner-border-sm me-1"></span>
              {{ editingCode ? "Lưu cập nhật" : "Tạo nhân viên" }}
            </button>
          </div>
        </form>
      </div>
    </div>
  </div>
</template>
