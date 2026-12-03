<!-- trang danh mục kho sách đầy đủ kèm bộ lọc thể loại, nhà xuất bản, tồn kho, sắp xếp và phân trang -->
<script setup>
import { onMounted, reactive, ref, watch } from "vue";
import { useRoute, useRouter } from "vue-router";
import { bookApi, publisherApi } from "@/services/library.service";
import BookCard from "@/components/BookCard.vue";
import PaginationBar from "@/components/PaginationBar.vue";

const route = useRoute();
const router = useRouter();

const loading = ref(true);
const books = ref([]);
const categories = ref([]);
const publishers = ref([]);
const pagination = ref({ page: 1, limit: 9, total: 0, totalPages: 1 });

// trạng thái bộ lọc đồng bộ với query trên url
const filters = reactive({
  search: "",
  TheLoai: "",
  MaNXB: "",
  inStock: false,
  sort: "newest",
  page: 1,
});

// đọc tham số lọc từ url (ví dụ khi người dùng bấm từ khóa hoặc thể loại từ trang chủ)
function syncFiltersFromRoute() {
  filters.search = String(route.query.search || "");
  filters.TheLoai = String(route.query.TheLoai || "");
  filters.MaNXB = String(route.query.MaNXB || "");
  filters.inStock = route.query.inStock === "true";
  filters.sort = String(route.query.sort || "newest");
  filters.page = Math.max(1, Number(route.query.page) || 1);
}

// đẩy trạng thái lọc lên url để giữ được bộ lọc khi tải lại trang
function pushQueryToRoute() {
  const query = {};
  if (filters.search.trim()) query.search = filters.search.trim();
  if (filters.TheLoai) query.TheLoai = filters.TheLoai;
  if (filters.MaNXB) query.MaNXB = filters.MaNXB;
  if (filters.inStock) query.inStock = "true";
  if (filters.sort !== "newest") query.sort = filters.sort;
  if (filters.page > 1) query.page = String(filters.page);
  router.replace({ path: "/books", query });
}

// gọi api lấy danh sách sách theo bộ lọc hiện tại
async function fetchBooks() {
  loading.value = true;
  try {
    const params = {
      page: filters.page,
      limit: 9,
      sort: filters.sort,
    };
    if (filters.search.trim()) params.search = filters.search.trim();
    if (filters.TheLoai) params.TheLoai = filters.TheLoai;
    if (filters.MaNXB) params.MaNXB = filters.MaNXB;
    if (filters.inStock) params.inStock = "true";

    const res = await bookApi.getAll(params);
    books.value = res.data?.items || [];
    pagination.value = res.data?.pagination || pagination.value;
  } catch (err) {
    console.error("Lỗi tải danh sách sách:", err);
  } finally {
    loading.value = false;
  }
}

// áp dụng lọc và quay về trang 1
function applyFilters() {
  filters.page = 1;
  pushQueryToRoute();
  fetchBooks();
}

// xóa toàn bộ điều kiện lọc về mặc định
function resetFilters() {
  filters.search = "";
  filters.TheLoai = "";
  filters.MaNXB = "";
  filters.inStock = false;
  filters.sort = "newest";
  filters.page = 1;
  pushQueryToRoute();
  fetchBooks();
}

// đổi trang khi bấm thanh phân trang
function handlePageChange(newPage) {
  filters.page = newPage;
  pushQueryToRoute();
  fetchBooks();
  window.scrollTo({ top: 0, behavior: "smooth" });
}

// tải danh sách thể loại và nhà xuất bản cho dropdown lọc
async function loadMetadata() {
  try {
    const [catRes, pubRes] = await Promise.all([
      bookApi.getCategories(),
      publisherApi.getAll(),
    ]);
    categories.value = catRes.data || [];
    publishers.value = pubRes.data || [];
  } catch (_) {}
}

onMounted(async () => {
  syncFiltersFromRoute();
  await Promise.all([loadMetadata(), fetchBooks()]);
});

// lắng nghe nếu url thay đổi từ thanh điều hướng
watch(
  () => route.query,
  () => {
    syncFiltersFromRoute();
    fetchBooks();
  }
);
</script>

<template>
  <div>
    <!-- tiêu đề trang kho sách -->
    <div class="d-flex flex-wrap justify-content-between align-items-end gap-2 mb-4">
      <div>
        <h1 class="h3 fw-bold mb-1" style="color: var(--lib-primary)">Kho sách thư viện</h1>
        <p class="small text-muted mb-0">
          Tìm kiếm và lọc toàn bộ đầu sách đang lưu thông tại thư viện
        </p>
      </div>
      <div class="small text-muted">
        Hiển thị <strong>{{ books.length }}</strong> / {{ pagination.total }} đầu sách
      </div>
    </div>

    <div class="row g-4">
      <!-- cột bộ lọc bên trái -->
      <aside class="col-lg-3">
        <div class="lib-card p-3 sticky-top" style="top: 84px">
          <div class="d-flex justify-content-between align-items-center mb-3">
            <h6 class="fw-bold mb-0" style="color: var(--lib-primary)">
              <i class="bi bi-funnel me-1"></i>Bộ lọc tìm kiếm
            </h6>
            <button
              type="button"
              class="btn btn-link btn-sm p-0 text-decoration-none"
              style="color: var(--lib-accent)"
              @click="resetFilters"
            >
              Đặt lại
            </button>
          </div>

          <form @submit.prevent="applyFilters">
            <div class="mb-3">
              <label class="form-label small fw-semibold">Từ khóa</label>
              <div class="input-group input-group-sm">
                <input
                  v-model="filters.search"
                  type="text"
                  class="form-control"
                  placeholder="Tên sách, tác giả, mã..."
                />
                <button class="btn btn-lib-primary" type="submit">
                  <i class="bi bi-search"></i>
                </button>
              </div>
            </div>

            <div class="mb-3">
              <label class="form-label small fw-semibold">Thể loại</label>
              <select v-model="filters.TheLoai" class="form-select form-select-sm" @change="applyFilters">
                <option value="">Tất cả thể loại</option>
                <option v-for="cat in categories" :key="cat" :value="cat">
                  {{ cat }}
                </option>
              </select>
            </div>

            <div class="mb-3">
              <label class="form-label small fw-semibold">Nhà xuất bản</label>
              <select v-model="filters.MaNXB" class="form-select form-select-sm" @change="applyFilters">
                <option value="">Tất cả nhà xuất bản</option>
                <option v-for="pub in publishers" :key="pub.MaNXB" :value="pub.MaNXB">
                  {{ pub.TenNXB }}
                </option>
              </select>
            </div>

            <div class="mb-3">
              <label class="form-label small fw-semibold">Sắp xếp theo</label>
              <select v-model="filters.sort" class="form-select form-select-sm" @change="applyFilters">
                <option value="newest">Mới nhất</option>
                <option value="title_asc">Tên sách A → Z</option>
                <option value="price_asc">Đơn giá thấp → cao</option>
                <option value="price_desc">Đơn giá cao → thấp</option>
                <option value="stock_desc">Số lượng còn nhiều</option>
              </select>
            </div>

            <div class="form-check mb-3">
              <input
                id="inStockCheck"
                v-model="filters.inStock"
                class="form-check-input"
                type="checkbox"
                @change="applyFilters"
              />
              <label class="form-check-label small" for="inStockCheck">
                Chỉ hiện sách còn trong kho
              </label>
            </div>

            <button type="submit" class="btn btn-sm btn-lib-primary w-100">
              Áp dụng bộ lọc
            </button>
          </form>
        </div>
      </aside>

      <!-- lưới hiển thị danh sách sách bên phải -->
      <div class="col-lg-9">
        <div v-if="loading" class="text-center py-5">
          <div class="spinner-border text-success" role="status"></div>
          <p class="small text-muted mt-2">Đang tìm kiếm sách phù hợp...</p>
        </div>

        <div v-else-if="books.length === 0" class="lib-card p-5 text-center">
          <i class="bi bi-journal-x fs-1 text-muted d-block mb-2"></i>
          <h5 class="fw-bold">Không tìm thấy cuốn sách nào</h5>
          <p class="small text-muted mb-3">
            Thử đổi từ khóa khác hoặc bấm đặt lại bộ lọc để xem toàn bộ kho sách.
          </p>
          <button type="button" class="btn btn-sm btn-lib-outline" @click="resetFilters">
            Xem tất cả sách
          </button>
        </div>

        <template v-else>
          <div class="row g-4">
            <div v-for="book in books" :key="book.MaSach" class="col-sm-6 col-xl-4">
              <BookCard :book="book" />
            </div>
          </div>

          <PaginationBar
            :page="pagination.page"
            :total-pages="pagination.totalPages"
            :total="pagination.total"
            @change="handlePageChange"
          />
        </template>
      </div>
    </div>
  </div>
</template>
