<!-- khung giao diện chung của cổng độc giả gồm thanh điều hướng phía trên, nội dung trang và chân trang thư viện -->
<script setup>
import { useRouter } from "vue-router";
import { useAuthStore } from "@/stores/auth";
import { useToastStore } from "@/stores/toast";

const router = useRouter();
const authStore = useAuthStore();
const toastStore = useToastStore();

// đăng xuất độc giả và quay về trang chủ
function handleLogout() {
  authStore.logout();
  toastStore.info("Bạn đã đăng xuất khỏi hệ thống.");
  router.push("/");
}
</script>

<template>
  <div class="d-flex flex-column min-vh-100">
    <!-- thanh điều hướng chính cố định ở đầu trang -->
    <header class="sticky-top bg-white border-bottom" style="border-color: var(--lib-border) !important">
      <nav class="navbar navbar-expand-lg py-2">
        <div class="container">
          <!-- logo thương hiệu thư viện -->
          <RouterLink to="/" class="navbar-brand d-flex align-items-center gap-2 text-decoration-none">
            <span
              class="d-inline-flex align-items-center justify-content-center rounded-3 text-white"
              style="width: 38px; height: 38px; background-color: var(--lib-primary)"
            >
              <i class="bi bi-book-half fs-5"></i>
            </span>
            <div class="lh-1">
              <div class="font-editorial fw-bold fs-6" style="color: var(--lib-primary)">
                Thư Viện CT449
              </div>
              <small class="text-muted" style="font-size: 0.72rem">Cổng Độc Giả</small>
            </div>
          </RouterLink>

          <button
            class="navbar-toggler"
            type="button"
            data-bs-toggle="collapse"
            data-bs-target="#readerNavbar"
            aria-controls="readerNavbar"
            aria-expanded="false"
            aria-label="Mở menu"
          >
            <span class="navbar-toggler-icon"></span>
          </button>

          <div id="readerNavbar" class="collapse navbar-collapse">
            <!-- các liên kết điều hướng chính -->
            <ul class="navbar-nav me-auto ms-lg-4 gap-lg-1">
              <li class="nav-item">
                <RouterLink to="/" class="nav-link fw-medium" exact-active-class="active fw-bold text-success">
                  <i class="bi bi-house-door me-1"></i>Trang chủ
                </RouterLink>
              </li>
              <li class="nav-item">
                <RouterLink to="/books" class="nav-link fw-medium" active-class="active fw-bold text-success">
                  <i class="bi bi-collection me-1"></i>Kho sách
                </RouterLink>
              </li>
              <li v-if="authStore.isLoggedIn" class="nav-item">
                <RouterLink to="/my-borrows" class="nav-link fw-medium" active-class="active fw-bold text-success">
                  <i class="bi bi-journal-check me-1"></i>Phiếu mượn
                </RouterLink>
              </li>
              <li v-if="authStore.isLoggedIn" class="nav-item">
                <RouterLink to="/favorites" class="nav-link fw-medium d-inline-flex align-items-center gap-1" active-class="active fw-bold text-success">
                  <i class="bi bi-heart me-1"></i>Yêu thích
                  <span
                    v-if="authStore.favoriteCodes.length > 0"
                    class="badge rounded-pill text-bg-danger"
                    style="font-size: 0.7rem"
                  >
                    {{ authStore.favoriteCodes.length }}
                  </span>
                </RouterLink>
              </li>
            </ul>

            <!-- khu vực tài khoản bên phải -->
            <div class="d-flex align-items-center gap-2 mt-3 mt-lg-0">
              <a
                href="http://localhost:3002"
                target="_blank"
                rel="noopener"
                class="btn btn-sm btn-outline-secondary d-none d-xl-inline-flex align-items-center gap-1"
                title="Mở Cổng Thủ thư / Quản trị viên ở cổng 3002"
              >
                <i class="bi bi-shield-lock"></i>
                <span>Cổng Quản trị</span>
              </a>

              <template v-if="authStore.isLoggedIn">
                <div class="dropdown">
                  <button
                    class="btn btn-sm btn-light border dropdown-toggle d-flex align-items-center gap-2 px-3 py-2 rounded-3"
                    type="button"
                    data-bs-toggle="dropdown"
                  >
                    <i class="bi bi-person-circle fs-6" style="color: var(--lib-primary)"></i>
                    <span class="fw-semibold">{{ authStore.user?.HoTen || authStore.user?.Ten }}</span>
                  </button>
                  <ul class="dropdown-menu dropdown-menu-end shadow-sm border-0 mt-2">
                    <li class="px-3 py-2 border-bottom">
                      <div class="small fw-bold">{{ authStore.user?.HoTen }}</div>
                      <div class="small text-muted font-monospace">{{ authStore.user?.MaDocGia }}</div>
                    </li>
                    <li>
                      <RouterLink to="/profile" class="dropdown-item py-2">
                        <i class="bi bi-person-vcard me-2"></i>Hồ sơ cá nhân
                      </RouterLink>
                    </li>
                    <li>
                      <RouterLink to="/my-borrows" class="dropdown-item py-2">
                        <i class="bi bi-journal-check me-2"></i>Phiếu mượn của tôi
                      </RouterLink>
                    </li>
                    <li>
                      <RouterLink to="/favorites" class="dropdown-item py-2">
                        <i class="bi bi-heart me-2"></i>Kệ sách yêu thích
                      </RouterLink>
                    </li>
                    <li><hr class="dropdown-divider" /></li>
                    <li>
                      <button type="button" class="dropdown-item text-danger py-2" @click="handleLogout">
                        <i class="bi bi-box-arrow-right me-2"></i>Đăng xuất
                      </button>
                    </li>
                  </ul>
                </div>
              </template>

              <template v-else>
                <RouterLink to="/login" class="btn btn-sm btn-lib-outline px-3 py-2">
                  Đăng nhập
                </RouterLink>
                <RouterLink to="/register" class="btn btn-sm btn-lib-primary px-3 py-2">
                  Đăng ký thẻ
                </RouterLink>
              </template>
            </div>
          </div>
        </div>
      </nav>
    </header>

    <!-- vùng hiển thị nội dung từng trang con -->
    <main class="flex-grow-1 py-4">
      <div class="container">
        <router-view />
      </div>
    </main>

    <!-- chân trang giới thiệu và nội quy mượn trả thư viện -->
    <footer class="mt-5 py-4 text-light" style="background-color: #162e23">
      <div class="container">
        <div class="row g-4">
          <div class="col-md-5">
            <h6 class="font-editorial fw-bold text-white mb-2">
              <i class="bi bi-book-half me-2 text-warning"></i>Hệ thống Quản lý Mượn Sách CT449
            </h6>
            <p class="small text-white-50 mb-0">
              Ứng dụng web xây dựng theo ngăn xếp MEVN (MongoDB Native Driver, Express, Vue 3, Node.js)
              phục vụ tra cứu tài liệu và đăng ký mượn sách trực tuyến cho độc giả.
            </p>
          </div>
          <div class="col-md-4">
            <h6 class="fw-bold text-white mb-2 small text-uppercase">Nội quy mượn trả</h6>
            <ul class="list-unstyled small text-white-50 mb-0 lh-lg">
              <li><i class="bi bi-check2 me-1 text-warning"></i>Mỗi độc giả giữ tối đa 3 phiếu đang hoạt động.</li>
              <li><i class="bi bi-check2 me-1 text-warning"></i>Thời hạn mượn 14 ngày, gia hạn 1 lần (+7 ngày).</li>
              <li><i class="bi bi-check2 me-1 text-warning"></i>Phí trễ hạn: 5.000đ / ngày quá hạn.</li>
            </ul>
          </div>
          <div class="col-md-3">
            <h6 class="fw-bold text-white mb-2 small text-uppercase">Liên hệ thư viện</h6>
            <ul class="list-unstyled small text-white-50 mb-0 lh-lg">
              <li><i class="bi bi-geo-alt me-1 text-warning"></i>Khu II, ĐH Cần Thơ, Ninh Kiều</li>
              <li><i class="bi bi-clock me-1 text-warning"></i>Thứ 2 – Thứ 7: 07:30 – 17:00</li>
              <li><i class="bi bi-telephone me-1 text-warning"></i>0901 000 001</li>
            </ul>
          </div>
        </div>
        <hr class="border-secondary my-3 opacity-25" />
        <div class="d-flex flex-wrap justify-content-between small text-white-50">
          <span>© 2026 Học phần CT449 – Phát triển ứng dụng Web</span>
          <span>Huỳnh Chí Nghĩa · B2306561</span>
        </div>
      </div>
    </footer>
  </div>
</template>
