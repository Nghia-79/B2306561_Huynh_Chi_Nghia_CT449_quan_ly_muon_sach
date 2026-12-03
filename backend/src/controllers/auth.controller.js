// file này là tầng controller cho module xác thực (auth)
// nhận request từ route, chuyển dữ liệu sang auth.service xử lý và trả kết quả json chuẩn

const authService = require("../services/auth.service");

// xử lý đăng ký tài khoản độc giả mới
async function registerReader(req, res, next) {
  try {
    const data = await authService.registerReader(req.body);
    return res.status(201).json({
      success: true,
      message: "Đăng ký tài khoản độc giả thành công.",
      data,
    });
  } catch (err) {
    return next(err);
  }
}

// xử lý đăng nhập cho độc giả
async function loginReader(req, res, next) {
  try {
    const data = await authService.loginReader(req.body);
    return res.json({
      success: true,
      message: "Đăng nhập thành công.",
      data,
    });
  } catch (err) {
    return next(err);
  }
}

// xử lý đăng nhập cho nhân viên (thủ thư và quản trị viên)
async function loginStaff(req, res, next) {
  try {
    const data = await authService.loginStaff(req.body);
    return res.json({
      success: true,
      message: "Đăng nhập cổng quản trị thành công.",
      data,
    });
  } catch (err) {
    return next(err);
  }
}

// trả về hồ sơ của người dùng hiện tại đang đăng nhập
async function getMe(req, res, next) {
  try {
    const user = await authService.getCurrentProfile(req.user);
    return res.json({
      success: true,
      data: user,
    });
  } catch (err) {
    return next(err);
  }
}

// cập nhật hồ sơ cá nhân của người dùng hiện tại
async function updateMe(req, res, next) {
  try {
    const user = await authService.updateCurrentProfile(req.user, req.body);
    return res.json({
      success: true,
      message: "Cập nhật thông tin cá nhân thành công.",
      data: user,
    });
  } catch (err) {
    return next(err);
  }
}

// đổi mật khẩu của người dùng hiện tại
async function changePassword(req, res, next) {
  try {
    const result = await authService.changePassword(req.user, req.body);
    return res.json({
      success: true,
      message: result.message,
    });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  registerReader,
  loginReader,
  loginStaff,
  getMe,
  updateMe,
  changePassword,
};
