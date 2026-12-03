<!-- trang chi tiết đầu sách: xem đầy đủ thông tin, đăng ký mượn trực tuyến, lưu yêu thích và đánh giá sao -->
<script setup>
import { computed, onMounted, reactive, ref } from "vue";
import { useRoute, useRouter } from "vue-router";
import { bookApi, borrowApi } from "@/services/library.service";
import { useAuthStore } from "@/stores/auth";
import { useToastStore } from "@/stores/toast";

const route = useRoute();
const router = useRouter();
const authStore = useAuthStore();
const toastStore = useToastStore();

const loading = ref(true);
const book = ref(null);
const borrowNote = ref("");
const borrowing = ref(false);
const liking = ref(false);

// form gửi/cập nhật đánh giá nhúng trong tài liệu sách
const reviewForm = reactive({
  SoSao: 5,
  BinhLuan: "",
});
const submittingReview = ref(false);

const inStock = computed(() => Number(book.value?.SoQuyen || 0) > 0);
const isLiked = computed(() =>
  book.value ? authStore.isFavorite(book.value.MaSach) : false
);

// tải chi tiết đầu sách từ backend và điền sẵn đánh giá cũ nếu độc giả đã từng đánh giá
async function loadBookDetail() {
  loading.value = true;
  try {
    const res = await bookApi.getByCode(route.params.maSach);
    book.value = res.data;

    // nếu độc giả đang đăng nhập đã từng đánh giá sách này thì nạp sẵn lên form để sửa
    if (authStore.user?.MaDocGia && Array.isArray(book.value?.DanhGia)) {
      const mine = book.value.DanhGia.find(
        (item) => item.MaDocGia === authStore.user.MaDocGia
      );
      if (mine) {
        reviewForm.SoSao = mine.SoSao;
        reviewForm.BinhLuan = mine.BinhLuan || "";
      }
    }
  } catch (err) {
    toastStore.error(err.friendlyMessage || "Không tìm thấy thông tin sách.");
    router.replace("/books");
  } finally {
    loading.value = false;
  }
}

// gửi yêu cầu đăng ký mượn sách trực tuyến
async function handleBorrow() {
  if (!authStore.isLoggedIn) {
    toastStore.warning("Vui lòng đăng nhập thẻ độc giả để đăng ký mượn sách.");
    router.push({ name: "login", query: { redirect: route.fullPath } });
    return;
  }

  borrowing.value = true;
  try {
    const res = await borrowApi.create({
      MaSach: book.value.MaSach,
      GhiChu: borrowNote.value.trim(),
    });
    toastStore.success(res.message || "Gửi yêu cầu mượn sách thành công!");
    borrowNote.value = "";
    router.push("/my-borrows");
  } catch (err) {
    toastStore.error(err.friendlyMessage || "Không thể gửi yêu cầu mượn sách.");
  } finally {
    borrowing.value = false;
  }
}

// bật/tắt lưu sách vào kệ yêu thích
async function handleToggleFavorite() {
  if (!authStore.isLoggedIn) {
    toastStore.warning("Vui lòng đăng nhập để lưu sách yêu thích.");
    router.push({ name: "login", query: { redirect: route.fullPath } });
    return;
  }

  liking.value = true;
  try {
    const res = await authStore.toggleFavorite(book.value.MaSach);
    toastStore.success(res.message);
  } catch (err) {
    toastStore.error(err.friendlyMessage || "Không thể cập nhật kệ yêu thích.");
  } finally {
    liking.value = false;
  }
}

// gửi mới hoặc cập nhật đánh giá sao + bình luận của độc giả
async function handleSubmitReview() {
  if (!authStore.isLoggedIn) {
    toastStore.warning("Vui lòng đăng nhập để đánh giá sách.");
    router.push({ name: "login", query: { redirect: route.fullPath } });
    return;
  }

  submittingReview.value = true;
  try {
    const res = await bookApi.upsertReview(book.value.MaSach, {
      SoSao: reviewForm.SoSao,
      BinhLuan: reviewForm.BinhLuan.trim(),
    });
    book.value = res.data;
    toastStore.success(res.message || "Đã lưu đánh giá của bạn.");
  } catch (err) {
    toastStore.error(err.friendlyMessage || "Không thể gửi đánh giá.");
  } finally {
    submittingReview.value = false;
  }
}

// xóa đánh giá của chính độc giả đang đăng nhập
async function handleDeleteMyReview(maDocGia) {
  try {
    const res = await bookApi.deleteReview(book.value.MaSach, maDocGia);
    book.value = res.data;
    reviewForm.SoSao = 5;
    reviewForm.BinhLuan = "";
    toastStore.info("Đã xóa đánh giá của bạn.");
  } catch (err) {
    toastStore.error(err.friendlyMessage || "Không thể xóa đánh giá.");
  }
}

function formatDate(value) {
  if (!value) return "";
  return new Date(value).toLocaleDateString("vi-VN");
}

onMounted(loadBookDetail);
</script>

<template>
  <div>
    <!-- đường dẫn quay lại kho sách -->
    <nav aria-label="breadcrumb" class="mb-3">
      <ol class="breadcrumb small mb-0">
        <li class="breadcrumb-item">
          <RouterLink to="/" class="text-decoration-none">Trang chủ</RouterLink>
        </li>
        <li class="breadcrumb-item">
          <RouterLink to="/books" class="text-decoration-none">Kho sách</RouterLink>
        </li>
        <li class="breadcrumb-item active text-truncate" style="max-width: 280px">
          {{ book?.TenSach || "Chi tiết sách" }}
        </li>
      </ol>
    </nav>

    <div v-if="loading" class="text-center py-5">
      <div class="spinner-border text-success" role="status"></div>
      <p class="small text-muted mt-2">Đang tải chi tiết đầu sách...</p>
    </div>

    <template v-else-if="book">
      <!-- khung thông tin chính và form đăng ký mượn -->
      <section class="lib-card p-4 mb-4">
        <div class="row g-4">
          <div class="col-md-4 col-lg-3">
            <div class="book-cover-frame shadow-sm">
              <img v-if="book.HinhAnh" :src="book.HinhAnh" :alt="book.TenSach" />
              <div v-else class="text-center text-muted p-4">
                <i class="bi bi-journal-bookmark fs-1 d-block"></i>
                <span>{{ book.MaSach }}</span>
              </div>
            </div>
          </div>

          <div class="col-md-8 col-lg-9 d-flex flex-column">
            <div class="d-flex flex-wrap align-items-center gap-2 mb-2">
              <span class="category-pill">{{ book.TheLoai }}</span>
              <span class="badge bg-light text-dark border font-monospace">{{ book.MaSach }}</span>
              <span
                class="badge rounded-pill"
                :class="inStock ? 'text-bg-success' : 'text-bg-secondary'"
              >
                {{ inStock ? `Còn ${book.SoQuyen} quyển trong kho` : "Tạm hết sách" }}
              </span>
            </div>

            <h1 class="h3 fw-bold mb-2" style="color: var(--lib-primary)">{{ book.TenSach }}</h1>

            <!-- điểm đánh giá tổng hợp -->
            <div class="d-flex align-items-center gap-2 mb-3 small">
              <span class="text-warning">
                <i
                  v-for="star in 5"
                  :key="star"
                  class="bi me-1"
                  :class="star <= Math.round(book.DiemDanhGiaTB) ? 'bi-star-fill' : 'bi-star'"
                ></i>
              </span>
              <strong>{{ book.DiemDanhGiaTB > 0 ? `${book.DiemDanhGiaTB} / 5` : "Chưa có đánh giá" }}</strong>
              <span class="text-muted">({{ book.SoLuotDanhGia }} lượt nhận xét)</span>
            </div>

            <!-- bảng thông tin xuất bản gọn gàng -->
            <div class="row g-2 small mb-3 p-3 rounded-3" style="background-color: var(--lib-surface-soft)">
              <div class="col-sm-6">
                <span class="text-muted">Tác giả / Nguồn gốc:</span>
                <strong class="ms-1">{{ book.NguonGocTacGia || "Chưa rõ" }}</strong>
              </div>
              <div class="col-sm-6">
                <span class="text-muted">Nhà xuất bản:</span>
                <strong class="ms-1">{{ book.TenNXB || book.MaNXB }}</strong>
              </div>
              <div class="col-sm-6">
                <span class="text-muted">Năm xuất bản:</span>
                <strong class="ms-1">{{ book.NamXuatBan }}</strong>
              </div>
              <div class="col-sm-6">
                <span class="text-muted">Đơn giá tham khảo:</span>
                <strong class="ms-1" style="color: var(--lib-primary)">
                  {{ Number(book.DonGia || 0).toLocaleString("vi-VN") }}đ
                </strong>
              </div>
            </div>

            <p class="text-secondary mb-4" style="line-height: 1.7">
              {{ book.MoTa || "Chưa có mô tả tóm tắt cho đầu sách này." }}
            </p>

            <!-- khu vực gửi phiếu đăng ký mượn sách -->
            <div class="mt-auto pt-3 border-top">
              <div class="row g-2 align-items-end">
                <div class="col-md-6">
                  <label class="form-label small fw-semibold mb-1">
                    Ghi chú cho thủ thư (tùy chọn)
                  </label>
                  <input
                    v-model="borrowNote"
                    type="text"
                    class="form-control"
                    maxlength="300"
                    placeholder="Ví dụ: Em hẹn chiều nay ghé quầy nhận sách..."
                    :disabled="!inStock || borrowing"
                  />
                </div>
                <div class="col-md-6 d-flex flex-wrap gap-2">
                  <button
                    type="button"
                    class="btn btn-lib-primary flex-grow-1 py-2"
                    :disabled="!inStock || borrowing"
                    @click="handleBorrow"
                  >
                    <span v-if="borrowing" class="spinner-border spinner-border-sm me-2"></span>
                    <i v-else class="bi bi-journal-plus me-1"></i>
                    {{ inStock ? "Đăng ký mượn sách" : "Tạm hết trong kho" }}
                  </button>

                  <button
                    type="button"
                    class="btn py-2 px-3"
                    :class="isLiked ? 'btn-danger' : 'btn-outline-danger'"
                    :disabled="liking"
                    @click="handleToggleFavorite"
                  >
                    <i class="bi" :class="isLiked ? 'bi-heart-fill' : 'bi-heart'"></i>
                  </button>
                </div>
              </div>
              <div class="small text-muted mt-2">
                <i class="bi bi-info-circle me-1"></i>
                Hạn mượn chuẩn 14 ngày tính từ lúc thủ thư duyệt bàn giao sách. Mỗi độc giả giữ tối đa 3 phiếu đang hoạt động.
              </div>
            </div>
          </div>
        </div>
      </section>

      <!-- khu vực đánh giá & nhận xét nhúng trong sách -->
      <section class="lib-card p-4">
        <h2 class="h5 fw-bold mb-3" style="color: var(--lib-primary)">
          <i class="bi bi-chat-square-quote me-2 text-warning"></i>Đánh giá từ độc giả ({{ book.SoLuotDanhGia }})
        </h2>

        <!-- form viết đánh giá -->
        <div class="p-3 rounded-3 mb-4" style="background-color: var(--lib-surface-soft)">
          <template v-if="authStore.isLoggedIn">
            <form @submit.prevent="handleSubmitReview">
              <div class="mb-2">
                <label class="form-label small fw-semibold d-block mb-1">Đánh giá của bạn</label>
                <div class="d-inline-flex gap-1">
                  <button
                    v-for="star in 5"
                    :key="star"
                    type="button"
                    class="btn btn-sm p-1 border-0"
                    @click="reviewForm.SoSao = star"
                  >
                    <i
                      class="bi fs-4"
                      :class="star <= reviewForm.SoSao ? 'bi-star-fill text-warning' : 'bi-star text-muted'"
                    ></i>
                  </button>
                </div>
              </div>

              <div class="mb-3">
                <textarea
                  v-model="reviewForm.BinhLuan"
                  class="form-control"
                  rows="2"
                  maxlength="500"
                  placeholder="Chia sẻ cảm nhận của bạn về nội dung cuốn sách này..."
                ></textarea>
              </div>

              <button type="submit" class="btn btn-sm btn-lib-accent px-3" :disabled="submittingReview">
                <span v-if="submittingReview" class="spinner-border spinner-border-sm me-1"></span>
                Gửi đánh giá
              </button>
            </form>
          </template>
          <div v-else class="d-flex flex-wrap justify-content-between align-items-center gap-2">
            <span class="small text-muted">Đăng nhập thẻ độc giả để chấm sao và viết nhận xét cho đầu sách này.</span>
            <RouterLink
              :to="{ name: 'login', query: { redirect: route.fullPath } }"
              class="btn btn-sm btn-lib-outline"
            >
              Đăng nhập ngay
            </RouterLink>
          </div>
        </div>

        <!-- danh sách nhận xét hiện có -->
        <div v-if="!book.DanhGia?.length" class="text-center text-muted py-4 small">
          Chưa có nhận xét nào. Hãy là người đầu tiên chia sẻ cảm nhận về cuốn sách này!
        </div>

        <div v-else class="vstack gap-3">
          <div
            v-for="rv in book.DanhGia"
            :key="rv.MaDocGia"
            class="p-3 border rounded-3 bg-white"
          >
            <div class="d-flex justify-content-between align-items-start gap-2">
              <div>
                <div class="fw-semibold">{{ rv.TenDocGia }}</div>
                <div class="small text-warning">
                  <i
                    v-for="star in 5"
                    :key="star"
                    class="bi me-1"
                    :class="star <= rv.SoSao ? 'bi-star-fill' : 'bi-star'"
                  ></i>
                  <span class="text-muted ms-1">{{ formatDate(rv.NgayCapNhat || rv.NgayTao) }}</span>
                </div>
              </div>
              <button
                v-if="authStore.user?.MaDocGia === rv.MaDocGia"
                type="button"
                class="btn btn-sm btn-outline-danger"
                title="Xóa đánh giá của bạn"
                @click="handleDeleteMyReview(rv.MaDocGia)"
              >
                <i class="bi bi-trash"></i>
              </button>
            </div>
            <p v-if="rv.BinhLuan" class="small text-secondary mb-0 mt-2">
              {{ rv.BinhLuan }}
            </p>
          </div>
        </div>
      </section>
    </template>
  </div>
</template>
