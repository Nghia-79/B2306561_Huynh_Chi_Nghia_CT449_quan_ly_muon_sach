// file pinia store quản lý phiên đăng nhập và quyền hạn (ThuThu / Admin) của cổng quản trị

import { computed, ref } from "vue";
import { defineStore } from "pinia";
import { ADMIN_TOKEN_KEY, ADMIN_USER_KEY } from "@/services/api";
import { authApi } from "@/services/admin.service";

// dọn sạch phiên cũ trong localStorage (nếu có) để cổng quản trị luôn dùng sessionStorage an toàn hơn
localStorage.removeItem(ADMIN_TOKEN_KEY);
localStorage.removeItem(ADMIN_USER_KEY);

function loadSavedUser() {
  try {
    const raw = sessionStorage.getItem(ADMIN_USER_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch (_) {
    return null;
  }
}

export const useAdminAuthStore = defineStore("adminAuth", () => {
  const token = ref(sessionStorage.getItem(ADMIN_TOKEN_KEY) || "");
  const user = ref(loadSavedUser());

  const isLoggedIn = computed(() => Boolean(token.value && user.value));
  const isAdmin = computed(() => user.value?.ChucVu === "Admin");

  // lưu đồng bộ token và thông tin nhân viên vào store và sessionStorage (mở tab mới sẽ yêu cầu đăng nhập lại)
  function setSession(newToken, newUser) {
    token.value = newToken || "";
    user.value = newUser || null;

    if (token.value) {
      sessionStorage.setItem(ADMIN_TOKEN_KEY, token.value);
    } else {
      sessionStorage.removeItem(ADMIN_TOKEN_KEY);
    }

    if (user.value) {
      sessionStorage.setItem(ADMIN_USER_KEY, JSON.stringify(user.value));
    } else {
      sessionStorage.removeItem(ADMIN_USER_KEY);
    }
  }

  // đăng nhập cổng nhân viên bằng SĐT hoặc MSNV
  async function login(payload) {
    const res = await authApi.login(payload);
    setSession(res.data.token, res.data.user);
    return res;
  }

  // đồng bộ lại thông tin nhân viên đang đăng nhập từ backend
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

  // nhân viên tự cập nhật hồ sơ cá nhân
  async function updateProfile(payload) {
    const res = await authApi.updateMe(payload);
    setSession(token.value, res.data);
    return res;
  }

  // đăng xuất khỏi cổng quản trị
  function logout() {
    setSession("", null);
  }

  return {
    token,
    user,
    isLoggedIn,
    isAdmin,
    login,
    fetchProfile,
    updateProfile,
    logout,
  };
});
