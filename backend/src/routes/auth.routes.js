// file này khai báo các đường dẫn api cho nhóm xác thực dưới tiền tố /api/auth
// phân tách rõ các route công khai (đăng ký/đăng nhập) và các route cần token đăng nhập

const express = require("express");
const authController = require("../controllers/auth.controller");
const { authenticate } = require("../middlewares/auth.middleware");

const router = express.Router();

// nhóm route công khai không cần token
router.post("/reader/register", authController.registerReader);
router.post("/reader/login", authController.loginReader);
router.post("/staff/login", authController.loginStaff);

// nhóm route yêu cầu đã đăng nhập hợp lệ (đính kèm Bearer token)
router.get("/me", authenticate, authController.getMe);
router.put("/me", authenticate, authController.updateMe);
router.put("/change-password", authenticate, authController.changePassword);

module.exports = router;
