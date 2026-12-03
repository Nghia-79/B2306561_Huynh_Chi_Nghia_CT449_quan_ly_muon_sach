// file này là tầng controller cho module thống kê (stats)
// cung cấp số liệu tổng quan cho trang chủ độc giả và dữ liệu biểu đồ cho dashboard quản trị

const statsService = require("../services/stats.service");

// trả về thống kê công khai nhẹ cho cổng độc giả
async function getPublicSummary(req, res, next) {
  try {
    const data = await statsService.getPublicSummary();
    return res.json({
      success: true,
      data,
    });
  } catch (err) {
    return next(err);
  }
}

// trả về dữ liệu kpi, biểu đồ 6 tháng, top sách và phiếu quá hạn cho thủ thư / admin
async function getOverview(req, res, next) {
  try {
    const data = await statsService.getAdminOverview();
    return res.json({
      success: true,
      data,
    });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  getPublicSummary,
  getOverview,
};
