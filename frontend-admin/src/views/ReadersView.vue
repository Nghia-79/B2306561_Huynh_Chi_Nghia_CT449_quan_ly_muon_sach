<!-- trang quản lý độc giả: xem danh sách, lịch sử mượn chi tiết, khóa/mở khóa thẻ và đặt lại vi phạm -->
<script setup>
import { onMounted, reactive, ref } from "vue";
import { readerApi } from "@/services/admin.service";
import { useToastStore } from "@/stores/toast";
import StatusBadge from "@/components/StatusBadge.vue";
import PaginationBar from "@/components/PaginationBar.vue";

const toastStore = useToastStore();

const loading = ref(true);
const busyCode = ref("");
const readers = ref([]);
const pagination = ref({ page: 1, limit: 12, total: 0, totalPages: 1 });

const filters = reactive({
  search: "",
  TrangThai: "all",
  page: 1,
});

// trạng thái modal xem hồ sơ chi tiết và lịch sử mượn của một độc giả
const detailModal = reactive({
  open: false,
  loading: false,
  reader: null,
});

async function fetchReaders(page = 1) {
  filters.page = page;
  loading.value = true;
  try {
    const params = { page: filters.page, limit: 12 };
    if (filters.search.trim()) params.search = filters.search.trim();
    if (filters.TrangThai !== "all") params.TrangThai = filters.TrangThai;

    const res = await readerApi.getAll(params);
    readers.value = res.data?.items || [];
    pagination.value = res.data?.pagination || pagination.value;
  } catch (err) {
    toastStore.error(err.friendlyMessage || "Không thể tải danh sách độc giả.");
  } finally {
    loading.value = false;
  }
}

// khóa hoặc mở khóa thẻ độc giả
async function toggleLock(reader) {
  const nextStatus = reader.TrangThai === "BiKhoa" ? "HoatDong" : "BiKhoa";
  const actionLabel = nextStatus === "BiKhoa" ? "khóa thẻ" : "mở khóa thẻ";
  if (!window.confirm(`Bạn có chắc muốn ${actionLabel} của độc giả ${reader.HoTen} (${reader.MaDocGia})?`)) {
    return;
  }

  busyCode.value = reader.MaDocGia;
  try {
    const res = await readerApi.updateStatus(reader.MaDocGia, { TrangThai: nextStatus });
    toastStore.success(res.message);
    await fetchReaders(filters.page);
  } catch (err) {
    toastStore.error(err.friendlyMessage || "Không thể cập nhật trạng thái thẻ.");
  } finally {
    busyCode.value = "";
  }
}

// đặt lại bộ đếm vi phạm về 0 cho độc giả
async function resetViolations(reader) {
  if (!window.confirm(`Đặt lại số lần vi phạm của ${reader.HoTen} về 0?`)) {
    return;
  }
  busyCode.value = reader.MaDocGia;
  try {
    const res = await readerApi.updateStatus(reader.MaDocGia, { resetViolations: true });
    toastStore.success(res.message);
    await fetchReaders(filters.page);
  } catch (err) {
    toastStore.error(err.friendlyMessage || "Không thể đặt lại vi phạm.");
  } finally {
    busyCode.value = "";
  }
}

// mở modal xem thông tin chi tiết và 20 phiếu mượn gần nhất của độc giả
async function openDetail(maDocGia) {
  detailModal.open = true;
  detailModal.loading = true;
  detailModal.reader = null;
  try {
    const res = await readerApi.getByCode(maDocGia);
    detailModal.reader = res.data;
  } catch (err) {
    toastStore.error(err.friendlyMessage || "Không thể tải chi tiết độc giả.");
    detailModal.open = false;
  } finally {
    detailModal.loading = false;
  }
}

function formatDate(value) {
  if (!value) return "—";
  return new Date(value).toLocaleDateString("vi-VN");
}

onMounted(() => fetchReaders(1));
</script>

<template>
  <div>
    <!-- thanh tìm kiếm và lọc trạng thái thẻ -->
    <div class="admin-card p-3 mb-4">
      <div class="row g-2 align-items-center">
        <div class="col-md-6">
          <form class="input-group" @submit.prevent="fetchReaders(1)">
            <input
              v-model="filters.search"
              type="text"
              class="form-control"
              placeholder="Tìm mã độc giả, họ tên, số điện thoại, email..."
            />
            <button type="submit" class="btn btn-admin-primary px-3">
              <i class="bi bi-search me-1"></i>Tìm
            </button>
          </form>
        </div>

        <div class="col-md-3">
          <select v-model="filters.TrangThai" class="form-select" @change="fetchReaders(1)">
            <option value="all">Tất cả trạng thái</option>
            <option value="HoatDong">Đang hoạt động</option>
            <option value="BiKhoa">Đang bị khóa</option>
          </select>
        </div>
      </div>
    </div>

    <!-- bảng danh sách độc giả -->
    <div class="admin-card p-3">
      <div v-if="loading" class="text-center py-5">
        <div class="spinner-border text-success" role="status"></div>
      </div>

      <div v-else-if="readers.length === 0" class="text-center text-muted py-5">
        <i class="bi bi-people fs-1 d-block mb-2"></i>
        Không tìm thấy độc giả nào.
      </div>

      <template v-else>
        <div class="table-responsive">
          <table class="table admin-table small mb-0">
            <thead>
              <tr>
                <th>Độc giả</th>
                <th>Liên hệ</th>
                <th class="text-center">Đang mượn / Tổng</th>
                <th class="text-center">Vi phạm</th>
                <th>Trạng thái thẻ</th>
                <th class="text-end">Thao tác</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="reader in readers" :key="reader.MaDocGia">
                <td>
                  <div class="fw-bold">{{ reader.HoTen }}</div>
                  <div class="text-muted font-monospace" style="font-size: 0.76rem">
                    {{ reader.MaDocGia }} · {{ reader.Phai || "Khác" }}
                  </div>
                </td>

                <td>
                  <div><i class="bi bi-telephone me-1 text-muted"></i>{{ reader.DienThoai }}</div>
                  <div v-if="reader.Email" class="text-muted" style="font-size: 0.76rem">
                    {{ reader.Email }}
                  </div>
                </td>

                <td class="text-center">
                  <span class="badge bg-light text-dark border px-2 py-1">
                    <strong>{{ reader.DangMuonCount }}</strong> / {{ reader.TongPhieuMuon }} phiếu
                  </span>
                </td>

                <td class="text-center">
                  <span
                    class="badge rounded-pill"
                    :class="(reader.SoLanViPham || 0) > 0 ? 'text-bg-danger' : 'text-bg-light border text-dark'"
                  >
                    {{ reader.SoLanViPham || 0 }} lần
                  </span>
                </td>

                <td>
                  <StatusBadge :status="reader.TrangThai || 'HoatDong'" />
                </td>

                <td class="text-end text-nowrap">
                  <button
                    type="button"
                    class="btn btn-sm btn-outline-secondary me-1"
                    @click="openDetail(reader.MaDocGia)"
                  >
                    <i class="bi bi-clock-history"></i> Lịch sử
                  </button>
                  <button
                    v-if="(reader.SoLanViPham || 0) > 0"
                    type="button"
                    class="btn btn-sm btn-outline-warning me-1"
                    :disabled="busyCode === reader.MaDocGia"
                    title="Đặt lại số lần vi phạm về 0"
                    @click="resetViolations(reader)"
                  >
                    Reset VP
                  </button>
                  <button
                    type="button"
                    class="btn btn-sm"
                    :class="reader.TrangThai === 'BiKhoa' ? 'btn-success' : 'btn-outline-danger'"
                    :disabled="busyCode === reader.MaDocGia"
                    @click="toggleLock(reader)"
                  >
                    <i
                      class="bi me-1"
                      :class="reader.TrangThai === 'BiKhoa' ? 'bi-unlock' : 'bi-lock'"
                    ></i>
                    {{ reader.TrangThai === "BiKhoa" ? "Mở khóa" : "Khóa thẻ" }}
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
          @change="fetchReaders"
        />
      </template>
    </div>

    <!-- hộp thoại modal xem hồ sơ chi tiết và lịch sử mượn gần nhất -->
    <div
      v-if="detailModal.open"
      class="modal fade show d-block"
      tabindex="-1"
      style="background-color: rgba(0, 0, 0, 0.45)"
    >
      <div class="modal-dialog modal-lg modal-dialog-centered modal-dialog-scrollable">
        <div class="modal-content border-0 shadow">
          <div class="modal-header">
            <h5 class="modal-title fw-bold" style="color: var(--admin-primary)">
              Hồ sơ & Lịch sử mượn của độc giả
            </h5>
            <button type="button" class="btn-close" @click="detailModal.open = false"></button>
          </div>
          <div class="modal-body">
            <div v-if="detailModal.loading" class="text-center py-4">
              <div class="spinner-border text-success" role="status"></div>
            </div>

            <template v-else-if="detailModal.reader">
              <div class="p-3 rounded-3 mb-3 small" style="background-color: var(--admin-soft)">
                <div class="row g-2">
                  <div class="col-md-6">
                    <strong>{{ detailModal.reader.HoTen }}</strong>
                    <span class="font-monospace text-muted ms-1">({{ detailModal.reader.MaDocGia }})</span>
                  </div>
                  <div class="col-md-6 text-md-end">
                    <StatusBadge :status="detailModal.reader.TrangThai || 'HoatDong'" />
                  </div>
                  <div class="col-md-6">SĐT: <strong>{{ detailModal.reader.DienThoai }}</strong></div>
                  <div class="col-md-6">Email: {{ detailModal.reader.Email || "—" }}</div>
                  <div class="col-12">Địa chỉ: {{ detailModal.reader.DiaChi || "—" }}</div>
                </div>
              </div>

              <h6 class="fw-bold small text-uppercase text-muted mb-2">
                Lịch sử mượn gần đây ({{ detailModal.reader.LichSuMuon?.length || 0 }})
              </h6>

              <div v-if="!detailModal.reader.LichSuMuon?.length" class="small text-muted py-3 text-center">
                Độc giả này chưa có giao dịch mượn sách nào.
              </div>
              <div v-else class="table-responsive">
                <table class="table table-sm small mb-0">
                  <thead>
                    <tr>
                      <th>Sách</th>
                      <th>Ngày ĐK</th>
                      <th>Hạn trả</th>
                      <th>Trạng thái</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr v-for="b in detailModal.reader.LichSuMuon" :key="b._id">
                      <td>
                        <div class="fw-medium">{{ b.TenSach }}</div>
                        <div class="text-muted font-monospace" style="font-size: 0.72rem">{{ b.MaSach }}</div>
                      </td>
                      <td>{{ formatDate(b.NgayDangKy) }}</td>
                      <td>{{ formatDate(b.NgayHenTra) }}</td>
                      <td><StatusBadge :status="b.TrangThai" /></td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </template>
          </div>
          <div class="modal-footer">
            <button type="button" class="btn btn-light border" @click="detailModal.open = false">
              Đóng
            </button>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>
