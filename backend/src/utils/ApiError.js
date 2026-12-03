// file này định nghĩa lớp lỗi ApiError dùng chung cho toàn bộ backend
// giúp các tầng service và middleware ném ra lỗi kèm đúng mã http (400, 401, 403, 404, 409...)

class ApiError extends Error {
  // hàm khởi tạo nhận mã trạng thái http, câu thông báo lỗi và chi tiết lỗi (nếu có)
  constructor(statusCode, message, details = null) {
    super(message);
    this.name = "ApiError";
    this.statusCode = statusCode;
    this.details = details;

    // giữ lại dấu vết ngăn xếp (stack trace) gọn gàng để dễ debug khi phát triển
    Error.captureStackTrace(this, this.constructor);
  }
}

module.exports = ApiError;
