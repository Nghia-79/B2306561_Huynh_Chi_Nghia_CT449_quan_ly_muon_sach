// file này là tầng controller cho module độc giả (readers)
// xử lý yêu cầu quản lý độc giả phía quản trị và kệ sách yêu thích phía độc giả

const readerService = require("../services/reader.service");

// thủ thư / admin lấy danh sách độc giả có lọc và phân trang
async function getAll(req, res, next) {
  try {
    const data = await readerService.listReaders(req.query);
    return res.json({
      success: true,
      data,
    });
  } catch (err) {
    return next(err);
  }
}

// thủ thư / admin xem chi tiết một độc giả theo MaDocGia
async function getByCode(req, res, next) {
  try {
    const data = await readerService.getReaderByCode(req.params.maDocGia);
    return res.json({
      success: true,
      data,
    });
  } catch (err) {
    return next(err);
  }
}

// thủ thư / admin khóa/mở khóa thẻ hoặc đặt lại số lần vi phạm
async function updateStatus(req, res, next) {
  try {
    const data = await readerService.updateReaderStatus(req.params.maDocGia, req.body);
    return res.json({
      success: true,
      message: "Cập nhật trạng thái thẻ độc giả thành công.",
      data,
    });
  } catch (err) {
    return next(err);
  }
}

// độc giả xem kệ sách yêu thích của bản thân
async function getMyFavorites(req, res, next) {
  try {
    const items = await readerService.getMyFavorites(req.user);
    return res.json({
      success: true,
      data: items,
    });
  } catch (err) {
    return next(err);
  }
}

// độc giả thêm một sách vào kệ yêu thích
async function addFavorite(req, res, next) {
  try {
    const favorites = await readerService.addFavorite(req.user, req.params.maSach);
    return res.json({
      success: true,
      message: "Đã thêm sách vào kệ yêu thích.",
      data: favorites,
    });
  } catch (err) {
    return next(err);
  }
}

// độc giả bỏ một sách khỏi kệ yêu thích
async function removeFavorite(req, res, next) {
  try {
    const favorites = await readerService.removeFavorite(req.user, req.params.maSach);
    return res.json({
      success: true,
      message: "Đã bỏ sách khỏi kệ yêu thích.",
      data: favorites,
    });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  getAll,
  getByCode,
  updateStatus,
  getMyFavorites,
  addFavorite,
  removeFavorite,
};
