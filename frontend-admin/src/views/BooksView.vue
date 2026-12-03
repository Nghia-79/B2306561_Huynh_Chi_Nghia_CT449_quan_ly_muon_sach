<!-- trang quản lý kho sách: tìm kiếm/lọc, thêm mới, chỉnh sửa, xóa và upload ảnh bìa trực tiếp từ máy -->
<script setup>
import { onMounted, reactive, ref } from "vue";
import { bookApi, publisherApi } from "@/services/admin.service";
import { useToastStore } from "@/stores/toast";
import PaginationBar from "@/components/PaginationBar.vue";

const toastStore = useToastStore();

const loading = ref(true);
const books = ref([]);
const publishers = ref([]);
const categories = ref([]);
const pagination = ref({ page: 1, limit: 10, total: 0, totalPages: 1 });

const filters = reactive({
  search: "",
  TheLoai: "",
  MaNXB: "",
  page: 1,
});

// trạng thái modal thêm/sửa đầu sách
const modalOpen = ref(false);
const editingCode = ref("");
const saving = ref(false);
const selectedFile = ref(null);
const previewUrl = ref("");

const form = reactive({
  TenSach: "",
  MaNXB: "",
  TheLoai: "",
  NguonGocTacGia: "",
  DonGia: 100000,
  SoQuyen: 5,
  NamXuatBan: new Date().getFullYear(),
  MoTa: "",
  HinhAnh: "",
});

// tải danh sách nhà xuất bản và thể loại hiện có phục vụ bộ lọc và form thêm sách
async function loadMetadata() {
  try {
    const [pubRes, catRes] = await Promise.all([
      publisherApi.getAll(),
      bookApi.getCategories(),
    ]);
    publishers.value = pubRes.data || [];
    categories.value = catRes.data || [];
  } catch (_) {}
}

// tải danh sách đầu sách theo điều kiện tìm kiếm và phân trang
async function fetchBooks(page = 1) {
  filters.page = page;
  loading.value = true;
  try {
    const params = { page: filters.page, limit: 10 };
    if (filters.search.trim()) params.search = filters.search.trim();
    if (filters.TheLoai) params.TheLoai = filters.TheLoai;
    if (filters.MaNXB) params.MaNXB = filters.MaNXB;

    const res = await bookApi.getAll(params);
    books.value = res.data?.items || [];
    pagination.value = res.data?.pagination || pagination.value;
  } catch (err) {
    toastStore.error(err.friendlyMessage || "Không thể tải danh sách kho sách.");
  } finally {
    loading.value = false;
  }
}

// mở modal ở chế độ thêm mới đầu sách
function openCreateModal() {
  editingCode.value = "";
  selectedFile.value = null;
  previewUrl.value = "";
  Object.assign(form, {
    TenSach: "",
    MaNXB: publishers.value[0]?.MaNXB || "",
    TheLoai: "",
    NguonGocTacGia: "",
    DonGia: 100000,
    SoQuyen: 5,
    NamXuatBan: new Date().getFullYear(),
    MoTa: "",
    HinhAnh: "",
  });
  modalOpen.value = true;
}

// mở modal ở chế độ chỉnh sửa đầu sách hiện có
function openEditModal(book) {
  editingCode.value = book.MaSach;
  selectedFile.value = null;
  previewUrl.value = book.HinhAnh || "";
  Object.assign(form, {
    TenSach: book.TenSach || "",
    MaNXB: book.MaNXB || "",
    TheLoai: book.TheLoai || "",
    NguonGocTacGia: book.NguonGocTacGia || "",
    DonGia: book.DonGia ?? 0,
    SoQuyen: book.SoQuyen ?? 0,
    NamXuatBan: book.NamXuatBan || new Date().getFullYear(),
    MoTa: book.MoTa || "",
    HinhAnh: book.HinhAnh || "",
  });
  modalOpen.value = true;
}

function closeModal() {
  modalOpen.value = false;
  selectedFile.value = null;
}

// khi người dùng chọn file ảnh bìa từ máy tính thì tạo ảnh xem trước ngay lập tức
function handleFileChange(event) {
  const file = event.target.files?.[0];
  if (!file) return;
  selectedFile.value = file;
  previewUrl.value = URL.createObjectURL(file);
}

// đóng gói dữ liệu bằng FormData để gửi cả thông tin sách lẫn file ảnh bìa sang multer backend
async function handleSaveBook() {
  saving.value = true;
  try {
    const fd = new FormData();
    fd.append("TenSach", form.TenSach.trim());
    fd.append("MaNXB", form.MaNXB);
    fd.append("TheLoai", form.TheLoai.trim() || "Tổng hợp");
    fd.append("NguonGocTacGia", form.NguonGocTacGia.trim());
    fd.append("DonGia", String(form.DonGia));
    fd.append("SoQuyen", String(form.SoQuyen));
    fd.append("NamXuatBan", String(form.NamXuatBan));
    fd.append("MoTa", form.MoTa.trim());

    if (selectedFile.value) {
      fd.append("HinhAnh", selectedFile.value);
    }

    const res = editingCode.value
      ? await bookApi.update(editingCode.value, fd)
      : await bookApi.create(fd);

    toastStore.success(res.message);
    closeModal();
    await Promise.all([loadMetadata(), fetchBooks(filters.page)]);
  } catch (err) {
    toastStore.error(err.friendlyMessage || "Không thể lưu thông tin sách.");
  } finally {
    saving.value = false;
  }
}

// xóa đầu sách (backend tự chặn nếu sách đang có phiếu chờ duyệt hoặc đang mượn)
async function handleDelete(book) {
  if (!window.confirm(`Bạn có chắc muốn xóa đầu sách "${book.TenSach}" (${book.MaSach})?`)) {
    return;
  }
  try {
    const res = await bookApi.remove(book.MaSach);
    toastStore.success(res.message);
    await fetchBooks(filters.page);
  } catch (err) {
    toastStore.error(err.friendlyMessage || "Không thể xóa đầu sách này.");
  }
}

onMounted(async () => {
  await Promise.all([loadMetadata(), fetchBooks(1)]);
});
</script>

<template>
  <div>
    <!-- thanh tìm kiếm, lọc và nút thêm sách mới -->
    <div class="admin-card p-3 mb-4">
      <div class="row g-2 align-items-center">
        <div class="col-md-4">
          <form class="input-group" @submit.prevent="fetchBooks(1)">
            <input
              v-model="filters.search"
              type="text"
              class="form-control"
              placeholder="Tìm mã sách, tên sách, tác giả..."
            />
            <button type="submit" class="btn btn-admin-primary">
              <i class="bi bi-search"></i>
            </button>
          </form>
        </div>

        <div class="col-md-3">
          <select v-model="filters.TheLoai" class="form-select" @change="fetchBooks(1)">
            <option value="">Tất cả thể loại</option>
            <option v-for="cat in categories" :key="cat" :value="cat">{{ cat }}</option>
          </select>
        </div>

        <div class="col-md-3">
          <select v-model="filters.MaNXB" class="form-select" @change="fetchBooks(1)">
            <option value="">Tất cả nhà xuất bản</option>
            <option v-for="pub in publishers" :key="pub.MaNXB" :value="pub.MaNXB">
              {{ pub.TenNXB }}
            </option>
          </select>
        </div>

        <div class="col-md-2 text-md-end">
          <button type="button" class="btn btn-admin-accent w-100" @click="openCreateModal">
            <i class="bi bi-plus-lg me-1"></i>Thêm sách
          </button>
        </div>
      </div>
    </div>

    <!-- bảng danh sách kho sách -->
    <div class="admin-card p-3">
      <div v-if="loading" class="text-center py-5">
        <div class="spinner-border text-success" role="status"></div>
      </div>

      <div v-else-if="books.length === 0" class="text-center text-muted py-5">
        <i class="bi bi-journal-x fs-1 d-block mb-2"></i>
        Không tìm thấy đầu sách nào.
      </div>

      <template v-else>
        <div class="table-responsive">
          <table class="table admin-table small mb-0">
            <thead>
              <tr>
                <th>Sách</th>
                <th>NXB / Thể loại</th>
                <th>Năm XB & Đơn giá</th>
                <th class="text-center">Tồn kho</th>
                <th class="text-center">Đánh giá</th>
                <th class="text-end">Thao tác</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="book in books" :key="book.MaSach">
                <td>
                  <div class="d-flex align-items-center gap-2">
                    <img
                      v-if="book.HinhAnh"
                      :src="book.HinhAnh"
                      :alt="book.TenSach"
                      class="rounded border flex-shrink-0"
                      style="width: 40px; height: 54px; object-fit: cover"
                    />
                    <div
                      v-else
                      class="rounded border bg-light d-flex align-items-center justify-content-center text-muted flex-shrink-0"
                      style="width: 40px; height: 54px"
                    >
                      <i class="bi bi-book"></i>
                    </div>
                    <div>
                      <div class="fw-bold">{{ book.TenSach }}</div>
                      <div class="text-muted">
                        <span class="font-monospace">{{ book.MaSach }}</span> ·
                        {{ book.NguonGocTacGia || "Chưa rõ tác giả" }}
                      </div>
                    </div>
                  </div>
                </td>

                <td>
                  <div class="fw-medium">{{ book.TenNXB || book.MaNXB }}</div>
                  <span class="badge bg-light text-dark border mt-1">{{ book.TheLoai }}</span>
                </td>

                <td>
                  <div>Năm {{ book.NamXuatBan }}</div>
                  <div class="fw-bold" style="color: var(--admin-primary)">
                    {{ Number(book.DonGia || 0).toLocaleString("vi-VN") }}đ
                  </div>
                </td>

                <td class="text-center">
                  <span
                    class="badge rounded-pill px-3 py-1"
                    :class="book.SoQuyen > 0 ? 'text-bg-success' : 'text-bg-danger'"
                  >
                    {{ book.SoQuyen }} quyển
                  </span>
                </td>

                <td class="text-center">
                  <i class="bi bi-star-fill text-warning me-1"></i>
                  <strong>{{ book.DiemDanhGiaTB > 0 ? book.DiemDanhGiaTB : "—" }}</strong>
                  <span class="text-muted">({{ book.SoLuotDanhGia }})</span>
                </td>

                <td class="text-end text-nowrap">
                  <button
                    type="button"
                    class="btn btn-sm btn-outline-primary me-1"
                    @click="openEditModal(book)"
                  >
                    <i class="bi bi-pencil"></i> Sửa
                  </button>
                  <button
                    type="button"
                    class="btn btn-sm btn-outline-danger"
                    @click="handleDelete(book)"
                  >
                    <i class="bi bi-trash"></i>
                  </button>
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        <PaginationBar
          :page="pagination.page"
          :total-pages="pagination.totalPages"
          :total="pagination.total"
          @change="fetchBooks"
        />
      </template>
    </div>

    <!-- hộp thoại modal thêm mới / chỉnh sửa đầu sách kèm upload ảnh bìa -->
    <div
      v-if="modalOpen"
      class="modal fade show d-block"
      tabindex="-1"
      style="background-color: rgba(0, 0, 0, 0.45)"
    >
      <div class="modal-dialog modal-lg modal-dialog-centered modal-dialog-scrollable">
        <form class="modal-content border-0 shadow" @submit.prevent="handleSaveBook">
          <div class="modal-header">
            <h5 class="modal-title fw-bold" style="color: var(--admin-primary)">
              {{ editingCode ? `Chỉnh sửa đầu sách (${editingCode})` : "Thêm đầu sách mới" }}
            </h5>
            <button type="button" class="btn-close" @click="closeModal"></button>
          </div>

          <div class="modal-body">
            <div class="row g-3">
              <div class="col-md-8">
                <div class="row g-3">
                  <div class="col-12">
                    <label class="form-label small fw-semibold">Tên sách *</label>
                    <input v-model="form.TenSach" type="text" class="form-control" required />
                  </div>

                  <div class="col-md-6">
                    <label class="form-label small fw-semibold">Nhà xuất bản *</label>
                    <select v-model="form.MaNXB" class="form-select" required>
                      <option value="" disabled>-- Chọn nhà xuất bản --</option>
                      <option v-for="pub in publishers" :key="pub.MaNXB" :value="pub.MaNXB">
                        {{ pub.TenNXB }} ({{ pub.MaNXB }})
                      </option>
                    </select>
                  </div>

                  <div class="col-md-6">
                    <label class="form-label small fw-semibold">Thể loại (nhúng) *</label>
                    <input
                      v-model="form.TheLoai"
                      type="text"
                      list="categorySuggestions"
                      class="form-control"
                      placeholder="Ví dụ: Công nghệ thông tin"
                      required
                    />
                    <datalist id="categorySuggestions">
                      <option v-for="cat in categories" :key="cat" :value="cat"></option>
                    </datalist>
                  </div>

                  <div class="col-12">
                    <label class="form-label small fw-semibold">Tác giả / Nguồn gốc</label>
                    <input v-model="form.NguonGocTacGia" type="text" class="form-control" />
                  </div>

                  <div class="col-md-4">
                    <label class="form-label small fw-semibold">Đơn giá (VNĐ) *</label>
                    <input v-model.number="form.DonGia" type="number" min="0" class="form-control" required />
                  </div>

                  <div class="col-md-4">
                    <label class="form-label small fw-semibold">Số quyển kho *</label>
                    <input v-model.number="form.SoQuyen" type="number" min="0" class="form-control" required />
                  </div>

                  <div class="col-md-4">
                    <label class="form-label small fw-semibold">Năm xuất bản *</label>
                    <input
                      v-model.number="form.NamXuatBan"
                      type="number"
                      min="1800"
                      :max="new Date().getFullYear() + 1"
                      class="form-control"
                      required
                    />
                  </div>

                  <div class="col-12">
                    <label class="form-label small fw-semibold">Mô tả tóm tắt</label>
                    <textarea v-model="form.MoTa" class="form-control" rows="3"></textarea>
                  </div>
                </div>
              </div>

              <!-- cột chọn và xem trước ảnh bìa tải lên local -->
              <div class="col-md-4">
                <label class="form-label small fw-semibold">Ảnh bìa sách (JPG/PNG/WEBP)</label>
                <div
                  class="border rounded-3 p-2 bg-light d-flex align-items-center justify-content-center mb-2"
                  style="aspect-ratio: 3 / 4; overflow: hidden"
                >
                  <img
                    v-if="previewUrl"
                    :src="previewUrl"
                    alt="Xem trước ảnh bìa"
                    style="width: 100%; height: 100%; object-fit: cover; border-radius: 6px"
                  />
                  <div v-else class="text-center text-muted small p-3">
                    <i class="bi bi-image fs-1 d-block mb-1"></i>
                    Chưa chọn ảnh bìa
                  </div>
                </div>
                <input
                  type="file"
                  class="form-control form-control-sm"
                  accept="image/jpeg,image/png,image/webp,image/svg+xml"
                  @change="handleFileChange"
                />
                <small class="text-muted d-block mt-1" style="font-size: 0.72rem">
                  Tối đa 3MB, lưu trực tiếp vào <code>backend/uploads/books/</code>.
                </small>
              </div>
            </div>
          </div>

          <div class="modal-footer">
            <button type="button" class="btn btn-light border" @click="closeModal">Hủy</button>
            <button type="submit" class="btn btn-admin-primary px-4" :disabled="saving">
              <span v-if="saving" class="spinner-border spinner-border-sm me-2"></span>
              {{ editingCode ? "Lưu cập nhật" : "Thêm đầu sách" }}
            </button>
          </div>
        </form>
      </div>
    </div>
  </div>
</template>
