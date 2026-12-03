<!-- trang chủ cổng độc giả: hiển thị banner tìm kiếm nhanh, số liệu thư viện, lối tắt thể loại và kệ sách mới -->
<script setup>
import { onMounted, ref } from "vue";
import { useRouter } from "vue-router";
import { bookApi, statsApi } from "@/services/library.service";
import BookCard from "@/components/BookCard.vue";

const router = useRouter();

const keyword = ref("");
const loading = ref(true);
const summary = ref({
  totalBookTitles: 0,
  totalBookCopies: 0,
  totalPublishers: 0,
  totalCategories: 0,
  maxActiveBorrows: 3,
  borrowDays: 14,
});
const categories = ref([]);
const featuredBooks = ref([]);

// tải song song thống kê công khai, danh mục thể loại và 8 đầu sách mới nhất
async function loadHomeData() {
  loading.value = true;
  try {
    const [statsRes, catRes, booksRes] = await Promise.all([
      statsApi.getPublic(),
      bookApi.getCategories(),
      bookApi.getAll({ page: 1, limit: 8, sort: "newest" }),
    ]);

    summary.value = statsRes.data || summary.value;
    categories.value = catRes.data || [];
    featuredBooks.value = booksRes.data?.items || [];
  } catch (err) {
    console.error("Lỗi tải dữ liệu trang chủ:", err);
  } finally {
    loading.value = false;
  }
}

// chuyển sang trang kho sách kèm từ khóa người dùng vừa nhập trên thanh tìm kiếm nhanh
function handleQuickSearch() {
  const q = keyword.value.trim();
  router.push(q ? { path: "/books", query: { search: q } } : { path: "/books" });
}

onMounted(loadHomeData);
</script>

<template>
  <div>
    <!-- phần banner giới thiệu thư viện và ô tìm kiếm nhanh -->
    <section class="lib-hero p-4 p-lg-5 mb-5 shadow-sm">
      <div class="row align-items-center g-4">
        <div class="col-lg-7">
          <span
            class="badge rounded-pill px-3 py-2 mb-3 fw-semibold"
            style="background-color: rgba(200, 125, 50, 0.25); color: #f8d8a8"
          >
            <i class="bi bi-stars me-1"></i>Thư viện số trực tuyến CT449
          </span>
          <h1 class="display-6 fw-bold mb-3">
            Khám phá tri thức, đăng ký mượn sách nhanh chóng mọi lúc
          </h1>
          <p class="text-white-50 mb-4 fs-6">
            Tra cứu tồn kho theo thời gian thực, lưu kệ sách yêu thích và theo dõi hạn trả ngay trên
            tài khoản độc giả của bạn.
          </p>

          <!-- ô tìm kiếm nhanh chuyển hướng thẳng sang kho sách -->
          <form class="d-flex gap-2 bg-white p-2 rounded-3 shadow" @submit.prevent="handleQuickSearch">
            <input
              v-model="keyword"
              type="text"
              class="form-control border-0 shadow-none"
              placeholder="Tìm tên sách, tác giả, mã sách hoặc thể loại..."
            />
            <button type="submit" class="btn btn-lib-accent px-4 flex-shrink-0">
              <i class="bi bi-search me-1"></i>Tìm sách
            </button>
          </form>
        </div>

        <!-- 4 ô thống kê nhanh lấy trực tiếp từ mongodb -->
        <div class="col-lg-5">
          <div class="row g-3">
            <div class="col-6">
              <div class="p-3 rounded-4 h-100" style="background: rgba(255, 255, 255, 0.1)">
                <div class="small text-white-50 mb-1">Đầu sách hiện có</div>
                <div class="fs-2 fw-bold font-editorial">{{ summary.totalBookTitles }}</div>
              </div>
            </div>
            <div class="col-6">
              <div class="p-3 rounded-4 h-100" style="background: rgba(255, 255, 255, 0.1)">
                <div class="small text-white-50 mb-1">Quyển sẵn sàng</div>
                <div class="fs-2 fw-bold font-editorial">{{ summary.totalBookCopies }}</div>
              </div>
            </div>
            <div class="col-6">
              <div class="p-3 rounded-4 h-100" style="background: rgba(255, 255, 255, 0.1)">
                <div class="small text-white-50 mb-1">Nhà xuất bản</div>
                <div class="fs-2 fw-bold font-editorial">{{ summary.totalPublishers }}</div>
              </div>
            </div>
            <div class="col-6">
              <div class="p-3 rounded-4 h-100" style="background: rgba(255, 255, 255, 0.1)">
                <div class="small text-white-50 mb-1">Hạn mượn chuẩn</div>
                <div class="fs-2 fw-bold font-editorial">{{ summary.borrowDays }} ngày</div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>

    <!-- danh mục lối tắt theo thể loại -->
    <section v-if="categories.length" class="mb-5">
      <div class="d-flex justify-content-between align-items-center mb-3">
        <h2 class="h5 fw-bold mb-0" style="color: var(--lib-primary)">
          <i class="bi bi-tags me-2 text-warning"></i>Khám phá theo thể loại
        </h2>
        <RouterLink to="/books" class="small fw-semibold text-decoration-none" style="color: var(--lib-accent)">
          Xem tất cả <i class="bi bi-arrow-right"></i>
        </RouterLink>
      </div>
      <div class="d-flex flex-wrap gap-2">
        <RouterLink
          v-for="cat in categories"
          :key="cat"
          :to="{ path: '/books', query: { TheLoai: cat } }"
          class="category-pill"
        >
          <i class="bi bi-bookmark-fill"></i>
          <span>{{ cat }}</span>
        </RouterLink>
      </div>
    </section>

    <!-- kệ sách mới cập nhật -->
    <section class="mb-5">
      <div class="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
        <div>
          <h2 class="h4 fw-bold mb-1" style="color: var(--lib-primary)">Sách mới tại thư viện</h2>
          <p class="small text-muted mb-0">Các ấn phẩm tiêu biểu vừa được bổ sung vào kho lưu thông</p>
        </div>
        <RouterLink to="/books" class="btn btn-sm btn-lib-outline px-3">
          Khám phá kho sách <i class="bi bi-arrow-right ms-1"></i>
        </RouterLink>
      </div>

      <div v-if="loading" class="text-center py-5">
        <div class="spinner-border text-success" role="status"></div>
        <p class="small text-muted mt-2">Đang tải danh mục sách...</p>
      </div>

      <div v-else-if="featuredBooks.length === 0" class="lib-card p-5 text-center text-muted">
        <i class="bi bi-journal-x fs-1 d-block mb-2"></i>
        Chưa có đầu sách nào trong thư viện.
      </div>

      <div v-else class="row g-4">
        <div v-for="book in featuredBooks" :key="book.MaSach" class="col-sm-6 col-md-4 col-lg-3">
          <BookCard :book="book" />
        </div>
      </div>
    </section>

    <!-- dải hướng dẫn quy trình mượn sách 3 bước đơn giản -->
    <section class="lib-card p-4">
      <h2 class="h5 fw-bold mb-3 text-center" style="color: var(--lib-primary)">
        Quy trình mượn sách trực tuyến 3 bước
      </h2>
      <div class="row g-3 text-center">
        <div class="col-md-4">
          <div class="p-3 rounded-3 h-100" style="background-color: var(--lib-surface-soft)">
            <div class="fs-3 mb-2" style="color: var(--lib-accent)">
              <i class="bi bi-search"></i>
            </div>
            <h6 class="fw-bold">1. Tra cứu & Chọn sách</h6>
            <p class="small text-muted mb-0">
              Tìm theo tên sách, tác giả, thể loại hoặc nhà xuất bản và kiểm tra số quyển còn sẵn.
            </p>
          </div>
        </div>
        <div class="col-md-4">
          <div class="p-3 rounded-3 h-100" style="background-color: var(--lib-surface-soft)">
            <div class="fs-3 mb-2" style="color: var(--lib-accent)">
              <i class="bi bi-send-check"></i>
            </div>
            <h6 class="fw-bold">2. Gửi yêu cầu mượn</h6>
            <p class="small text-muted mb-0">
              Đăng nhập thẻ độc giả và gửi phiếu mượn (tối đa {{ summary.maxActiveBorrows }} phiếu cùng lúc).
            </p>
          </div>
        </div>
        <div class="col-md-4">
          <div class="p-3 rounded-3 h-100" style="background-color: var(--lib-surface-soft)">
            <div class="fs-3 mb-2" style="color: var(--lib-accent)">
              <i class="bi bi-calendar2-check"></i>
            </div>
            <h6 class="fw-bold">3. Nhận sách & Theo dõi hạn</h6>
            <p class="small text-muted mb-0">
              Sau khi thủ thư duyệt, bạn được mượn {{ summary.borrowDays }} ngày và có thể gia hạn thêm 7 ngày online.
            </p>
          </div>
        </div>
      </div>
    </section>
  </div>
</template>
