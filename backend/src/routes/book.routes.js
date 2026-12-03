// file này khai báo các đường dẫn api cho sách dưới tiền tố /api/books
// gồm tra cứu công khai, crud kho sách (kèm upload ảnh) và đánh giá sách nhúng

const express = require("express");
const bookController = require("../controllers/book.controller");
const { authenticate, authorize } = require("../middlewares/auth.middleware");
const { uploadBookCover } = require("../middlewares/upload.middleware");

const router = express.Router();

// nhóm route công khai cho phép mọi người tra cứu sách và lấy danh mục thể loại
// lưu ý: đặt /categories trước /:maSach để express không hiểu nhầm "categories" là mã sách
router.get("/categories", bookController.getCategories);
router.get("/", bookController.getAll);
router.get("/:maSach", bookController.getByCode);

// nhóm route quản lý kho sách dành cho thủ thư và admin (có hỗ trợ upload ảnh bìa qua multer)
router.post(
  "/",
  authenticate,
  authorize("ThuThu", "Admin"),
  uploadBookCover,
  bookController.create
);
router.put(
  "/:maSach",
  authenticate,
  authorize("ThuThu", "Admin"),
  uploadBookCover,
  bookController.update
);
router.delete("/:maSach", authenticate, authorize("ThuThu", "Admin"), bookController.remove);

// nhóm route đánh giá nhúng trong đầu sách
router.post("/:maSach/reviews", authenticate, authorize("DocGia"), bookController.upsertReview);
router.delete(
  "/:maSach/reviews/:maDocGia",
  authenticate,
  authorize("DocGia", "ThuThu", "Admin"),
  bookController.deleteReview
);

module.exports = router;
