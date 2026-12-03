<!-- trang theo dõi phiếu mượn của độc giả: lọc theo trạng thái, hủy yêu cầu chờ duyệt và gia hạn thêm 7 ngày -->
<script setup>
import { onMounted, ref } from "vue";
import { borrowApi } from "@/services/library.service";
import { useToastStore } from "@/stores/toast";
import StatusBadge from "@/components/StatusBadge.vue";
import PaginationBar from "@/components/PaginationBar.vue";

const toastStore = useToastStore();

const activeTab = ref("all");
const loading = ref(true);
const items = ref([]);
const pagination = ref({ page: 1, limit: 10, total: 0, totalPages: 1 });
const busyId = ref("");

const tabs = [
  { key: "all", label: "Tất cả", icon: "bi-list-ul" },
  { key: "ChoDuyet", label: "Chờ duyệt", icon: "bi-hourglass-split" },
  { key: "DangMuon", label: "Đang mượn", icon: "bi-book" },
  { key: "history", label: "Lịch sử", icon: "bi-clock-history" },
];

// tải danh sách phiếu mượn của chính độc giả đang đăng nhập
async function fetchMyBorrows(page = 1) {
  loading.value = true;
  try {
    const res = await borrowApi.getMy({
      TrangThai: activeTab.value,
      page,
      limit: 10,
    });
    items.value = res.data?.items || [];
    pagination.value = res.data?.pagination || pagination.value;
  } catch (err) {
    toastStore.error(err.friendlyMessage || "Không thể tải danh sách phiếu mượn.");
  } finally {
    loading.value = false;
  }
}

function selectTab(tabKey) {
  activeTab.value = tabKey;
  fetchMyBorrows(1);
}

// độc giả hủy yêu cầu mượn đang ở trạng thái chờ duyệt
async function handleCancel(borrow) {
  if (!window.confirm(`Bạn có chắc muốn hủy yêu cầu mượn sách "${borrow.TenSach}"?`)) {
    return;
  }
  busyId.value = borrow._id;
  try {
    const res = await borrowApi.cancel(borrow._id);
    toastStore.info(res.message || "Đã hủy yêu cầu mượn sách.");
    await fetchMyBorrows(pagination.value.page);
  } catch (err) {
    toastStore.error(err.friendlyMessage || "Không thể hủy phiếu mượn.");
  } finally {
    busyId.value = "";
  }
}

// độc giả gia hạn thêm 7 ngày cho phiếu đang mượn còn hạn (tối đa 1 lần)
async function handleRenew(borrow) {
  if (!window.confirm(`Gia hạn thêm 7 ngày cho cuốn "${borrow.TenSach}"? (Mỗi phiếu chỉ gia hạn tối đa 1 lần)`)) {
    return;
  }
  busyId.value = borrow._id;
  try {
    const res = await borrowApi.renew(borrow._id);
    toastStore.success(res.message || "Gia hạn thành công thêm 7 ngày!");
    await fetchMyBorrows(pagination.value.page);
  } catch (err) {
    toastStore.error(err.friendlyMessage || "Không thể gia hạn phiếu mượn.");
  } finally {
    busyId.value = "";
  }
}

function formatDate(value) {
  if (!value) return "—";
  return new Date(value).toLocaleDateString("vi-VN");
}

onMounted(() => fetchMyBorrows(1));
</script>

<template>
  <div>
    <div class="d-flex flex-wrap justify-content-between align-items-end gap-2 mb-4">
      <div>
        <h1 class="h3 fw-bold mb-1" style="color: var(--lib-primary)">Phiếu mượn của tôi</h1>
        <p class="small text-muted mb-0">
          Theo dõi tiến trình duyệt sách, hạn trả và gia hạn trực tuyến
        </p>
      </div>
      <RouterLink to="/books" class="btn btn-sm btn-lib-primary">
        <i class="bi bi-plus-lg me-1"></i>Tìm mượn thêm sách
      </RouterLink>
    </div>

    <!-- thanh tab lọc trạng thái phiếu -->
    <ul class="nav nav-pills gap-2 mb-4">
      <li v-for="tab in tabs" :key="tab.key" class="nav-item">
        <button
          type="button"
          class="btn btn-sm rounded-pill px-3 py-2 fw-semibold"
          :class="activeTab === tab.key ? 'btn-lib-primary' : 'btn-light border'"
          @click="selectTab(tab.key)"
        >
          <i class="bi me-1" :class="tab.icon"></i>{{ tab.label }}
        </button>
      </li>
    </ul>

    <div v-if="loading" class="text-center py-5">
      <div class="spinner-border text-success" role="status"></div>
      <p class="small text-muted mt-2">Đang tải phiếu mượn...</p>
    </div>

    <div v-else-if="items.length === 0" class="lib-card p-5 text-center">
      <i class="bi bi-journal-text fs-1 text-muted d-block mb-2"></i>
      <h5 class="fw-bold">Chưa có phiếu mượn nào ở mục này</h5>
      <p class="small text-muted mb-3">Bạn có thể ghé kho sách để đăng ký mượn đầu sách yêu thích.</p>
      <RouterLink to="/books" class="btn btn-sm btn-lib-outline">Đi tới kho sách</RouterLink>
    </div>

    <template v-else>
      <div class="vstack gap-3">
        <div v-for="item in items" :key="item._id" class="lib-card p-3 p-md-4">
          <div class="row g-3 align-items-center">
            <!-- ảnh bìa nhỏ và tên sách -->
            <div class="col-md-5 d-flex gap-3 align-items-center">
              <RouterLink :to="`/books/${item.MaSach}`" class="flex-shrink-0">
                <img
                  v-if="item.HinhAnhSach"
                  :src="item.HinhAnhSach"
                  :alt="item.TenSach"
                  class="rounded-2 border"
                  style="width: 58px; height: 78px; object-fit: cover"
                />
                <div
                  v-else
                  class="rounded-2 border bg-light d-flex align-items-center justify-content-center text-muted"
                  style="width: 58px; height: 78px"
                >
                  <i class="bi bi-book fs-4"></i>
                </div>
              </RouterLink>
              <div class="min-w-0">
                <div class="small text-muted font-monospace">{{ item.MaSach }}</div>
                <RouterLink
                  :to="`/books/${item.MaSach}`"
                  class="fw-bold text-dark text-decoration-none d-block text-truncate"
                >
                  {{ item.TenSach }}
                </RouterLink>
                <div class="small text-muted text-truncate">{{ item.TacGiaSach }}</div>
              </div>
            </div>

            <!-- các mốc ngày đăng ký / mượn / hạn trả / trả -->
            <div class="col-md-4 small">
              <div><span class="text-muted">Ngày đăng ký:</span> <strong>{{ formatDate(item.NgayDangKy) }}</strong></div>
              <div v-if="item.NgayMuon">
                <span class="text-muted">Ngày mượn:</span> <strong>{{ formatDate(item.NgayMuon) }}</strong>
              </div>
              <div v-if="item.NgayHenTra">
                <span class="text-muted">Hạn trả:</span>
                <strong :class="item.QuaHan ? 'text-danger' : 'text-success'">
                  {{ formatDate(item.NgayHenTra) }}
                </strong>
                <span v-if="item.SoLanGiaHan > 0" class="badge bg-info-subtle text-info-emphasis ms-1">
                  Đã gia hạn
                </span>
              </div>
              <div v-if="item.NgayTra">
                <span class="text-muted">Ngày trả:</span> <strong>{{ formatDate(item.NgayTra) }}</strong>
              </div>
              <div v-if="item.GhiChu" class="text-muted mt-1">
                <i class="bi bi-chat-left-text me-1"></i>{{ item.GhiChu }}
              </div>
            </div>

            <!-- trạng thái, tiền phạt (nếu có) và nút thao tác -->
            <div class="col-md-3 text-md-end d-flex flex-column align-items-md-end gap-2">
              <StatusBadge :status="item.TrangThai" :overdue="item.QuaHan" />

              <div v-if="item.QuaHan" class="small text-danger fw-semibold">
                Trễ {{ item.SoNgayTre }} ngày · Phạt tạm tính:
                {{ Number(item.TienPhatTamTinh).toLocaleString("vi-VN") }}đ
              </div>
              <div v-else-if="item.TienPhat > 0" class="small text-danger fw-semibold">
                Tiền phạt: {{ Number(item.TienPhat).toLocaleString("vi-VN") }}đ
              </div>

              <!-- nút hủy phiếu khi đang chờ duyệt -->
              <button
                v-if="item.TrangThai === 'ChoDuyet'"
                type="button"
                class="btn btn-sm btn-outline-danger"
                :disabled="busyId === item._id"
                @click="handleCancel(item)"
              >
                <i class="bi bi-x-circle me-1"></i>Hủy yêu cầu
              </button>

              <!-- nút gia hạn +7 ngày khi đang mượn, chưa quá hạn và chưa gia hạn lần nào -->
              <button
                v-if="item.TrangThai === 'DangMuon' && !item.QuaHan && item.SoLanGiaHan < 1"
                type="button"
                class="btn btn-sm btn-lib-outline"
                :disabled="busyId === item._id"
                @click="handleRenew(item)"
              >
                <i class="bi bi-calendar-plus me-1"></i>Gia hạn +7 ngày
              </button>
            </div>
          </div>
        </div>
      </div>

      <PaginationBar
        :page="pagination.page"
        :total-pages="pagination.totalPages"
        :total="pagination.total"
        @change="fetchMyBorrows"
      />
    </template>
  </div>
</template>
