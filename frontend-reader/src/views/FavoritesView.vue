<!-- trang kệ sách yêu thích của độc giả (đọc từ mảng SachYeuThich nhúng trong docgia) -->
<script setup>
import { onMounted, ref } from "vue";
import { favoriteApi } from "@/services/library.service";
import { useToastStore } from "@/stores/toast";
import BookCard from "@/components/BookCard.vue";

const toastStore = useToastStore();

const loading = ref(true);
const books = ref([]);

// tải danh sách chi tiết các cuốn sách độc giả đã lưu yêu thích
async function loadFavorites() {
  loading.value = true;
  try {
    const res = await favoriteApi.getAll();
    books.value = res.data || [];
  } catch (err) {
    toastStore.error(err.friendlyMessage || "Không thể tải kệ sách yêu thích.");
  } finally {
    loading.value = false;
  }
}

// khi độc giả bấm bỏ tim trên thẻ sách thì gỡ ngay cuốn đó khỏi danh sách hiển thị
function handleFavoriteChanged(maSach) {
  books.value = books.value.filter((item) => item.MaSach !== maSach);
}

onMounted(loadFavorites);
</script>

<template>
  <div>
    <div class="d-flex flex-wrap justify-content-between align-items-end gap-2 mb-4">
      <div>
        <h1 class="h3 fw-bold mb-1" style="color: var(--lib-primary)">Kệ sách yêu thích</h1>
        <p class="small text-muted mb-0">
          Các đầu sách bạn đã đánh dấu để dễ dàng tra cứu và đăng ký mượn lại sau
        </p>
      </div>
      <span class="small text-muted">
        Tổng cộng <strong>{{ books.length }}</strong> đầu sách
      </span>
    </div>

    <div v-if="loading" class="text-center py-5">
      <div class="spinner-border text-success" role="status"></div>
      <p class="small text-muted mt-2">Đang tải kệ sách yêu thích...</p>
    </div>

    <div v-else-if="books.length === 0" class="lib-card p-5 text-center">
      <i class="bi bi-heart fs-1 text-muted d-block mb-2"></i>
      <h5 class="fw-bold">Kệ yêu thích của bạn đang trống</h5>
      <p class="small text-muted mb-3">
        Nhấn biểu tượng trái tim trên bất kỳ cuốn sách nào để lưu lại vào đây.
      </p>
      <RouterLink to="/books" class="btn btn-sm btn-lib-primary">Khám phá kho sách</RouterLink>
    </div>

    <div v-else class="row g-4">
      <div v-for="book in books" :key="book.MaSach" class="col-sm-6 col-md-4 col-lg-3">
        <BookCard :book="book" @favorite-changed="handleFavoriteChanged" />
      </div>
    </div>
  </div>
</template>
