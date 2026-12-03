// file này dùng để xác thực người dùng qua jwt token và phân quyền truy cập theo vai trò
// các vai trò trong hệ thống gồm: DocGia (độc giả), ThuThu (thủ thư) và Admin (quản trị viên)

const jwt = require("jsonwebtoken");
const { ObjectId } = require("mongodb");
const env = require("../config/env");
const { COLLECTIONS, getCollection } = require("../config/db");
const ApiError = require("../utils/ApiError");

// middleware kiểm tra token ở header Authorization và đối chiếu tài khoản thật trong mongodb
async function authenticate(req, res, next) {
  try {
    const authHeader = req.headers.authorization || "";

    // kiểm tra định dạng chuẩn "Bearer <token>"
    if (!authHeader.startsWith("Bearer ")) {
      throw new ApiError(401, "Vui lòng đăng nhập để tiếp tục.");
    }

    const token = authHeader.slice(7).trim();
    if (!token) {
      throw new ApiError(401, "Thiếu mã xác thực đăng nhập.");
    }

    // giải mã jwt bằng khóa bí mật cấu hình trong .env
    const payload = jwt.verify(token, env.jwtSecret);

    // kiểm tra tài khoản trong collection tương ứng để chắc chắn tài khoản chưa bị khóa
    if (payload.accountType === "reader") {
      const reader = await getCollection(COLLECTIONS.DOC_GIA).findOne({
        _id: new ObjectId(payload.sub),
      });

      if (!reader) {
        throw new ApiError(401, "Tài khoản độc giả không còn tồn tại.");
      }

      if (reader.TrangThai === "BiKhoa") {
        throw new ApiError(403, "Thẻ độc giả của bạn hiện đang bị khóa.");
      }

      // gắn thông tin gọn gàng của độc giả vào req.user để controller/service phía sau sử dụng
      req.user = {
        id: reader._id.toString(),
        accountType: "reader",
        role: "DocGia",
        code: reader.MaDocGia,
        fullName: `${reader.HoLot} ${reader.Ten}`.trim(),
        phone: reader.DienThoai,
      };
      return next();
    }

    if (payload.accountType === "staff") {
      const staff = await getCollection(COLLECTIONS.NHAN_VIEN).findOne({
        _id: new ObjectId(payload.sub),
      });

      if (!staff) {
        throw new ApiError(401, "Tài khoản nhân viên không còn tồn tại.");
      }

      if (staff.TrangThai === "BiKhoa") {
        throw new ApiError(403, "Tài khoản nhân viên của bạn hiện đang bị khóa.");
      }

      // gắn thông tin nhân viên (gồm chức vụ ThuThu hoặc Admin) vào req.user
      req.user = {
        id: staff._id.toString(),
        accountType: "staff",
        role: staff.ChucVu,
        code: staff.MSNV,
        fullName: staff.HoTenNV,
        phone: staff.SoDienThoai,
      };
      return next();
    }

    throw new ApiError(401, "Thông tin phiên đăng nhập không hợp lệ.");
  } catch (err) {
    return next(err);
  }
}

// hàm tạo middleware phân quyền, chỉ cho phép các vai trò nằm trong danh sách allowedRoles đi tiếp
function authorize(...allowedRoles) {
  return (req, res, next) => {
    if (!req.user) {
      return next(new ApiError(401, "Vui lòng đăng nhập để tiếp tục."));
    }

    if (!allowedRoles.includes(req.user.role)) {
      return next(new ApiError(403, "Bạn không có quyền thực hiện chức năng này."));
    }

    return next();
  };
}

module.exports = {
  authenticate,
  authorize,
};
