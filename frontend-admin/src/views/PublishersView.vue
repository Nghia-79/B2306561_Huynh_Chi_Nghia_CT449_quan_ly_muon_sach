<!-- trang quản lý nhà xuất bản: tìm kiếm, thêm mới, chỉnh sửa và xóa có ràng buộc đầu sách -->
<script setup>
import { onMounted, reactive, ref } from "vue";
import { publisherApi } from "@/services/admin.service";
import { useToastStore } from "@/stores/toast";

const toastStore = useToastStore();

const loading = ref(true);
const search = ref("");
const publishers = ref([]);

const modalOpen = ref(false);
const editingCode = ref("");
const saving = ref(false);
const form = reactive({
  TenNXB: "",
  DiaChi: "",
});

// tải danh sách nhà xuất bản kèm số đầu sách thuộc mỗi nxb
async function fetchPublishers() {
  loading.value = true;
  try {
    const params = search.value.trim() ? { search: search.value.trim() } : {};
    const res = await publisherApi.getAll(params);
    publishers.value = res.data || [];
  } catch (err) {
    toastStore.error(err.friendlyMessage || "Không thể tải danh sách nhà xuất bản.");
  } finally {
    loading.value = false;
  }
}

function openCreateModal() {
  editingCode.value = "";
  form.TenNXB = "";
  form.DiaChi = "";
  modalOpen.value = true;
}

function openEditModal(pub) {
  editingCode.value = pub.MaNXB;
  form.TenNXB = pub.TenNXB || "";
  form.DiaChi = pub.DiaChi || "";
  modalOpen.value = true;
}

function closeModal() {
  modalOpen.value = false;
}

async function handleSave() {
  saving.value = true;
  try {
    const payload = {
      TenNXB: form.TenNXB.trim(),
      DiaChi: form.DiaChi.trim(),
    };
    const res = editingCode.value
      ? await publisherApi.update(editingCode.value, payload)
      : await publisherApi.create(payload);

    toastStore.success(res.message);
    closeModal();
    await fetchPublishers();
  } catch (err) {
    toastStore.error(err.friendlyMessage || "Không thể lưu nhà xuất bản.");
  } finally {
    saving.value = false;
  }
}

async function handleDelete(pub) {
  if (!window.confirm(`Xóa nhà xuất bản "${pub.TenNXB}" (${pub.MaNXB})?`)) {
    return;
  }
  try {
    const res = await publisherApi.remove(pub.MaNXB);
    toastStore.success(res.message);
    await fetchPublishers();
  } catch (err) {
    toastStore.error(err.friendlyMessage || "Không thể xóa nhà xuất bản.");
  }
}

onMounted(fetchPublishers);
</script>

<template>
  <div>
    <!-- thanh tìm kiếm và nút thêm nhà xuất bản -->
    <div class="admin-card p-3 mb-4">
      <div class="row g-2 align-items-center">
        <div class="col-md-6">
          <form class="input-group" @submit.prevent="fetchPublishers">
            <input
              v-model="search"
              type="text"
              class="form-control"
              placeholder="Tìm theo mã NXB, tên hoặc địa chỉ..."
            />
            <button type="submit" class="btn btn-admin-primary px-3">
              <i class="bi bi-search me-1"></i>Tìm
            </button>
          </form>
        </div>
        <div class="col-md-6 text-md-end">
          <button type="button" class="btn btn-admin-accent" @click="openCreateModal">
            <i class="bi bi-plus-lg me-1"></i>Thêm nhà xuất bản
          </button>
        </div>
      </div>
    </div>

    <!-- bảng danh sách nhà xuất bản -->
    <div class="admin-card p-3">
      <div v-if="loading" class="text-center py-5">
        <div class="spinner-border text-success" role="status"></div>
      </div>

      <div v-else-if="publishers.length === 0" class="text-center text-muted py-5">
        <i class="bi bi-building-x fs-1 d-block mb-2"></i>
        Không tìm thấy nhà xuất bản nào.
      </div>

      <div v-else class="table-responsive">
        <table class="table admin-table small mb-0">
          <thead>
            <tr>
              <th>Mã NXB</th>
              <th>Tên nhà xuất bản</th>
              <th>Địa chỉ trụ sở</th>
              <th class="text-center">Số đầu sách</th>
              <th class="text-end">Thao tác</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="pub in publishers" :key="pub.MaNXB">
              <td class="font-monospace fw-bold">{{ pub.MaNXB }}</td>
              <td class="fw-semibold">{{ pub.TenNXB }}</td>
              <td class="text-muted">{{ pub.DiaChi || "—" }}</td>
              <td class="text-center">
                <span class="badge bg-light text-dark border px-3 py-1">
                  {{ pub.SoDauSach ?? 0 }} đầu sách
                </span>
              </td>
              <td class="text-end text-nowrap">
                <button
                  type="button"
                  class="btn btn-sm btn-outline-primary me-1"
                  @click="openEditModal(pub)"
                >
                  <i class="bi bi-pencil"></i> Sửa
                </button>
                <button
                  type="button"
                  class="btn btn-sm btn-outline-danger"
                  @click="handleDelete(pub)"
                >
                  <i class="bi bi-trash"></i>
                </button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <!-- hộp thoại modal thêm/sửa nhà xuất bản -->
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
              {{ editingCode ? `Chỉnh sửa NXB (${editingCode})` : "Thêm nhà xuất bản mới" }}
            </h5>
            <button type="button" class="btn-close" @click="closeModal"></button>
          </div>
          <div class="modal-body">
            <div class="mb-3">
              <label class="form-label small fw-semibold">Tên nhà xuất bản *</label>
              <input v-model="form.TenNXB" type="text" class="form-control" required />
            </div>
            <div>
              <label class="form-label small fw-semibold">Địa chỉ</label>
              <textarea v-model="form.DiaChi" class="form-control" rows="2"></textarea>
            </div>
          </div>
          <div class="modal-footer">
            <button type="button" class="btn btn-light border" @click="closeModal">Hủy</button>
            <button type="submit" class="btn btn-admin-primary px-4" :disabled="saving">
              <span v-if="saving" class="spinner-border spinner-border-sm me-1"></span>
              {{ editingCode ? "Cập nhật" : "Lưu NXB" }}
            </button>
          </div>
        </form>
      </div>
    </div>
  </div>
</template>
