// file định tuyến vue router 4 cho cổng thủ thư và quản trị viên (cổng 3002)
// bảo vệ toàn bộ khu vực quản trị bằng navigation guards và chặn thủ thư truy cập trang nhân sự của admin

import { createRouter, createWebHistory } from "vue-router";
import { useAdminAuthStore } from "@/stores/auth";

import AdminLayout from "@/layouts/AdminLayout.vue";
import AdminLoginView from "@/views/AdminLoginView.vue";
import DashboardView from "@/views/DashboardView.vue";
import BorrowsView from "@/views/BorrowsView.vue";
import BooksView from "@/views/BooksView.vue";
import PublishersView from "@/views/PublishersView.vue";
import ReadersView from "@/views/ReadersView.vue";
import StaffView from "@/views/StaffView.vue";
import ProfileView from "@/views/ProfileView.vue";

const routes = [
  {
    path: "/login",
    name: "admin-login",
    component: AdminLoginView,
    meta: { title: "Đăng nhập Quản trị", guestOnly: true },
  },
  {
    path: "/",
    component: AdminLayout,
    meta: { requiresAuth: true },
    children: [
      {
        path: "",
        name: "dashboard",
        component: DashboardView,
        meta: { title: "Tổng quan Dashboard" },
      },
      {
        path: "borrows",
        name: "borrows",
        component: BorrowsView,
        meta: { title: "Quản lý Mượn – Trả sách" },
      },
      {
        path: "books",
        name: "books",
        component: BooksView,
        meta: { title: "Quản lý Kho sách" },
      },
      {
        path: "publishers",
        name: "publishers",
        component: PublishersView,
        meta: { title: "Quản lý Nhà xuất bản" },
      },
      {
        path: "readers",
        name: "readers",
        component: ReadersView,
        meta: { title: "Quản lý Độc giả" },
      },
      {
        path: "staff",
        name: "staff",
        component: StaffView,
        meta: { title: "Quản lý Nhân viên", requiresAdmin: true },
      },
      {
        path: "profile",
        name: "profile",
        component: ProfileView,
        meta: { title: "Hồ sơ cá nhân" },
      },
    ],
  },
  {
    path: "/:pathMatch(.*)*",
    redirect: "/",
  },
];

const router = createRouter({
  history: createWebHistory(),
  routes,
  scrollBehavior() {
    return { top: 0 };
  },
});

// navigation guard kiểm tra đăng nhập và phân quyền Admin cho từng đường dẫn
router.beforeEach((to) => {
  const authStore = useAdminAuthStore();

  if (to.meta?.title) {
    document.title = `${to.meta.title} — Quản trị Thư Viện`;
  }

  // nếu trang yêu cầu đăng nhập mà chưa có phiên thì chuyển thẳng về /login
  if (to.meta?.requiresAuth && !authStore.isLoggedIn) {
    return to.fullPath && to.fullPath !== "/"
      ? { name: "admin-login", query: { redirect: to.fullPath } }
      : { name: "admin-login" };
  }

  // nếu đã đăng nhập mà mở /login thì chuyển thẳng vào Dashboard
  if (to.meta?.guestOnly && authStore.isLoggedIn) {
    return { name: "dashboard" };
  }

  // chặn thủ thư truy cập trực tiếp vào trang quản lý nhân viên của Admin
  if (to.meta?.requiresAdmin && !authStore.isAdmin) {
    return { name: "dashboard" };
  }

  return true;
});

export default router;
