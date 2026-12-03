// file định tuyến vue router 4 cho cổng độc giả (port 3001)
// sử dụng html5 history mode và navigation guards để bảo vệ các trang yêu cầu đăng nhập

import { createRouter, createWebHistory } from "vue-router";
import { useAuthStore } from "@/stores/auth";

import ReaderLayout from "@/layouts/ReaderLayout.vue";
import HomeView from "@/views/HomeView.vue";
import BooksView from "@/views/BooksView.vue";
import BookDetailView from "@/views/BookDetailView.vue";
import LoginView from "@/views/LoginView.vue";
import RegisterView from "@/views/RegisterView.vue";
import MyBorrowsView from "@/views/MyBorrowsView.vue";
import FavoritesView from "@/views/FavoritesView.vue";
import ProfileView from "@/views/ProfileView.vue";

const routes = [
  {
    path: "/",
    component: ReaderLayout,
    children: [
      {
        path: "",
        name: "home",
        component: HomeView,
        meta: { title: "Trang chủ" },
      },
      {
        path: "books",
        name: "books",
        component: BooksView,
        meta: { title: "Kho sách" },
      },
      {
        path: "books/:maSach",
        name: "book-detail",
        component: BookDetailView,
        meta: { title: "Chi tiết sách" },
      },
      {
        path: "login",
        name: "login",
        component: LoginView,
        meta: { title: "Đăng nhập", guestOnly: true },
      },
      {
        path: "register",
        name: "register",
        component: RegisterView,
        meta: { title: "Đăng ký thẻ", guestOnly: true },
      },
      {
        path: "my-borrows",
        name: "my-borrows",
        component: MyBorrowsView,
        meta: { title: "Phiếu mượn của tôi", requiresAuth: true },
      },
      {
        path: "favorites",
        name: "favorites",
        component: FavoritesView,
        meta: { title: "Kệ yêu thích", requiresAuth: true },
      },
      {
        path: "profile",
        name: "profile",
        component: ProfileView,
        meta: { title: "Hồ sơ cá nhân", requiresAuth: true },
      },
    ],
  },
  // nếu người dùng gõ đường dẫn lạ thì tự quay về trang chủ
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

// navigation guard kiểm tra quyền truy cập và tự động cập nhật tiêu đề tab trình duyệt
router.beforeEach((to) => {
  const authStore = useAuthStore();

  if (to.meta?.title) {
    document.title = `${to.meta.title} — Thư viện CT449`;
  }

  // chưa đăng nhập mà vào trang cá nhân -> chuyển hướng sang trang đăng nhập kèm đường dẫn quay lại
  if (to.meta?.requiresAuth && !authStore.isLoggedIn) {
    return { name: "login", query: { redirect: to.fullPath } };
  }

  // đã đăng nhập rồi thì không cần vào lại trang đăng nhập/đăng ký nữa
  if (to.meta?.guestOnly && authStore.isLoggedIn) {
    return { name: "home" };
  }

  return true;
});

export default router;
