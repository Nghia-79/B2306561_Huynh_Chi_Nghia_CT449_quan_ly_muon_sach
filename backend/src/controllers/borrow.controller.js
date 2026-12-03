// file này là tầng controller cho module theo dõi mượn sách (borrows)
// tiếp nhận request từ cả cổng độc giả và cổng quản trị rồi chuyển sang borrow.service xử lý

const borrowService = require("../services/borrow.service");

// độc giả gửi yêu cầu đăng ký mượn sách
async function create(req, res, next) {
  try {
    const item = await borrowService.createBorrowRequest(req.user, req.body);
    return res.status(201).json({
      success: true,
      message: "Gửi yêu cầu mượn sách thành công, vui lòng chờ thủ thư duyệt.",
      data: item,
    });
  } catch (err) {
    return next(err);
  }
}

// độc giả lấy danh sách phiếu mượn của bản thân
async function getMyBorrows(req, res, next) {
  try {
    const data = await borrowService.listMyBorrows(req.user, req.query);
    return res.json({
      success: true,
      data,
    });
  } catch (err) {
    return next(err);
  }
}

// độc giả hủy yêu cầu mượn đang chờ duyệt
async function cancelMyBorrow(req, res, next) {
  try {
    const item = await borrowService.cancelMyBorrow(req.params.id, req.user);
    return res.json({
      success: true,
      message: "Đã hủy yêu cầu mượn sách.",
      data: item,
    });
  } catch (err) {
    return next(err);
  }
}

// độc giả gia hạn phiếu đang mượn thêm 7 ngày
async function renewMyBorrow(req, res, next) {
  try {
    const item = await borrowService.renewMyBorrow(req.params.id, req.user);
    return res.json({
      success: true,
      message: "Gia hạn thời gian mượn sách thành công.",
      data: item,
    });
  } catch (err) {
    return next(err);
  }
}

// thủ thư / admin xem danh sách toàn bộ phiếu mượn
async function getAll(req, res, next) {
  try {
    const data = await borrowService.listAllBorrows(req.query);
    return res.json({
      success: true,
      data,
    });
  } catch (err) {
    return next(err);
  }
}

// thủ thư / admin duyệt yêu cầu mượn và bàn giao sách
async function approve(req, res, next) {
  try {
    const item = await borrowService.approveBorrow(req.params.id, req.user, req.body);
    return res.json({
      success: true,
      message: "Đã duyệt phiếu mượn và trừ tồn kho thành công.",
      data: item,
    });
  } catch (err) {
    return next(err);
  }
}

// thủ thư / admin từ chối yêu cầu mượn kèm lý do
async function reject(req, res, next) {
  try {
    const item = await borrowService.rejectBorrow(req.params.id, req.user, req.body);
    return res.json({
      success: true,
      message: "Đã từ chối yêu cầu mượn sách.",
      data: item,
    });
  } catch (err) {
    return next(err);
  }
}

// thủ thư / admin xác nhận độc giả đã trả sách
async function markReturned(req, res, next) {
  try {
    const item = await borrowService.returnBorrow(req.params.id, req.user, req.body);
    const fineText =
      item.TienPhat > 0
        ? ` (Trễ ${item.SoNgayTre} ngày, tiền phạt ${item.TienPhat.toLocaleString("vi-VN")}đ)`
        : "";
    return res.json({
      success: true,
      message: `Xác nhận trả sách và hoàn kho thành công.${fineText}`,
      data: item,
    });
  } catch (err) {
    return next(err);
  }
}

// thủ thư / admin tải file báo cáo csv danh sách phiếu mượn
async function exportCsv(req, res, next) {
  try {
    const csvContent = await borrowService.exportBorrowsCsv(req.query);
    const dateTag = new Date().toISOString().slice(0, 10);

    res.setHeader("Content-Type", "text/csv; charset=utf-8");
    res.setHeader(
      "Content-Disposition",
      `attachment; filename="bao-cao-muon-sach-${dateTag}.csv"`
    );
    return res.send(csvContent);
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  create,
  getMyBorrows,
  cancelMyBorrow,
  renewMyBorrow,
  getAll,
  approve,
  reject,
  markReturned,
  exportCsv,
};
