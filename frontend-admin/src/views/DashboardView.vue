<!-- trang tổng quan dashboard hiển thị kpi, 2 biểu đồ chart.js, top 5 sách và cảnh báo phiếu quá hạn -->
<script setup>
import { computed, onMounted, ref } from "vue";
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  ArcElement,
  Title,
  Tooltip,
  Legend,
} from "chart.js";
import { Bar, Doughnut } from "vue-chartjs";
import { borrowApi, statsApi } from "@/services/admin.service";
import { useToastStore } from "@/stores/toast";

// đăng ký các thành phần biểu đồ cần dùng cho chart.js
ChartJS.register(CategoryScale, LinearScale, BarElement, ArcElement, Title, Tooltip, Legend);

const toastStore = useToastStore();

const loading = ref(true);
const returningId = ref("");
const overview = ref({
  kpi: {
    totalBookTitles: 0,
    totalBookCopies: 0,
    totalPublishers: 0,
    totalReaders: 0,
    pendingBorrows: 0,
    activeBorrows: 0,
    overdueBorrows: 0,
    totalFines: 0,
  },
  statusDistribution: {
    ChoDuyet: 0,
    DangMuon: 0,
    DaTra: 0,
    TuChoi: 0,
    DaHuy: 0,
  },
  monthlyBorrows: [],
  topBooks: [],
  overdueList: [],
});

// dữ liệu biểu đồ cột lượt mượn 6 tháng gần nhất
const monthlyChartData = computed(() => ({
  labels: overview.value.monthlyBorrows.map((m) => m.label),
  datasets: [
    {
      label: "Lượt đăng ký mượn",
      data: overview.value.monthlyBorrows.map((m) => m.count),
      backgroundColor: "#1b4332",
      hoverBackgroundColor: "#c87d32",
      borderRadius: 8,
      maxBarThickness: 42,
    },
  ],
}));

const monthlyChartOptions = {
  responsive: true,
  maintainAspectRatio: false,
  plugins: {
    legend: { display: false },
  },
  scales: {
    y: {
      beginAtZero: true,
      ticks: { stepSize: 1, precision: 0 },
      grid: { color: "#efeae0" },
    },
    x: {
      grid: { display: false },
    },
  },
};

// dữ liệu biểu đồ tròn tỷ lệ 5 trạng thái phiếu mượn
const statusChartData = computed(() => {
  const s = overview.value.statusDistribution;
  return {
    labels: ["Chờ duyệt", "Đang mượn", "Đã trả", "Từ chối", "Đã hủy"],
    datasets: [
      {
        data: [s.ChoDuyet, s.DangMuon, s.DaTra, s.TuChoi, s.DaHuy],
        backgroundColor: ["#e09f3e", "#2b6cb0", "#2d6a4f", "#c53030", "#8d99ae"],
        borderWidth: 2,
        borderColor: "#ffffff",
      },
    ],
  };
});

const statusChartOptions = {
  responsive: true,
  maintainAspectRatio: false,
  cutout: "62%",
  plugins: {
    legend: {
      position: "bottom",
      labels: { usePointStyle: true, padding: 14 },
    },
  },
};

// gọi api lấy toàn bộ số liệu tổng quan dashboard
async function loadOverview() {
  loading.value = true;
  try {
    const res = await statsApi.getOverview();
    overview.value = res.data;
  } catch (err) {
    toastStore.error(err.friendlyMessage || "Không thể tải dữ liệu thống kê Dashboard.");
  } finally {
    loading.value = false;
  }
}

// cho phép thủ thư xác nhận trả sách nhanh ngay trên bảng cảnh báo quá hạn
async function handleQuickReturn(item) {
  const fineStr = Number(item.TienPhatTamTinh || 0).toLocaleString("vi-VN");
  if (
    !window.confirm(
      `Xác nhận độc giả ${item.TenDocGia} đã trả sách "${item.TenSach}"?\nTiền phạt trễ ${item.SoNgayTre} ngày: ${fineStr}đ.`
    )
  ) {
    return;
  }

  returningId.value = item._id;
  try {
    const res = await borrowApi.markReturned(item._id);
    toastStore.success(res.message);
    await loadOverview();
  } catch (err) {
    toastStore.error(err.friendlyMessage || "Không thể xác nhận trả sách.");
  } finally {
    returningId.value = "";
  }
}

function formatDate(value) {
  if (!value) return "—";
  return new Date(value).toLocaleDateString("vi-VN");
}

onMounted(loadOverview);
</script>

<template>
  <div>
    <div v-if="loading" class="text-center py-5">
      <div class="spinner-border text-success" role="status"></div>
      <p class="small text-muted mt-2">Đang tổng hợp số liệu thư viện...</p>
    </div>

    <template v-else>
      <!-- hàng 1: 4 thẻ kpi tổng quan -->
      <div class="row g-3 mb-4">
        <div class="col-sm-6 col-xl-3">
          <div class="admin-card p-3 h-100 d-flex justify-content-between align-items-center">
            <div>
              <div class="small text-muted">Kho sách</div>
              <div class="fs-3 fw-bold font-editorial" style="color: var(--admin-primary)">
                {{ overview.kpi.totalBookTitles }}
              </div>
              <div class="small text-muted">
                {{ overview.kpi.totalBookCopies }} quyển sẵn sàng
              </div>
            </div>
            <div class="kpi-icon-box" style="background: #e8f3ee; color: #1b4332">
              <i class="bi bi-book-half"></i>
            </div>
          </div>
        </div>

        <div class="col-sm-6 col-xl-3">
          <div class="admin-card p-3 h-100 d-flex justify-content-between align-items-center">
            <div>
              <div class="small text-muted">Chờ duyệt / Đang mượn</div>
              <div class="fs-3 fw-bold font-editorial text-primary">
                {{ overview.kpi.pendingBorrows }} / {{ overview.kpi.activeBorrows }}
              </div>
              <div class="small text-muted">Phiếu đang lưu thông</div>
            </div>
            <div class="kpi-icon-box bg-primary-subtle text-primary">
              <i class="bi bi-journal-check"></i>
            </div>
          </div>
        </div>

        <div class="col-sm-6 col-xl-3">
          <div class="admin-card p-3 h-100 d-flex justify-content-between align-items-center">
            <div>
              <div class="small text-muted">Phiếu quá hạn</div>
              <div
                class="fs-3 fw-bold font-editorial"
                :class="overview.kpi.overdueBorrows > 0 ? 'text-danger' : 'text-success'"
              >
                {{ overview.kpi.overdueBorrows }}
              </div>
              <div class="small text-muted">
                Tổng phạt đã thu: {{ Number(overview.kpi.totalFines).toLocaleString("vi-VN") }}đ
              </div>
            </div>
            <div class="kpi-icon-box bg-danger-subtle text-danger">
              <i class="bi bi-exclamation-octagon"></i>
            </div>
          </div>
        </div>

        <div class="col-sm-6 col-xl-3">
          <div class="admin-card p-3 h-100 d-flex justify-content-between align-items-center">
            <div>
              <div class="small text-muted">Độc giả & Đối tác</div>
              <div class="fs-3 fw-bold font-editorial" style="color: var(--admin-accent)">
                {{ overview.kpi.totalReaders }}
              </div>
              <div class="small text-muted">
                {{ overview.kpi.totalPublishers }} nhà xuất bản
              </div>
            </div>
            <div class="kpi-icon-box" style="background: #fbf0e3; color: #c87d32">
              <i class="bi bi-people-fill"></i>
            </div>
          </div>
        </div>
      </div>

      <!-- hàng 2: biểu đồ cột 6 tháng và biểu đồ tròn phân bố trạng thái -->
      <div class="row g-4 mb-4">
        <div class="col-lg-7">
          <div class="admin-card p-4 h-100">
            <div class="d-flex justify-content-between align-items-center mb-3">
              <div>
                <h2 class="h6 fw-bold mb-0" style="color: var(--admin-primary)">
                  Lượt đăng ký mượn 6 tháng gần nhất
                </h2>
                <small class="text-muted">Thống kê theo tháng từ collection theodoimuonsach</small>
              </div>
              <button type="button" class="btn btn-sm btn-light border" @click="loadOverview">
                <i class="bi bi-arrow-clockwise"></i>
              </button>
            </div>
            <div style="height: 270px">
              <Bar :data="monthlyChartData" :options="monthlyChartOptions" />
            </div>
          </div>
        </div>

        <div class="col-lg-5">
          <div class="admin-card p-4 h-100">
            <h2 class="h6 fw-bold mb-1" style="color: var(--admin-primary)">
              Phân bố trạng thái phiếu mượn
            </h2>
            <small class="text-muted d-block mb-3">Tỷ lệ toàn bộ giao dịch trong hệ thống</small>
            <div style="height: 270px">
              <Doughnut :data="statusChartData" :options="statusChartOptions" />
            </div>
          </div>
        </div>
      </div>

      <!-- hàng 3: top 5 sách hot và danh sách phiếu quá hạn cần xử lý ngay -->
      <div class="row g-4">
        <div class="col-lg-5">
          <div class="admin-card p-4 h-100">
            <h2 class="h6 fw-bold mb-3" style="color: var(--admin-primary)">
              <i class="bi bi-trophy me-2 text-warning"></i>Top 5 đầu sách được mượn nhiều
            </h2>

            <div v-if="!overview.topBooks.length" class="small text-muted text-center py-4">
              Chưa có dữ liệu lượt mượn.
            </div>

            <div v-else class="vstack gap-3">
              <div
                v-for="(book, idx) in overview.topBooks"
                :key="book.MaSach"
                class="d-flex align-items-center gap-3 pb-2 border-bottom"
              >
                <span
                  class="badge rounded-circle d-inline-flex align-items-center justify-content-center fw-bold"
                  :class="idx === 0 ? 'text-bg-warning' : 'bg-light text-dark border'"
                  style="width: 28px; height: 28px"
                >
                  {{ idx + 1 }}
                </span>
                <img
                  v-if="book.HinhAnh"
                  :src="book.HinhAnh"
                  :alt="book.TenSach"
                  class="rounded border"
                  style="width: 38px; height: 52px; object-fit: cover"
                />
                <div class="flex-grow-1 min-w-0">
                  <div class="small fw-bold text-truncate">{{ book.TenSach }}</div>
                  <div class="small text-muted text-truncate">{{ book.NguonGocTacGia }}</div>
                </div>
                <div class="text-end flex-shrink-0">
                  <div class="badge text-bg-success">{{ book.SoLuotMuon }} lượt</div>
                  <div class="small text-muted" style="font-size: 0.72rem">
                    Kho: {{ book.SoQuyen }}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div class="col-lg-7">
          <div class="admin-card p-4 h-100">
            <div class="d-flex justify-content-between align-items-center mb-3">
              <h2 class="h6 fw-bold mb-0 text-danger">
                <i class="bi bi-alarm me-2"></i>Phiếu quá hạn cần nhắc trả
              </h2>
              <RouterLink
                to="/borrows?overdueOnly=true"
                class="small fw-semibold text-decoration-none"
                style="color: var(--admin-accent)"
              >
                Xem tất cả <i class="bi bi-arrow-right"></i>
              </RouterLink>
            </div>

            <div v-if="!overview.overdueList.length" class="text-center text-success py-4 small">
              <i class="bi bi-check-circle fs-2 d-block mb-1"></i>
              Tuyệt vời! Hiện không có phiếu mượn nào bị quá hạn.
            </div>

            <div v-else class="table-responsive">
              <table class="table table-sm admin-table mb-0 small">
                <thead>
                  <tr>
                    <th>Độc giả</th>
                    <th>Đầu sách</th>
                    <th>Hạn trả</th>
                    <th>Phạt tạm tính</th>
                    <th class="text-end">Xử lý</th>
                  </tr>
                </thead>
                <tbody>
                  <tr v-for="item in overview.overdueList" :key="item._id">
                    <td>
                      <div class="fw-semibold">{{ item.TenDocGia }}</div>
                      <div class="text-muted font-monospace" style="font-size: 0.75rem">
                        {{ item.DienThoaiDocGia }}
                      </div>
                    </td>
                    <td>
                      <div class="fw-medium">{{ item.TenSach }}</div>
                      <div class="text-muted font-monospace" style="font-size: 0.75rem">
                        {{ item.MaSach }}
                      </div>
                    </td>
                    <td>
                      <div class="text-danger fw-semibold">{{ formatDate(item.NgayHenTra) }}</div>
                      <div class="text-danger" style="font-size: 0.75rem">
                        Trễ {{ item.SoNgayTre }} ngày
                      </div>
                    </td>
                    <td class="fw-bold text-danger">
                      {{ Number(item.TienPhatTamTinh).toLocaleString("vi-VN") }}đ
                    </td>
                    <td class="text-end">
                      <button
                        type="button"
                        class="btn btn-sm btn-outline-success"
                        :disabled="returningId === item._id"
                        @click="handleQuickReturn(item)"
                      >
                        Đã trả
                      </button>
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </template>
  </div>
</template>
