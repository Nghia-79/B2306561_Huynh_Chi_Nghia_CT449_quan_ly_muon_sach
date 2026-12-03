// file này là tầng controller cho module sách (books)
// nhận request từ route, truyền dữ liệu (và file ảnh upload nếu có) sang book.service xử lý

const bookService = require("../services/book.service");

// lấy danh sách sách có tìm kiếm, lọc và phân trang
async function getAll(req, res, next) {
  try {
    const data = await bookService.listBooks(req.query);
    return res.json({
      success: true,
      data,
    });
  } catch (err) {
    return next(err);
  }
}

// lấy danh sách thể loại sách đang có để hiển thị bộ lọc
async function getCategories(req, res, next) {
  try {
    const categories = await bookService.listCategories();
    return res.json({
      success: true,
      data: categories,
    });
  } catch (err) {
    return next(err);
  }
}

// xem chi tiết một đầu sách theo MaSach
async function getByCode(req, res, next) {
  try {
    const book = await bookService.getBookByCode(req.params.maSach);
    return res.json({
      success: true,
      data: book,
    });
  } catch (err) {
    return next(err);
  }
}

// thêm mới đầu sách (hỗ trợ cả json và multipart/form-data có file ảnh bìa)
async function create(req, res, next) {
  try {
    const book = await bookService.createBook(req.body, req.file);
    return res.status(201).json({
      success: true,
      message: "Thêm đầu sách mới thành công.",
      data: book,
    });
  } catch (err) {
    return next(err);
  }
}

// cập nhật thông tin đầu sách theo MaSach
async function update(req, res, next) {
  try {
    const book = await bookService.updateBook(req.params.maSach, req.body, req.file);
    return res.json({
      success: true,
      message: "Cập nhật thông tin sách thành công.",
      data: book,
    });
  } catch (err) {
    return next(err);
  }
}

// xóa đầu sách khỏi kho
async function remove(req, res, next) {
  try {
    await bookService.deleteBook(req.params.maSach);
    return res.json({
      success: true,
      message: "Xóa đầu sách thành công.",
    });
  } catch (err) {
    return next(err);
  }
}

// độc giả gửi hoặc chỉnh sửa đánh giá cho đầu sách
async function upsertReview(req, res, next) {
  try {
    const book = await bookService.upsertReview(req.params.maSach, req.user, req.body);
    return res.json({
      success: true,
      message: "Gửi đánh giá sách thành công.",
      data: book,
    });
  } catch (err) {
    return next(err);
  }
}

// xóa đánh giá của một độc giả khỏi đầu sách
async function deleteReview(req, res, next) {
  try {
    const book = await bookService.deleteReview(
      req.params.maSach,
      req.params.maDocGia,
      req.user
    );
    return res.json({
      success: true,
      message: "Đã xóa đánh giá sách.",
      data: book,
    });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  getAll,
  getCategories,
  getByCode,
  create,
  update,
  remove,
  upsertReview,
  deleteReview,
};
