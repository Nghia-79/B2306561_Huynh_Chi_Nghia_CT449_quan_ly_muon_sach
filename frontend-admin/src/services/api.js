// file này khởi tạo axios client dùng chung cho cổng quản trị và thủ thư (cổng 3002)
// tự động gắn token jwt nhân viên vào header Authorization và chuẩn hóa thông báo lỗi

import axios from "axios";

// dùng khóa lưu trữ riêng biệt hoàn toàn với cổng độc giả
export const ADMIN_TOKEN_KEY = "ct449_admin_token";
export const ADMIN_USER_KEY = "ct449_admin_user";

const api = axios.create({
  baseURL: "/api",
  timeout: 20000,
});

// tự động đính kèm Bearer token lưu trong sessionStorage trước mỗi request gửi sang backend
api.interceptors.request.use(
  (config) => {
    const token = sessionStorage.getItem(ADMIN_TOKEN_KEY);
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// xử lý tập trung lỗi phản hồi từ backend và dọn phiên nếu token không còn hiệu lực
api.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error.response?.status;
    const message =
      error.response?.data?.message ||
      "Không thể kết nối máy chủ backend, vui lòng kiểm tra cổng 3000.";

    if (status === 401 && sessionStorage.getItem(ADMIN_TOKEN_KEY)) {
      const requestUrl = error.config?.url || "";
      if (!requestUrl.includes("/auth/staff/login")) {
        sessionStorage.removeItem(ADMIN_TOKEN_KEY);
        sessionStorage.removeItem(ADMIN_USER_KEY);
        if (window.location.pathname !== "/login") {
          window.location.replace("/login");
        }
      }
    }

    error.friendlyMessage = message;
    return Promise.reject(error);
  }
);

export default api;
