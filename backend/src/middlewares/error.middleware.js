// file này chứa các middleware xử lý lỗi tập trung của express
// gồm middleware bắt đường dẫn không tồn tại (404) và middleware 4 tham số trả lỗi json thống nhất

const multer = require("multer");
const ApiError = require("../utils/ApiError");

// middleware chạy khi người dùng gọi một đường dẫn api không khớp với bất kỳ route nào
function notFoundHandler(req, res, next) {
  next(new ApiError(404, `Không tìm thấy đường dẫn: ${req.method} ${req.originalUrl}`));
}

// middleware xử lý lỗi 4 tham số chuẩn của express, mọi lỗi ném ra từ route/controller đều đổ về đây
function errorHandler(err, req, res, next) {
  // xử lý lỗi trùng khóa unique trong mongodb (mã lỗi 11000)
  if (err && err.code === 11000) {
    const duplicatedField = Object.keys(err.keyPattern || {})[0] || "dữ liệu";
    return res.status(409).json({
      success: false,
      message: `Giá trị của trường ${duplicatedField} đã tồn tại trong hệ thống.`,
    });
  }

  // xử lý lỗi từ multer khi upload ảnh bìa vượt quá dung lượng hoặc sai trường gửi lên
  if (err instanceof multer.MulterError) {
    const message =
      err.code === "LIMIT_FILE_SIZE"
        ? "Ảnh tải lên vượt quá dung lượng tối đa 3MB."
        : `Lỗi tải tệp lên: ${err.message}`;
    return res.status(400).json({
      success: false,
      message,
    });
  }

  // xử lý lỗi khi token jwt không hợp lệ hoặc đã hết hạn
  if (err && (err.name === "JsonWebTokenError" || err.name === "TokenExpiredError")) {
    return res.status(401).json({
      success: false,
      message: "Phiên đăng nhập không hợp lệ hoặc đã hết hạn, vui lòng đăng nhập lại.",
    });
  }

  // lấy mã lỗi và câu thông báo từ ApiError, nếu là lỗi không lường trước thì mặc định 500
  const statusCode = err instanceof ApiError ? err.statusCode : 500;
  const message =
    err instanceof ApiError ? err.message : "Đã xảy ra lỗi máy chủ, vui lòng thử lại sau.";

  // in chi tiết lỗi 500 ra terminal để lập trình viên dễ kiểm tra
  if (statusCode >= 500) {
    console.error("[Server Error]", err);
  }

  const response = {
    success: false,
    message,
  };

  // đính kèm chi tiết lỗi kiểm tra dữ liệu đầu vào nếu có
  if (err instanceof ApiError && err.details) {
    response.details = err.details;
  }

  return res.status(statusCode).json(response);
}

module.exports = {
  notFoundHandler,
  errorHandler,
};
