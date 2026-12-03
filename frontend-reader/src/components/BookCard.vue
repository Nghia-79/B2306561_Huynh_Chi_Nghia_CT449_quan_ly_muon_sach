<!-- component thẻ hiển thị 1 đầu sách theo phong cách thư viện editorial -->
<!-- hiển thị ảnh bìa, trạng thái tồn kho, nút tim yêu thích, thể loại, điểm sao và nút xem chi tiết -->
<script setup>
import { computed, ref } from "vue";
import { useRouter } from "vue-router";
import { useAuthStore } from "@/stores/auth";
import { useToastStore } from "@/stores/toast";

const props = defineProps({
  book: {
    type: Object,
    required: true,
  },
});

const emit = defineEmits(["favorite-changed"]);

const router = useRouter();
const authStore = useAuthStore();
const toastStore = useToastStore();
const liking = ref(false);

const liked = computed(() => authStore.isFavorite(props.book.MaSach));
const inStock = computed(() => Number(props.book.SoQuyen || 0) > 0);

// xử lý khi độc giả bấm nút trái tim lưu/bỏ lưu sách yêu thích
async function handleToggleFavorite() {
  if (!authStore.isLoggedIn) {
    toastStore.warning("Vui lòng đăng nhập để lưu sách vào kệ yêu thích.");
    router.push({ name: "login", query: { redirect: router.currentRoute.value.fullPath } });
    return;
  }

  liking.value = true;
  try {
    const res = await authStore.toggleFavorite(props.book.MaSach);
    toastStore.success(res.message);
    emit("favorite-changed", props.book.MaSach);
  } catch (err) {
    toastStore.error(err.friendlyMessage || "Không thể cập nhật kệ yêu thích.");
  } finally {
    liking.value = false;
  }
}

// định dạng tiền việt nam gọn đẹp
function formatPrice(value) {
  return `${Number(value || 0).toLocaleString("vi-VN")}đ`;
}
</script>

<template>
  <article class="lib-card lib-card-hover h-100 d-flex flex-column p-3">
    <!-- khung ảnh bìa sách và các nhãn nổi góc trên -->
    <div class="position-relative mb-3">
      <RouterLink :to="`/books/${book.MaSach}`" class="d-block text-decoration-none">
        <div class="book-cover-frame">
          <img
            v-if="book.HinhAnh"
            :src="book.HinhAnh"
            :alt="book.TenSach"
            loading="lazy"
          />
          <div v-else class="text-center text-muted p-3">
            <i class="bi bi-journal-bookmark fs-1 d-block mb-1"></i>
            <span class="small">{{ book.MaSach }}</span>
          </div>
        </div>
      </RouterLink>

      <!-- nhãn tồn kho góc trái trên -->
      <span
        class="badge rounded-pill position-absolute top-0 start-0 m-2 px-2 py-1 shadow-sm"
        :class="inStock ? 'text-bg-success' : 'text-bg-secondary'"
      >
        {{ inStock ? `Còn ${book.SoQuyen} quyển` : "Tạm hết" }}
      </span>

      <!-- nút trái tim yêu thích góc phải trên -->
      <button
        type="button"
        class="btn btn-sm rounded-circle position-absolute top-0 end-0 m-2 shadow-sm d-flex align-items-center justify-content-center"
        :class="liked ? 'btn-danger' : 'btn-light'"
        style="width: 34px; height: 34px"
        :disabled="liking"
        :title="liked ? 'Bỏ khỏi kệ yêu thích' : 'Lưu vào kệ yêu thích'"
        @click.prevent="handleToggleFavorite"
      >
        <i class="bi" :class="liked ? 'bi-heart-fill' : 'bi-heart'"></i>
      </button>
    </div>

    <!-- nhãn thể loại và mã sách -->
    <div class="d-flex justify-content-between align-items-center gap-2 mb-2">
      <span class="badge bg-light text-dark border fw-medium text-truncate" style="max-width: 72%">
        {{ book.TheLoai || "Tổng hợp" }}
      </span>
      <span class="small text-muted font-monospace">{{ book.MaSach }}</span>
    </div>

    <!-- tên sách và tác giả -->
    <RouterLink
      :to="`/books/${book.MaSach}`"
      class="text-decoration-none text-dark mb-1"
    >
      <h6 class="fw-bold mb-1 line-clamp-2" style="min-height: 2.5rem; line-height: 1.35">
        {{ book.TenSach }}
      </h6>
    </RouterLink>
    <p class="small text-muted mb-2 text-truncate">
      <i class="bi bi-pen me-1"></i>{{ book.NguonGocTacGia || "Chưa rõ tác giả" }}
    </p>

    <!-- điểm đánh giá trung bình và đơn giá sách -->
    <div class="mt-auto pt-2 border-top d-flex justify-content-between align-items-center">
      <div class="small text-warning-emphasis fw-semibold">
        <i class="bi bi-star-fill text-warning me-1"></i>
        <span>{{ book.DiemDanhGiaTB > 0 ? book.DiemDanhGiaTB : "Mới" }}</span>
        <span v-if="book.SoLuotDanhGia > 0" class="text-muted fw-normal">
          ({{ book.SoLuotDanhGia }})
        </span>
      </div>
      <div class="small fw-bold" style="color: var(--lib-primary)">
        {{ formatPrice(book.DonGia) }}
      </div>
    </div>

    <!-- nút xem chi tiết / đăng ký mượn -->
    <RouterLink
      :to="`/books/${book.MaSach}`"
      class="btn btn-sm w-100 mt-3"
      :class="inStock ? 'btn-lib-primary' : 'btn-outline-secondary'"
    >
      <i class="bi me-1" :class="inStock ? 'bi-book-half' : 'bi-eye'"></i>
      {{ inStock ? "Xem & Đăng ký mượn" : "Xem chi tiết" }}
    </RouterLink>
  </article>
</template>
