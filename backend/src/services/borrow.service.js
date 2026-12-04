// file này xử lý toàn bộ nghiệp vụ mượn - duyệt - từ chối - trả - gia hạn - hủy phiếu (collection theodoimuonsach)
// áp dụng cập nhật tồn kho nguyên tử ($inc), tính tiền phạt trễ hạn tự động và xuất báo cáo csv

const { ObjectId } = require("mongodb");
const env = require("../config/env");
const { COLLECTIONS, getCollection } = require("../config/db");
const ApiError = require("../utils/ApiError");

const MS_PER_DAY = 24 * 60 * 60 * 1000;

// kiểm tra và chuyển chuỗi id phiếu mượn sang ObjectId hợp lệ của mongodb
function parseObjectId(id) {
  if (!ObjectId.isValid(id)) {
    throw new ApiError(400, "Mã phiếu mượn không hợp lệ.");
  }
  return new ObjectId(id);
}

// hàm cộng thêm số ngày lịch vào một mốc thời gian
function addDays(date, days) {
  const result = new Date(date);
  result.setDate(result.getDate() + days);
  return result;
}

// đưa thời gian về đầu ngày (00:00:00) để tính đúng số ngày trễ theo ngày lịch
function startOfDay(date) {
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  return d;
}

// tính số ngày trả trễ so với hạn trả (nếu trả đúng hạn hoặc sớm hơn thì trả về 0)
function calculateLateDays(dueDate, compareDate = new Date()) {
  if (!dueDate) return 0;
  const diff = startOfDay(compareDate).getTime() - startOfDay(dueDate).getTime();
  return diff > 0 ? Math.floor(diff / MS_PER_DAY) : 0;
}

// thoát ký tự đặc biệt trước khi dùng regex tìm kiếm
function escapeRegex(text) {
  return String(text || "").replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

// gắn thêm các trường tính toán tiện hiển thị cho frontend (quá hạn, số ngày trễ, tiền phạt tạm tính)
function decorateBorrow(doc) {
  const isBorrowing = doc.TrangThai === "DangMuon";
  const lateDays = isBorrowing
    ? calculateLateDays(doc.NgayHenTra)
    : doc.TrangThai === "DaTra" && doc.NgayTra
      ? calculateLateDays(doc.NgayHenTra, doc.NgayTra)
      : 0;

  const isOverdue = isBorrowing && lateDays > 0;
  const estimatedFine = isOverdue
    ? lateDays * env.borrowRules.lateFeePerDay
    : Number(doc.TienPhat || 0);

  return {
    ...doc,
    QuaHan: isOverdue,
    SoNgayTre: lateDays,
    TienPhatTamTinh: estimatedFine,
  };
}

// hàm truy vấn chung kèm $lookup sang docgia, sach và nhanvien để hiển thị đầy đủ tên thay vì chỉ có mã
async function queryBorrows({
  match = {},
  search = "",
  overdueOnly = false,
  page = 1,
  limit = 15,
} = {}) {
  const safePage = Math.max(1, parseInt(page, 10) || 1);
  const safeLimit = Math.min(5000, Math.max(1, parseInt(limit, 10) || 15));
  const skip = (safePage - 1) * safeLimit;

  const baseMatch = { ...match };

  // nếu lọc riêng các phiếu đang quá hạn thì lấy trạng thái DangMuon có NgayHenTra nhỏ hơn đầu ngày hôm nay
  if (overdueOnly) {
    baseMatch.TrangThai = "DangMuon";
    baseMatch.NgayHenTra = { $lt: startOfDay(new Date()) };
  }

  const pipeline = [
    { $match: baseMatch },
    {
      $lookup: {
        from: COLLECTIONS.DOC_GIA,
        localField: "MaDocGia",
        foreignField: "MaDocGia",
        as: "readerInfo",
      },
    },
    {
      $lookup: {
        from: COLLECTIONS.SACH,
        localField: "MaSach",
        foreignField: "MaSach",
        as: "bookInfo",
      },
    },
    {
      $lookup: {
        from: COLLECTIONS.NHAN_VIEN,
        localField: "MSNV",
        foreignField: "MSNV",
        as: "staffInfo",
      },
    },
    {
      $addFields: {
        TenDocGia: {
          $trim: {
            input: {
              $concat: [
                { $ifNull: [{ $arrayElemAt: ["$readerInfo.HoLot", 0] }, ""] },
                " ",
                { $ifNull: [{ $arrayElemAt: ["$readerInfo.Ten", 0] }, ""] },
              ],
            },
          },
        },
        DienThoaiDocGia: { $ifNull: [{ $arrayElemAt: ["$readerInfo.DienThoai", 0] }, ""] },
        TenSach: { $ifNull: [{ $arrayElemAt: ["$bookInfo.TenSach", 0] }, ""] },
        HinhAnhSach: { $ifNull: [{ $arrayElemAt: ["$bookInfo.HinhAnh", 0] }, ""] },
        TacGiaSach: { $ifNull: [{ $arrayElemAt: ["$bookInfo.NguonGocTacGia", 0] }, ""] },
        TenNhanVien: { $ifNull: [{ $arrayElemAt: ["$staffInfo.HoTenNV", 0] }, ""] },
      },
    },
    { $project: { readerInfo: 0, bookInfo: 0, staffInfo: 0 } },
  ];

  // nếu có từ khóa tìm kiếm thì lọc trên các trường đã nối tên
  const trimmedSearch = String(search || "").trim();
  if (trimmedSearch) {
    const regex = new RegExp(escapeRegex(trimmedSearch), "i");
    pipeline.push({
      $match: {
        $or: [
          { MaDocGia: regex },
          { TenDocGia: regex },
          { DienThoaiDocGia: regex },
          { MaSach: regex },
          { TenSach: regex },
          { MSNV: regex },
          { GhiChu: regex },
        ],
      },
    });
  }

  // dùng $facet để vừa đếm tổng số bản ghi vừa cắt trang trong một lần truy vấn duy nhất
  pipeline.push(
    { $sort: { CreatedAt: -1 } },
    {
      $facet: {
        items: [{ $skip: skip }, { $limit: safeLimit }],
        meta: [{ $count: "total" }],
      },
    }
  );

  const [result] = await getCollection(COLLECTIONS.THEO_DOI_MUON_SACH)
    .aggregate(pipeline)
    .toArray();

  const total = result?.meta?.[0]?.total || 0;
  const items = (result?.items || []).map(decorateBorrow);

  return {
    items,
    pagination: {
      page: safePage,
      limit: safeLimit,
      total,
      totalPages: Math.max(1, Math.ceil(total / safeLimit)),
    },
  };
}

// độc giả gửi yêu cầu đăng ký mượn sách trực tuyến (phiếu mới ở trạng thái ChoDuyet)
async function createBorrowRequest(authUser, payload = {}) {
  const maSach = String(payload.MaSach || "").trim().toUpperCase();
  const ghiChu = String(payload.GhiChu || "").trim();

  if (!maSach) {
    throw new ApiError(400, "Vui lòng chọn đầu sách muốn mượn.");
  }
  if (ghiChu.length > 300) {
    throw new ApiError(400, "Ghi chú không được vượt quá 300 ký tự.");
  }

  const readersCol = getCollection(COLLECTIONS.DOC_GIA);
  const booksCol = getCollection(COLLECTIONS.SACH);
  const borrowsCol = getCollection(COLLECTIONS.THEO_DOI_MUON_SACH);

  // kiểm tra trạng thái thẻ độc giả
  const reader = await readersCol.findOne({ MaDocGia: authUser.code });
  if (!reader) {
    throw new ApiError(404, "Không tìm thấy hồ sơ độc giả.");
  }
  if (reader.TrangThai === "BiKhoa") {
    throw new ApiError(403, "Thẻ độc giả đang bị khóa, không thể đăng ký mượn sách.");
  }

  // kiểm tra hạn mức tối đa số phiếu đang hoạt động (mặc định 3 phiếu)
  const activeCount = await borrowsCol.countDocuments({
    MaDocGia: authUser.code,
    TrangThai: { $in: ["ChoDuyet", "DangMuon"] },
  });
  if (activeCount >= env.borrowRules.maxActiveBorrows) {
    throw new ApiError(
      400,
      `Bạn đã đạt giới hạn tối đa ${env.borrowRules.maxActiveBorrows} phiếu đang chờ duyệt hoặc đang mượn.`
    );
  }

  // không cho độc giả đăng ký trùng 1 đầu sách khi đang giữ hoặc đang chờ duyệt sách đó
  const duplicateActive = await borrowsCol.findOne({
    MaDocGia: authUser.code,
    MaSach: maSach,
    TrangThai: { $in: ["ChoDuyet", "DangMuon"] },
  });
  if (duplicateActive) {
    throw new ApiError(409, "Bạn đang chờ duyệt hoặc đang mượn đầu sách này rồi.");
  }

  // kiểm tra đầu sách tồn tại và còn tồn kho
  const book = await booksCol.findOne({ MaSach: maSach });
  if (!book) {
    throw new ApiError(404, `Không tìm thấy đầu sách có mã ${maSach}.`);
  }
  if (Number(book.SoQuyen || 0) <= 0) {
    throw new ApiError(400, `Đầu sách "${book.TenSach}" hiện đã tạm hết trong kho.`);
  }

  const now = new Date();
  const newBorrow = {
    MaDocGia: authUser.code,
    MaSach: maSach,
    MSNV: null,
    NgayDangKy: now,
    NgayMuon: null,
    NgayHenTra: null,
    NgayTra: null,
    TrangThai: "ChoDuyet",
    SoLanGiaHan: 0,
    TienPhat: 0,
    GhiChu: ghiChu,
    CreatedAt: now,
    UpdatedAt: now,
  };

  const result = await borrowsCol.insertOne(newBorrow);
  return decorateBorrow({
    ...newBorrow,
    _id: result.insertedId,
    TenSach: book.TenSach,
    HinhAnhSach: book.HinhAnh,
  });
}

// độc giả xem danh sách phiếu mượn của chính mình (có lọc theo tab trạng thái)
async function listMyBorrows(authUser, query = {}) {
  const match = { MaDocGia: authUser.code };
  const status = String(query.TrangThai || "").trim();

  // hỗ trợ nhóm "history" gom 3 trạng thái đã kết thúc cho giao diện tab của độc giả
  if (status === "history") {
    match.TrangThai = { $in: ["DaTra", "TuChoi", "DaHuy"] };
  } else if (status && status !== "all") {
    match.TrangThai = status;
  }

  return queryBorrows({
    match,
    search: query.search,
    page: query.page,
    limit: query.limit || 10,
  });
}

// độc giả tự hủy yêu cầu mượn khi thủ thư chưa duyệt (chỉ hủy được ở trạng thái ChoDuyet)
async function cancelMyBorrow(borrowId, authUser) {
  const id = parseObjectId(borrowId);
  const borrowsCol = getCollection(COLLECTIONS.THEO_DOI_MUON_SACH);

  const borrow = await borrowsCol.findOne({ _id: id, MaDocGia: authUser.code });
  if (!borrow) {
    throw new ApiError(404, "Không tìm thấy phiếu mượn của bạn.");
  }
  if (borrow.TrangThai !== "ChoDuyet") {
    throw new ApiError(400, "Chỉ có thể hủy phiếu khi đang ở trạng thái Chờ duyệt.");
  }

  const updated = await borrowsCol.findOneAndUpdate(
    { _id: id, MaDocGia: authUser.code, TrangThai: "ChoDuyet" },
    { $set: { TrangThai: "DaHuy", UpdatedAt: new Date() } },
    { returnDocument: "after" }
  );

  if (!updated) {
    throw new ApiError(409, "Trạng thái phiếu đã thay đổi, vui lòng tải lại trang.");
  }

  return decorateBorrow(updated);
}

// độc giả gia hạn thêm 7 ngày (tối đa 1 lần, chỉ áp dụng khi đang mượn và chưa quá hạn)
async function renewMyBorrow(borrowId, authUser) {
  const id = parseObjectId(borrowId);
  const borrowsCol = getCollection(COLLECTIONS.THEO_DOI_MUON_SACH);

  const borrow = await borrowsCol.findOne({ _id: id, MaDocGia: authUser.code });
  if (!borrow) {
    throw new ApiError(404, "Không tìm thấy phiếu mượn của bạn.");
  }
  if (borrow.TrangThai !== "DangMuon") {
    throw new ApiError(400, "Chỉ có thể gia hạn phiếu đang ở trạng thái Đang mượn.");
  }
  if (Number(borrow.SoLanGiaHan || 0) >= 1) {
    throw new ApiError(400, "Phiếu mượn này đã được gia hạn tối đa 1 lần.");
  }
  if (calculateLateDays(borrow.NgayHenTra) > 0) {
    throw new ApiError(400, "Không thể gia hạn phiếu đã quá hạn trả, vui lòng mang sách đến thư viện.");
  }

  const newDueDate = addDays(borrow.NgayHenTra, env.borrowRules.renewDays);
  const updated = await borrowsCol.findOneAndUpdate(
    { _id: id, MaDocGia: authUser.code, TrangThai: "DangMuon", SoLanGiaHan: { $lt: 1 } },
    {
      $set: {
        NgayHenTra: newDueDate,
        SoLanGiaHan: Number(borrow.SoLanGiaHan || 0) + 1,
        UpdatedAt: new Date(),
      },
    },
    { returnDocument: "after" }
  );

  if (!updated) {
    throw new ApiError(409, "Không thể gia hạn phiếu lúc này, vui lòng tải lại trang.");
  }

  return decorateBorrow(updated);
}

// thủ thư / admin xem toàn bộ danh sách phiếu mượn của hệ thống
async function listAllBorrows(query = {}) {
  const match = {};
  const status = String(query.TrangThai || "").trim();
  const maDocGia = String(query.MaDocGia || "").trim().toUpperCase();
  const maSach = String(query.MaSach || "").trim().toUpperCase();
  const overdueOnly = String(query.overdueOnly || "").toLowerCase() === "true";

  // hỗ trợ lọc theo nhóm "active" (cần xử lý) và "history" (đã hoàn tất) cho giao diện quản trị
  if (status === "active") {
    match.TrangThai = { $in: ["ChoDuyet", "DangMuon"] };
  } else if (status === "history") {
    match.TrangThai = { $in: ["DaTra", "TuChoi", "DaHuy"] };
  } else if (status && status !== "all") {
    match.TrangThai = status;
  }
  if (maDocGia) {
    match.MaDocGia = maDocGia;
  }
  if (maSach) {
    match.MaSach = maSach;
  }

  return queryBorrows({
    match,
    search: query.search,
    overdueOnly,
    page: query.page,
    limit: query.limit || 15,
  });
}

// thủ thư / admin duyệt phiếu mượn: trừ tồn kho nguyên tử và chuyển trạng thái sang DangMuon
async function approveBorrow(borrowId, authUser, payload = {}) {
  const id = parseObjectId(borrowId);
  const borrowsCol = getCollection(COLLECTIONS.THEO_DOI_MUON_SACH);
  const booksCol = getCollection(COLLECTIONS.SACH);
  const readersCol = getCollection(COLLECTIONS.DOC_GIA);

  const borrow = await borrowsCol.findOne({ _id: id });
  if (!borrow) {
    throw new ApiError(404, "Không tìm thấy phiếu mượn.");
  }
  if (borrow.TrangThai !== "ChoDuyet") {
    throw new ApiError(400, "Chỉ có thể duyệt phiếu đang ở trạng thái Chờ duyệt.");
  }

  // kiểm tra lại thẻ độc giả trước khi giao sách
  const reader = await readersCol.findOne({ MaDocGia: borrow.MaDocGia });
  if (!reader || reader.TrangThai === "BiKhoa") {
    throw new ApiError(400, "Thẻ độc giả không tồn tại hoặc đang bị khóa, không thể duyệt.");
  }

  const now = new Date();

  // trừ tồn kho nguyên tử (atomic update) với điều kiện SoQuyen > 0 để chống mượn âm kho
  const decrementedBook = await booksCol.findOneAndUpdate(
    { MaSach: borrow.MaSach, SoQuyen: { $gt: 0 } },
    { $inc: { SoQuyen: -1 }, $set: { UpdatedAt: now } },
    { returnDocument: "after" }
  );

  if (!decrementedBook) {
    throw new ApiError(409, "Đầu sách này hiện đã hết trong kho, không thể duyệt mượn.");
  }

  const dueDate = addDays(now, env.borrowRules.borrowDays);
  const note =
    payload.GhiChu !== undefined ? String(payload.GhiChu || "").trim() : borrow.GhiChu;

  // cập nhật trạng thái phiếu có ràng buộc vẫn đang là ChoDuyet để tránh duyệt trùng
  const updated = await borrowsCol.findOneAndUpdate(
    { _id: id, TrangThai: "ChoDuyet" },
    {
      $set: {
        MSNV: authUser.code,
        NgayMuon: now,
        NgayHenTra: dueDate,
        TrangThai: "DangMuon",
        GhiChu: note,
        UpdatedAt: now,
      },
    },
    { returnDocument: "after" }
  );

  // nếu có người khác vừa xử lý phiếu này trước tích tắc thì hoàn trả lại tồn kho ngay
  if (!updated) {
    await booksCol.updateOne(
      { MaSach: borrow.MaSach },
      { $inc: { SoQuyen: 1 }, $set: { UpdatedAt: new Date() } }
    );
    throw new ApiError(409, "Phiếu mượn này đã được xử lý trước đó, vui lòng tải lại danh sách.");
  }

  return decorateBorrow(updated);
}

// thủ thư / admin từ chối yêu cầu mượn kèm lý do rõ ràng
async function rejectBorrow(borrowId, authUser, payload = {}) {
  const id = parseObjectId(borrowId);
  const reason = String(payload.GhiChu || payload.lyDo || "").trim();

  if (!reason) {
    throw new ApiError(400, "Vui lòng nhập lý do từ chối phiếu mượn.");
  }

  const borrowsCol = getCollection(COLLECTIONS.THEO_DOI_MUON_SACH);
  const borrow = await borrowsCol.findOne({ _id: id });
  if (!borrow) {
    throw new ApiError(404, "Không tìm thấy phiếu mượn.");
  }
  if (borrow.TrangThai !== "ChoDuyet") {
    throw new ApiError(400, "Chỉ có thể từ chối phiếu đang ở trạng thái Chờ duyệt.");
  }

  const updated = await borrowsCol.findOneAndUpdate(
    { _id: id, TrangThai: "ChoDuyet" },
    {
      $set: {
        MSNV: authUser.code,
        TrangThai: "TuChoi",
        GhiChu: reason,
        UpdatedAt: new Date(),
      },
    },
    { returnDocument: "after" }
  );

  if (!updated) {
    throw new ApiError(409, "Phiếu mượn đã thay đổi trạng thái, vui lòng tải lại.");
  }

  return decorateBorrow(updated);
}

// thủ thư / admin xác nhận độc giả đã trả sách: cộng hoàn kho, tự tính tiền phạt và tăng số lần vi phạm nếu trễ
async function returnBorrow(borrowId, authUser, payload = {}) {
  const id = parseObjectId(borrowId);
  const borrowsCol = getCollection(COLLECTIONS.THEO_DOI_MUON_SACH);
  const booksCol = getCollection(COLLECTIONS.SACH);
  const readersCol = getCollection(COLLECTIONS.DOC_GIA);

  const borrow = await borrowsCol.findOne({ _id: id });
  if (!borrow) {
    throw new ApiError(404, "Không tìm thấy phiếu mượn.");
  }
  if (borrow.TrangThai !== "DangMuon") {
    throw new ApiError(400, "Chỉ có thể xác nhận trả cho phiếu đang ở trạng thái Đang mượn.");
  }

  const now = new Date();
  const lateDays = calculateLateDays(borrow.NgayHenTra, now);
  const tienPhat = lateDays * env.borrowRules.lateFeePerDay;
  const note =
    payload.GhiChu !== undefined ? String(payload.GhiChu || "").trim() : borrow.GhiChu;

  const updated = await borrowsCol.findOneAndUpdate(
    { _id: id, TrangThai: "DangMuon" },
    {
      $set: {
        MSNV: authUser.code,
        NgayTra: now,
        TrangThai: "DaTra",
        TienPhat: tienPhat,
        GhiChu: note,
        UpdatedAt: now,
      },
    },
    { returnDocument: "after" }
  );

  if (!updated) {
    throw new ApiError(409, "Phiếu mượn đã được xác nhận trả trước đó.");
  }

  // cộng hoàn lại 1 quyển vào kho sách
  await booksCol.updateOne(
    { MaSach: borrow.MaSach },
    { $inc: { SoQuyen: 1 }, $set: { UpdatedAt: now } }
  );

  // nếu độc giả trả trễ hạn thì tự động tăng số lần vi phạm lên 1
  if (lateDays > 0) {
    await readersCol.updateOne(
      { MaDocGia: borrow.MaDocGia },
      { $inc: { SoLanViPham: 1 }, $set: { UpdatedAt: now } }
    );
  }

  return decorateBorrow(updated);
}

// hàm định dạng 1 ô dữ liệu csv an toàn và định dạng ngày việt nam để mở đẹp bằng excel
function csvCell(value) {
  const str = String(value ?? "").replace(/"/g, '""');
  return `"${str}"`;
}

function formatDateVN(date) {
  if (!date) return "";
  const d = new Date(date);
  if (Number.isNaN(d.getTime())) return "";
  const day = String(d.getDate()).padStart(2, "0");
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const year = d.getFullYear();
  return `${day}/${month}/${year}`;
}

// xuất danh sách phiếu mượn thành chuỗi csv chuẩn utf-8 bom để mở không bị lỗi font tiếng việt trên excel
async function exportBorrowsCsv(query = {}) {
  const { items } = await listAllBorrows({ ...query, page: 1, limit: 5000 });

  const statusLabels = {
    ChoDuyet: "Chờ duyệt",
    DangMuon: "Đang mượn",
    DaTra: "Đã trả",
    TuChoi: "Từ chối",
    DaHuy: "Đã hủy",
  };

  const headers = [
    "Mã độc giả",
    "Tên độc giả",
    "Số điện thoại",
    "Mã sách",
    "Tên sách",
    "Nhân viên xử lý",
    "Ngày đăng ký",
    "Ngày mượn",
    "Hạn trả",
    "Ngày trả",
    "Trạng thái",
    "Quá hạn",
    "Tiền phạt (VNĐ)",
    "Ghi chú",
  ];

  const rows = items.map((item) => [
    item.MaDocGia,
    item.TenDocGia,
    item.DienThoaiDocGia,
    item.MaSach,
    item.TenSach,
    item.MSNV ? `${item.MSNV} - ${item.TenNhanVien}` : "",
    formatDateVN(item.NgayDangKy),
    formatDateVN(item.NgayMuon),
    formatDateVN(item.NgayHenTra),
    formatDateVN(item.NgayTra),
    statusLabels[item.TrangThai] || item.TrangThai,
    item.QuaHan ? `Quá hạn ${item.SoNgayTre} ngày` : "Không",
    item.TienPhatTamTinh || 0,
    item.GhiChu || "",
  ]);

  const lines = [
    headers.map(csvCell).join(","),
    ...rows.map((row) => row.map(csvCell).join(",")),
  ];

  // thêm ký tự BOM (\uFEFF) ở đầu để excel nhận diện đúng bảng mã utf-8 tiếng việt
  return `\uFEFF${lines.join("\r\n")}`;
}

module.exports = {
  createBorrowRequest,
  listMyBorrows,
  cancelMyBorrow,
  renewMyBorrow,
  listAllBorrows,
  approveBorrow,
  rejectBorrow,
  returnBorrow,
  exportBorrowsCsv,
};
