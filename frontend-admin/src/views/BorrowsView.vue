<!-- trang quản lý duyệt mượn - từ chối - xác nhận trả sách và xuất báo cáo csv -->
<script setup>
import { onMounted, reactive, ref } from "vue";
import { useRoute } from "vue-router";
import { borrowApi } from "@/services/admin.service";
import { useToastStore } from "@/stores/toast";
import StatusBadge from "@/components/StatusBadge.vue";
import PaginationBar from "@/components/PaginationBar.vue";

const route = useRoute();
const toastStore = useToastStore();

const loading = ref(true);
const exporting = ref(false);
const busyId = ref("");
const items = ref([]);
const pagination = ref({ page: 1, limit: 12, total: 0, totalPages: 1 });

const filters = reactive({
  search: "",
  TrangThai: "all",
  overdueOnly: false,
  page: 1,
});

// trạng thái modal nhập lý do từ chối phiếu mượn
const rejectModal = reactive({
  open: false,
  borrow: null,
  reason: "",
  submitting: false,
});

const statusTabs = [
  { key: "all", label: "Tất cả", overdue: false },
  { key: "ChoDuyet", label: "Chờ duyệt", overdue: false },
  { key: "DangMuon", label: "Đang mượn", overdue: false },
  { key: "overdue", label: "Quá hạn", overdue: true },
  { key: "DaTra", label: "Đã trả", overdue: false },
  { key: "TuChoi", label: "Từ chối", overdue: false },
  { key: "DaHuy", label: "Đã hủy", overdue: false },
];

// tải danh sách phiếu mượn theo bộ lọc hiện tại
async function fetchBorrows(page = 1) {
  filters.page = page;
  loading.value = true;
  try {
    const params = {
      page: filters.page,
      limit: 12,
    };
    if (filters.search.trim()) params.search = filters.search.trim();
    if (filters.overdueOnly) {
      params.overdueOnly = "true";
    } else if (filters.TrangThai !== "all") {
      params.TrangThai = filters.TrangThai;
    }

    const res = await borrowApi.getAll(params);
    items.value = res.data?.items || [];
    pagination.value = res.data?.pagination || pagination.value;
  } catch (err) {
    toastStore.error(err.friendlyMessage || "Không thể tải danh sách phiếu mượn.");
  } finally {
    loading.value = false;
  }
}

function selectTab(tab) {
  if (tab.overdue) {
    filters.overdueOnly = true;
    filters.TrangThai = "DangMuon";
  } else {
    filters.overdueOnly = false;
    filters.TrangThai = tab.key;
  }
  fetchBorrows(1);
}

function isTabActive(tab) {
  if (tab.overdue) return filters.overdueOnly;
  return !filters.overdueOnly && filters.TrangThai === tab.key;
}

// duyệt phiếu mượn (trừ tồn kho nguyên tử và chuyển sang DangMuon)
async function handleApprove(borrow) {
  if (!window.confirm(`Duyệt giao cuốn "${borrow.TenSach}" cho độc giả ${borrow.TenDocGia}?`)) {
    return;
  }
  busyId.value = borrow._id;
  try {
    const res = await borrowApi.approve(borrow._id);
    toastStore.success(res.message);
    await fetchBorrows(filters.page);
  } catch (err) {
    toastStore.error(err.friendlyMessage || "Không thể duyệt phiếu mượn.");
  } finally {
    busyId.value = "";
  }
}

// mở modal nhập lý do từ chối phiếu mượn
function openRejectModal(borrow) {
  rejectModal.open = true;
  rejectModal.borrow = borrow;
  rejectModal.reason = "Sách hiện đang tạm hết hoặc chờ kiểm kê.";
}

function closeRejectModal() {
  rejectModal.open = false;
  rejectModal.borrow = null;
  rejectModal.reason = "";
}

async function confirmReject() {
  if (!rejectModal.reason.trim()) {
    toastStore.warning("Vui lòng nhập lý do từ chối.");
    return;
  }
  rejectModal.submitting = true;
  try {
    const res = await borrowApi.reject(rejectModal.borrow._id, {
      GhiChu: rejectModal.reason.trim(),
    });
    toastStore.info(res.message);
    closeRejectModal();
    await fetchBorrows(filters.page);
  } catch (err) {
    toastStore.error(err.friendlyMessage || "Không thể từ chối phiếu mượn.");
  } finally {
    rejectModal.submitting = false;
  }
}

// xác nhận độc giả đã trả sách (cộng hoàn kho và tính tiền phạt nếu trễ hạn)
async function handleReturn(borrow) {
  const extra = borrow.QuaHan
    ? `\nCảnh báo: Phiếu trễ ${borrow.SoNgayTre} ngày (tiền phạt ${Number(
        borrow.TienPhatTamTinh
      ).toLocaleString("vi-VN")}đ).`
    : "";
  if (!window.confirm(`Xác nhận đã nhận lại sách "${borrow.TenSach}" từ ${borrow.TenDocGia}?${extra}`)) {
    return;
  }
  busyId.value = borrow._id;
  try {
    const res = await borrowApi.markReturned(borrow._id);
    toastStore.success(res.message);
    await fetchBorrows(filters.page);
  } catch (err) {
    toastStore.error(err.friendlyMessage || "Không thể xác nhận trả sách.");
  } finally {
    busyId.value = "";
  }
}

// tải xuống báo cáo danh sách phiếu mượn định dạng csv mở chuẩn bằng excel
async function handleExportCsv() {
  exporting.value = true;
  try {
    const params = {};
    if (filters.search.trim()) params.search = filters.search.trim();
    if (filters.overdueOnly) {
      params.overdueOnly = "true";
    } else if (filters.TrangThai !== "all") {
      params.TrangThai = filters.TrangThai;
    }

    const res = await borrowApi.exportCsv(params);
    const blob = new Blob([res.data], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `bao-cao-muon-sach-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
    toastStore.success("Đã xuất file báo cáo CSV thành công!");
  } catch (err) {
    toastStore.error(err.friendlyMessage || "Không thể xuất báo cáo CSV.");
  } finally {
    exporting.value = false;
  }
}

function formatDate(value) {
  if (!value) return "—";
  return new Date(value).toLocaleDateString("vi-VN");
}

onMounted(() => {
  if (route.query.overdueOnly === "true") {
    filters.overdueOnly = true;
    filters.TrangThai = "DangMuon";
  }
  fetchBorrows(1);
});
</script>

<template>
  <div>
    <!-- thanh công cụ tìm kiếm và nút xuất csv -->
    <div class="admin-card p-3 mb-4">
      <div class="row g-3 align-items-center">
        <div class="col-md-6">
          <form class="input-group" @submit.prevent="fetchBorrows(1)">
            <input
              v-model="filters.search"
              type="text"
              class="form-control"
              placeholder="Tìm theo mã độc giả, tên, SĐT, mã sách, tên sách..."
            />
            <button type="submit" class="btn btn-admin-primary px-3">
              <i class="bi bi-search me-1"></i>Tìm
            </button>
          </form>
        </div>

        <div class="col-md-6 d-flex justify-content-md-end gap-2">
          <button
            type="button"
            class="btn btn-light border"
            @click="fetchBorrows(filters.page)"
          >
            <i class="bi bi-arrow-clockwise me-1"></i>Làm mới
          </button>
          <button
            type="button"
            class="btn btn-admin-accent"
            :disabled="exporting"
            @click="handleExportCsv"
          >
            <span v-if="exporting" class="spinner-border spinner-border-sm me-1"></span>
            <i v-else class="bi bi-file-earmark-spreadsheet me-1"></i>Xuất CSV
          </button>
        </div>
      </div>

      <!-- dải tab lọc trạng thái phiếu -->
      <div class="d-flex flex-wrap gap-2 mt-3 pt-3 border-top">
        <button
          v-for="tab in statusTabs"
          :key="tab.key"
          type="button"
          class="btn btn-sm rounded-pill px-3 fw-semibold"
          :class="
            isTabActive(tab)
              ? tab.overdue
                ? 'btn-danger'
                : 'btn-admin-primary'
              : 'btn-light border'
          "
          @click="selectTab(tab)"
        >
          {{ tab.label }}
        </button>
      </div>
    </div>

    <!-- bảng danh sách phiếu mượn -->
    <div class="admin-card p-3">
      <div v-if="loading" class="text-center py-5">
        <div class="spinner-border text-success" role="status"></div>
      </div>

      <div v-else-if="items.length === 0" class="text-center text-muted py-5">
        <i class="bi bi-inbox fs-1 d-block mb-2"></i>
        Không có phiếu mượn nào phù hợp với điều kiện lọc.
      </div>

      <template v-else>
        <div class="table-responsive">
          <table class="table admin-table small mb-0">
            <thead>
              <tr>
                <th>Độc giả</th>
                <th>Sách mượn</th>
                <th>Mốc thời gian</th>
                <th>Trạng thái & Phạt</th>
                <th>Người xử lý</th>
                <th class="text-end">Thao tác</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="item in items" :key="item._id">
                <td>
                  <div class="fw-bold">{{ item.TenDocGia }}</div>
                  <div class="text-muted font-monospace" style="font-size: 0.76rem">
                    {{ item.MaDocGia }} · {{ item.DienThoaiDocGia }}
                  </div>
                </td>

                <td>
                  <div class="d-flex align-items-center gap-2">
                    <img
                      v-if="item.HinhAnhSach"
                      :src="item.HinhAnhSach"
                      :alt="item.TenSach"
                      class="rounded border flex-shrink-0"
                      style="width: 34px; height: 46px; object-fit: cover"
                    />
                    <div>
                      <div class="fw-semibold">{{ item.TenSach }}</div>
                      <div class="text-muted font-monospace" style="font-size: 0.76rem">
                        {{ item.MaSach }}
                      </div>
                      <div v-if="item.GhiChu" class="text-muted fst-italic" style="font-size: 0.74rem">
                        “{{ item.GhiChu }}”
                      </div>
                    </div>
                  </div>
                </td>

                <td>
                  <div>ĐK: <strong>{{ formatDate(item.NgayDangKy) }}</strong></div>
                  <div v-if="item.NgayMuon">Mượn: {{ formatDate(item.NgayMuon) }}</div>
                  <div v-if="item.NgayHenTra">
                    Hạn:
                    <strong :class="item.QuaHan ? 'text-danger' : 'text-success'">
                      {{ formatDate(item.NgayHenTra) }}
                    </strong>
                  </div>
                  <div v-if="item.NgayTra">Trả: {{ formatDate(item.NgayTra) }}</div>
                </td>

                <td>
                  <StatusBadge :status="item.TrangThai" :overdue="item.QuaHan" />
                  <div v-if="item.QuaHan" class="text-danger fw-semibold mt-1">
                    Trễ {{ item.SoNgayTre }} ngày ({{ Number(item.TienPhatTamTinh).toLocaleString("vi-VN") }}đ)
                  </div>
                  <div v-else-if="item.TienPhat > 0" class="text-danger fw-semibold mt-1">
                    Phạt: {{ Number(item.TienPhat).toLocaleString("vi-VN") }}đ
                  </div>
                </td>

                <td>
                  <span v-if="item.MSNV">
                    <div class="fw-medium">{{ item.TenNhanVien }}</div>
                    <div class="text-muted font-monospace" style="font-size: 0.75rem">
                      {{ item.MSNV }}
                    </div>
                  </span>
                  <span v-else class="text-muted">—</span>
                </td>

                <td class="text-end text-nowrap">
                  <template v-if="item.TrangThai === 'ChoDuyet'">
                    <button
                      type="button"
                      class="btn btn-sm btn-success me-1"
                      :disabled="busyId === item._id"
                      @click="handleApprove(item)"
                    >
                      <i class="bi bi-check2-circle me-1"></i>Duyệt
                    </button>
                    <button
                      type="button"
                      class="btn btn-sm btn-outline-danger"
                      :disabled="busyId === item._id"
                      @click="openRejectModal(item)"
                    >
                      Từ chối
                    </button>
                  </template>

                  <template v-else-if="item.TrangThai === 'DangMuon'">
                    <button
                      type="button"
                      class="btn btn-sm btn-admin-primary"
                      :disabled="busyId === item._id"
                      @click="handleReturn(item)"
                    >
                      <i class="bi bi-box-arrow-in-left me-1"></i>Xác nhận trả
                    </button>
                  </template>

                  <span v-else class="text-muted small">Hoàn tất</span>
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        <PaginationBar
          :page="pagination.page"
          :total-pages="pagination.totalPages"
          :total="pagination.total"
          @change="fetchBorrows"
        />
      </template>
    </div>

    <!-- hộp thoại modal nhập lý do từ chối phiếu mượn -->
    <div
      v-if="rejectModal.open"
      class="modal fade show d-block"
      tabindex="-1"
      style="background-color: rgba(0, 0, 0, 0.45)"
    >
      <div class="modal-dialog modal-dialog-centered">
        <div class="modal-content border-0 shadow">
          <div class="modal-header">
            <h5 class="modal-title fw-bold text-danger">Từ chối yêu cầu mượn sách</h5>
            <button type="button" class="btn-close" @click="closeRejectModal"></button>
          </div>
          <div class="modal-body">
            <p class="small text-muted mb-2">
              Phiếu của <strong>{{ rejectModal.borrow?.TenDocGia }}</strong> cho cuốn
              <strong>{{ rejectModal.borrow?.TenSach }}</strong>.
            </p>
            <label class="form-label small fw-semibold">Lý do từ chối *</label>
            <textarea
              v-model="rejectModal.reason"
              class="form-control"
              rows="3"
              placeholder="Nhập lý do rõ ràng để độc giả nắm thông tin..."
            ></textarea>
          </div>
          <div class="modal-footer">
            <button type="button" class="btn btn-light border" @click="closeRejectModal">
              Đóng
            </button>
            <button
              type="button"
              class="btn btn-danger"
              :disabled="rejectModal.submitting"
              @click="confirmReject"
            >
              Xác nhận từ chối
            </button>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>
