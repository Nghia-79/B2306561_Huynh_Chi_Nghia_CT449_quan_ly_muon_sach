// file này gom toàn bộ hàm gọi api cho cổng thủ thư và quản trị viên
// bao gồm: xác thực nhân viên, thống kê dashboard, mượn trả + xuất csv, sách (multipart), nxb, độc giả và nhân sự

import api from "./api";

// nhóm api đăng nhập và hồ sơ nhân viên
export const authApi = {
  login(payload) {
    return api.post("/auth/staff/login", payload).then((res) => res.data);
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

// nhóm api thống kê dashboard biểu đồ
export const statsApi = {
  getOverview() {
    return api.get("/stats/overview").then((res) => res.data);
  },
};

// nhóm api quản lý phiếu mượn - trả sách và xuất báo cáo csv
export const borrowApi = {
  getAll(params = {}) {
    return api.get("/borrows", { params }).then((res) => res.data);
  },
  approve(id, payload = {}) {
    return api.patch(`/borrows/${id}/approve`, payload).then((res) => res.data);
  },
  reject(id, payload) {
    return api.patch(`/borrows/${id}/reject`, payload).then((res) => res.data);
  },
  markReturned(id, payload = {}) {
    return api.patch(`/borrows/${id}/return`, payload).then((res) => res.data);
  },
  // tải file csv dạng blob có kèm token xác thực để trình duyệt lưu xuống máy
  exportCsv(params = {}) {
    return api.get("/borrows/export/csv", {
      params,
      responseType: "blob",
    });
  },
};

// nhóm api quản lý kho sách (hỗ trợ gửi FormData khi có upload file ảnh bìa local)
export const bookApi = {
  getAll(params = {}) {
    return api.get("/books", { params }).then((res) => res.data);
  },
  getCategories() {
    return api.get("/books/categories").then((res) => res.data);
  },
  create(formData) {
    return api.post("/books", formData).then((res) => res.data);
  },
  update(maSach, formData) {
    return api.put(`/books/${maSach}`, formData).then((res) => res.data);
  },
  remove(maSach) {
    return api.delete(`/books/${maSach}`).then((res) => res.data);
  },
};

// nhóm api quản lý nhà xuất bản
export const publisherApi = {
  getAll(params = {}) {
    return api.get("/publishers", { params }).then((res) => res.data);
  },
  create(payload) {
    return api.post("/publishers", payload).then((res) => res.data);
  },
  update(maNXB, payload) {
    return api.put(`/publishers/${maNXB}`, payload).then((res) => res.data);
  },
  remove(maNXB) {
    return api.delete(`/publishers/${maNXB}`).then((res) => res.data);
  },
};

// nhóm api quản lý độc giả (xem chi tiết, khóa/mở khóa thẻ, reset vi phạm)
export const readerApi = {
  getAll(params = {}) {
    return api.get("/readers", { params }).then((res) => res.data);
  },
  getByCode(maDocGia) {
    return api.get(`/readers/${maDocGia}`).then((res) => res.data);
  },
  updateStatus(maDocGia, payload) {
    return api.patch(`/readers/${maDocGia}/status`, payload).then((res) => res.data);
  },
};

// nhóm api quản lý nhân sự (chỉ dành cho Admin)
export const staffApi = {
  getAll(params = {}) {
    return api.get("/staff", { params }).then((res) => res.data);
  },
  create(payload) {
    return api.post("/staff", payload).then((res) => res.data);
  },
  update(msnv, payload) {
    return api.put(`/staff/${msnv}`, payload).then((res) => res.data);
  },
  updateStatus(msnv, payload) {
    return api.patch(`/staff/${msnv}/status`, payload).then((res) => res.data);
  },
};
