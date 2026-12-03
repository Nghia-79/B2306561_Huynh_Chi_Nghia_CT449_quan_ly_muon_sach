// file này khai báo các đường dẫn api cho quản lý nhân viên dưới tiền tố /api/staff
// toàn bộ các endpoint trong file này đều yêu cầu đăng nhập với vai trò Admin

const express = require("express");
const staffController = require("../controllers/staff.controller");
const { authenticate, authorize } = require("../middlewares/auth.middleware");

const router = express.Router();

// khóa toàn bộ nhóm route /api/staff chỉ cho quản trị viên (Admin) truy cập
router.use(authenticate, authorize("Admin"));

router.get("/", staffController.getAll);
router.post("/", staffController.create);
router.put("/:msnv", staffController.update);
router.patch("/:msnv/status", staffController.updateStatus);

module.exports = router;
