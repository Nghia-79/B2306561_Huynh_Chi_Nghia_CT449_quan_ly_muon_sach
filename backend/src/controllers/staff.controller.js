// file này là tầng controller cho module quản lý nhân viên (staff)
// chỉ phục vụ quản trị viên (Admin) quản lý danh sách nhân sự trong hệ thống

const staffService = require("../services/staff.service");

// lấy danh sách nhân viên kèm số phiếu đã xử lý
async function getAll(req, res, next) {
  try {
    const items = await staffService.listStaff(req.query);
    return res.json({
      success: true,
      data: items,
    });
  } catch (err) {
    return next(err);
  }
}

// tạo tài khoản nhân viên mới
async function create(req, res, next) {
  try {
    const item = await staffService.createStaff(req.body);
    return res.status(201).json({
      success: true,
      message: "Tạo tài khoản nhân viên thành công.",
      data: item,
    });
  } catch (err) {
    return next(err);
  }
}

// cập nhật thông tin, chức vụ hoặc đặt lại mật khẩu nhân viên
async function update(req, res, next) {
  try {
    const item = await staffService.updateStaff(req.params.msnv, req.body, req.user);
    return res.json({
      success: true,
      message: "Cập nhật thông tin nhân viên thành công.",
      data: item,
    });
  } catch (err) {
    return next(err);
  }
}

// khóa hoặc mở khóa tài khoản nhân viên
async function updateStatus(req, res, next) {
  try {
    const item = await staffService.updateStaffStatus(req.params.msnv, req.body, req.user);
    return res.json({
      success: true,
      message: "Cập nhật trạng thái tài khoản nhân viên thành công.",
      data: item,
    });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  getAll,
  create,
  update,
  updateStatus,
};
