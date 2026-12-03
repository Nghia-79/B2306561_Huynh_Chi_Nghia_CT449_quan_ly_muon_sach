<!-- khung giao diện quản trị gồm sidebar dọc cố định bên trái và vùng nội dung chính bên phải -->
<!-- mục quản lý nhân viên chỉ hiển thị đối với vai trò Admin -->
<script setup>
import { computed } from "vue";
import { useRoute, useRouter } from "vue-router";
import { useAdminAuthStore } from "@/stores/auth";
import { useToastStore } from "@/stores/toast";
import StatusBadge from "@/components/StatusBadge.vue";

const route = useRoute();
const router = useRouter();
const authStore = useAdminAuthStore();
const toastStore = useToastStore();

// danh sách mục menu trên sidebar (tự ẩn mục Nhân viên nếu người đăng nhập chỉ là Thủ thư)
const menuItems = computed(() => {
  const base = [
    { to: "/", label: "Tổng quan Dashboard", icon: "bi-speedometer2", exact: true },
    { to: "/borrows", label: "Quản lý Mượn – Trả", icon: "bi-journal-check" },
    { to: "/books", label: "Quản lý Kho sách", icon: "bi-book" },
    { to: "/publishers", label: "Nhà xuất bản", icon: "bi-building" },
    { to: "/readers", label: "Quản lý Độc giả", icon: "bi-people" },
  ];

  if (authStore.isAdmin) {
    base.push({ to: "/staff", label: "Quản lý Nhân viên", icon: "bi-person-gear" });
  }

  base.push({ to: "/profile", label: "Hồ sơ cá nhân", icon: "bi-person-vcard" });
  return base;
});

function isItemActive(item) {
  if (item.exact) return route.path === item.to;
  return route.path.startsWith(item.to);
}

function handleLogout() {
  authStore.logout();
  toastStore.info("Đã đăng xuất khỏi cổng quản trị.");
  router.replace("/login");
}
</script>

<template>
  <div class="admin-shell">
    <!-- thanh sidebar dọc bên trái -->
    <aside class="admin-sidebar p-3">
      <div class="d-flex align-items-center gap-2 px-2 pb-3 mb-3 border-bottom border-white border-opacity-10">
        <span
          class="d-inline-flex align-items-center justify-content-center rounded-3 text-dark fw-bold"
          style="width: 40px; height: 40px; background-color: #e2b170"
        >
          <i class="bi bi-shield-check fs-5"></i>
        </span>
        <div class="lh-sm">
          <div class="font-editorial fw-bold text-white">Thư Viện CT449</div>
          <small class="text-white-50" style="font-size: 0.72rem">Cổng Quản Trị · :3002</small>
        </div>
      </div>

      <!-- danh sách đường dẫn chức năng -->
      <nav class="vstack gap-1 flex-grow-1">
        <RouterLink
          v-for="item in menuItems"
          :key="item.to"
          :to="item.to"
          class="nav-link-item"
          :class="{ active: isItemActive(item) }"
        >
          <i class="bi fs-6" :class="item.icon"></i>
          <span>{{ item.label }}</span>
        </RouterLink>
      </nav>

      <!-- liên kết mở nhanh cổng độc giả và nút đăng xuất ở cuối sidebar -->
      <div class="pt-3 mt-3 border-top border-white border-opacity-10 vstack gap-2">
        <a
          href="http://localhost:3001"
          target="_blank"
          rel="noopener"
          class="nav-link-item small"
        >
          <i class="bi bi-box-arrow-up-right"></i>
          <span>Mở Cổng Độc giả (:3001)</span>
        </a>
        <button
          type="button"
          class="btn btn-sm btn-outline-light text-start d-flex align-items-center gap-2 px-3 py-2"
          @click="handleLogout"
        >
          <i class="bi bi-box-arrow-right"></i>
          <span>Đăng xuất</span>
        </button>
      </div>
    </aside>

    <!-- vùng nội dung chính bên phải -->
    <div class="admin-main">
      <!-- thanh tiêu đề phía trên hiển thị tên trang và nhân viên đang làm việc -->
      <header class="bg-white border-bottom px-4 py-3 d-flex flex-wrap justify-content-between align-items-center gap-2">
        <div>
          <h1 class="h5 fw-bold mb-0" style="color: var(--admin-primary)">
            {{ route.meta?.title || "Quản trị thư viện" }}
          </h1>
        </div>
        <div class="d-flex align-items-center gap-2">
          <div class="text-end lh-sm me-1">
            <div class="small fw-bold">{{ authStore.user?.HoTenNV }}</div>
            <div class="small text-muted font-monospace" style="font-size: 0.74rem">
              {{ authStore.user?.MSNV }}
            </div>
          </div>
          <StatusBadge :status="authStore.user?.ChucVu || 'ThuThu'" />
        </div>
      </header>

      <!-- nội dung từng trang quản trị -->
      <main class="p-4 flex-grow-1">
        <router-view />
      </main>
    </div>
  </div>
</template>
