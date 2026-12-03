// file này khai báo các đường dẫn api cho nhà xuất bản dưới tiền tố /api/publishers
// cho phép mọi người xem danh sách để lọc sách, còn thêm/sửa/xóa chỉ dành cho thủ thư và admin

const express = require("express");
const publisherController = require("../controllers/publisher.controller");
const { authenticate, authorize } = require("../middlewares/auth.middleware");

const router = express.Router();

// route công khai để hiển thị danh mục nhà xuất bản ở cả cổng độc giả và quản trị
router.get("/", publisherController.getAll);
router.get("/:maNXB", publisherController.getByCode);

// route quản trị chỉ cho phép thủ thư (ThuThu) hoặc quản trị viên (Admin) thao tác
router.post("/", authenticate, authorize("ThuThu", "Admin"), publisherController.create);
router.put("/:maNXB", authenticate, authorize("ThuThu", "Admin"), publisherController.update);
router.delete("/:maNXB", authenticate, authorize("ThuThu", "Admin"), publisherController.remove);

module.exports = router;
