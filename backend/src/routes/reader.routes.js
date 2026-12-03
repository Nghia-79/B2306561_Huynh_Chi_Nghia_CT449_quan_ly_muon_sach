// file này khai báo các đường dẫn api cho độc giả dưới tiền tố /api/readers
// gồm nhóm kệ yêu thích cho độc giả và nhóm quản lý hồ sơ độc giả cho thủ thư/admin

const express = require("express");
const readerController = require("../controllers/reader.controller");
const { authenticate, authorize } = require("../middlewares/auth.middleware");

const router = express.Router();

// tất cả endpoint dưới /api/readers đều yêu cầu đăng nhập
router.use(authenticate);

// nhóm route kệ yêu thích dành cho độc giả (đặt trước /:maDocGia để không bị trùng đường dẫn)
router.get("/favorites", authorize("DocGia"), readerController.getMyFavorites);
router.post("/favorites/:maSach", authorize("DocGia"), readerController.addFavorite);
router.delete("/favorites/:maSach", authorize("DocGia"), readerController.removeFavorite);

// nhóm route quản lý độc giả dành cho thủ thư và quản trị viên
router.get("/", authorize("ThuThu", "Admin"), readerController.getAll);
router.get("/:maDocGia", authorize("ThuThu", "Admin"), readerController.getByCode);
router.patch("/:maDocGia/status", authorize("ThuThu", "Admin"), readerController.updateStatus);

module.exports = router;
