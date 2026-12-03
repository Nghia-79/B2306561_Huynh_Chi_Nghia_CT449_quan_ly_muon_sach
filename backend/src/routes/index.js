// file này gom toàn bộ các nhóm route con của backend lại vào một router tổng dưới tiền tố /api
// mỗi khi viết xong một module (auth, publishers, books...) ta sẽ gắn thêm vào đây

const express = require("express");

const router = express.Router();

// endpoint kiểm tra nhanh xem server backend đã chạy ổn định chưa
router.get("/health", (req, res) => {
  res.json({
    success: true,
    message: "API Hệ thống Quản lý Mượn Sách đang hoạt động bình thường.",
    timestamp: new Date().toISOString(),
  });
});

// các nhóm route nghiệp vụ sẽ được mở gắn dần ở giai đoạn 2 theo từng module:
// router.use("/auth", require("./auth.routes"));
// router.use("/publishers", require("./publisher.routes"));
// router.use("/books", require("./book.routes"));
// router.use("/borrows", require("./borrow.routes"));
// router.use("/readers", require("./reader.routes"));
// router.use("/staff", require("./staff.routes"));
// router.use("/stats", require("./stats.routes"));

module.exports = router;
