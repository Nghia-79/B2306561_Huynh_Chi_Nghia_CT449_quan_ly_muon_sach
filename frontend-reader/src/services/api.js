// file này khởi tạo axios client dùng chung cho toàn bộ cổng độc giả
// tự động đính kèm token jwt vào mỗi request và chuẩn hóa thông báo lỗi trả về từ backend

import axios from "axios";

// khóa lưu trữ phiên đăng nhập của độc giả trong localStorage
export const READER_TOKEN_KEY = "ct449_reader_token";
export const READER_USER_KEY = "ct449_reader_user";

const api = axios.create({
  baseURL: "/api",
  timeout: 15000,
});

// interceptor chặn trước khi gửi request để tự động gắn header Authorization nếu đã đăng nhập
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem(READER_TOKEN_KEY);
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// interceptor chặn phản hồi để xử lý lỗi tập trung và trích sẵn câu thông báo tiếng việt từ backend
api.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error.response?.status;
    const message =
      error.response?.data?.message ||
      "Không thể kết nối máy chủ, vui lòng kiểm tra backend đã chạy chưa.";

    // nếu token hết hạn hoặc không hợp lệ (401) trên các trang cần đăng nhập thì xóa phiên cũ
    if (status === 401 && localStorage.getItem(READER_TOKEN_KEY)) {
      const requestUrl = error.config?.url || "";
      if (!requestUrl.includes("/auth/reader/login")) {
        localStorage.removeItem(READER_TOKEN_KEY);
        localStorage.removeItem(READER_USER_KEY);
      }
    }

    error.friendlyMessage = message;
    return Promise.reject(error);
  }
);

export default api;
