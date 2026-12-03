// file này gom các hàm gọi api phía cổng độc giả theo từng nhóm chức năng
// giúp các trang vue chỉ cần gọi tên hàm rõ nghĩa mà không phải lặp lại đường dẫn url

import api from "./api";

// nhóm api xác thực và hồ sơ cá nhân của độc giả
export const authApi = {
  register(payload) {
    return api.post("/auth/reader/register", payload).then((res) => res.data);
  },
  login(payload) {
    return api.post("/auth/reader/login", payload).then((res) => res.data);
  },
  getMe() {
    return api.get("/auth/me").then((res) => res.data);
  },
  updateMe(payload) {
    return api.put("/auth/me", payload).then((res) => res.data);
  },
  changePassword(payload) {
    return api.put("/auth/change-password", payload).then((res) => res.data);
  },
};

// nhóm api tra cứu sách, thể loại và gửi/xóa đánh giá nhúng
export const bookApi = {
  getAll(params = {}) {
    return api.get("/books", { params }).then((res) => res.data);
  },
  getCategories() {
    return api.get("/books/categories").then((res) => res.data);
  },
  getByCode(maSach) {
    return api.get(`/books/${maSach}`).then((res) => res.data);
  },
  upsertReview(maSach, payload) {
    return api.post(`/books/${maSach}/reviews`, payload).then((res) => res.data);
  },
  deleteReview(maSach, maDocGia) {
    return api.delete(`/books/${maSach}/reviews/${maDocGia}`).then((res) => res.data);
  },
};

// nhóm api lấy danh mục nhà xuất bản để hiển thị bộ lọc
export const publisherApi = {
  getAll() {
    return api.get("/publishers").then((res) => res.data);
  },
};

// nhóm api đăng ký mượn, xem lịch sử, hủy phiếu và gia hạn của độc giả
export const borrowApi = {
  create(payload) {
    return api.post("/borrows", payload).then((res) => res.data);
  },
  getMy(params = {}) {
    return api.get("/borrows/my", { params }).then((res) => res.data);
  },
  cancel(id) {
    return api.patch(`/borrows/${id}/cancel`).then((res) => res.data);
  },
  renew(id) {
    return api.patch(`/borrows/${id}/renew`).then((res) => res.data);
  },
};

// nhóm api kệ sách yêu thích nhúng trong hồ sơ độc giả
export const favoriteApi = {
  getAll() {
    return api.get("/readers/favorites").then((res) => res.data);
  },
  add(maSach) {
    return api.post(`/readers/favorites/${maSach}`).then((res) => res.data);
  },
  remove(maSach) {
    return api.delete(`/readers/favorites/${maSach}`).then((res) => res.data);
  },
};

// nhóm api thống kê công khai trên trang chủ thư viện
export const statsApi = {
  getPublic() {
    return api.get("/stats/public").then((res) => res.data);
  },
};
