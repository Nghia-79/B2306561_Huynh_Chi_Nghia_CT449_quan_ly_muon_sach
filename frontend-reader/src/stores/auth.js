// file pinia store quản lý trạng thái đăng nhập, hồ sơ và danh sách mã sách yêu thích của độc giả
// giúp mọi component (navbar, thẻ sách, trang hồ sơ...) tự động cập nhật khi độc giả đăng nhập/đăng xuất

import { computed, ref } from "vue";
import { defineStore } from "pinia";
import { READER_TOKEN_KEY, READER_USER_KEY } from "@/services/api";
import { authApi, favoriteApi } from "@/services/library.service";

// hàm đọc an toàn dữ liệu user đã lưu trong localStorage
function loadSavedUser() {
  try {
    const raw = localStorage.getItem(READER_USER_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch (_) {
    return null;
  }
}

export const useAuthStore = defineStore("readerAuth", () => {
  const token = ref(localStorage.getItem(READER_TOKEN_KEY) || "");
  const user = ref(loadSavedUser());

  const isLoggedIn = computed(() => Boolean(token.value && user.value));
  const favoriteCodes = computed(() =>
    Array.isArray(user.value?.SachYeuThich) ? user.value.SachYeuThich : []
  );

  // lưu đồng bộ phiên đăng nhập vào cả state lẫn localStorage
  function setSession(newToken, newUser) {
    token.value = newToken || "";
    user.value = newUser || null;

    if (token.value) {
      localStorage.setItem(READER_TOKEN_KEY, token.value);
    } else {
      localStorage.removeItem(READER_TOKEN_KEY);
    }

    if (user.value) {
      localStorage.setItem(READER_USER_KEY, JSON.stringify(user.value));
    } else {
      localStorage.removeItem(READER_USER_KEY);
    }
  }

  // đăng nhập độc giả
  async function login(payload) {
    const res = await authApi.login(payload);
    setSession(res.data.token, res.data.user);
    return res;
  }

  // đăng ký tài khoản độc giả mới và tự đăng nhập luôn
  async function register(payload) {
    const res = await authApi.register(payload);
    setSession(res.data.token, res.data.user);
    return res;
  }

  // làm mới thông tin hồ sơ từ backend (dùng khi mở lại trình duyệt hoặc sau khi cập nhật)
  async function fetchProfile() {
    if (!token.value) return null;
    try {
      const res = await authApi.getMe();
      setSession(token.value, res.data);
      return res.data;
    } catch (err) {
      logout();
      throw err;
    }
  }

  // cập nhật thông tin cá nhân và đồng bộ ngay vào store
  async function updateProfile(payload) {
    const res = await authApi.updateMe(payload);
    setSession(token.value, res.data);
    return res;
  }

  // kiểm tra nhanh một cuốn sách có đang nằm trong kệ yêu thích hay không
  function isFavorite(maSach) {
    return favoriteCodes.value.includes(maSach);
  }

  // bật/tắt trạng thái yêu thích của một cuốn sách và cập nhật ngay mảng SachYeuThich
  async function toggleFavorite(maSach) {
    const alreadyLiked = isFavorite(maSach);
    const res = alreadyLiked
      ? await favoriteApi.remove(maSach)
      : await favoriteApi.add(maSach);

    if (user.value) {
      const updatedUser = { ...user.value, SachYeuThich: res.data };
      setSession(token.value, updatedUser);
    }
    return { added: !alreadyLiked, message: res.message };
  }

  // đăng xuất và xóa sạch dữ liệu phiên lưu cục bộ
  function logout() {
    setSession("", null);
  }

  return {
    token,
    user,
    isLoggedIn,
    favoriteCodes,
    login,
    register,
    fetchProfile,
    updateProfile,
    isFavorite,
    toggleFavorite,
    logout,
  };
});
