// file này xử lý nghiệp vụ quản lý độc giả (dành cho thủ thư/admin)
// và quản lý kệ sách yêu thích nhúng trực tiếp trong mảng SachYeuThich của collection docgia

const { COLLECTIONS, getCollection } = require("../config/db");
const ApiError = require("../utils/ApiError");

// thoát ký tự đặc biệt trước khi tạo regex tìm kiếm
function escapeRegex(text) {
  return String(text || "").replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

// tính điểm đánh giá trung bình cho mỗi sách trả về ở kệ yêu thích
function attachRatingSummary(book) {
  const reviews = Array.isArray(book.DanhGia) ? book.DanhGia : [];
  const total = reviews.length;
  const average =
    total > 0
      ? Number(
          (reviews.reduce((sum, item) => sum + Number(item.SoSao || 0), 0) / total).toFixed(1)
        )
      : 0;
  return {
    ...book,
    SoLuotDanhGia: total,
    DiemDanhGiaTB: average,
  };
}

// thủ thư / admin lấy danh sách độc giả kèm thống kê số phiếu đang mượn và tổng lượt mượn
async function listReaders(query = {}) {
  const search = String(query.search || "").trim();
  const status = String(query.TrangThai || "").trim();
  const page = Math.max(1, parseInt(query.page, 10) || 1);
  const limit = Math.min(100, Math.max(1, parseInt(query.limit, 10) || 15));
  const skip = (page - 1) * limit;

  const match = {};
  if (status && status !== "all") {
    match.TrangThai = status;
  }

  const pipeline = [
    { $match: match },
    // tạo trường HoTen đầy đủ để tìm kiếm thuận tiện cả họ lẫn tên
    {
      $addFields: {
        HoTen: {
          $trim: {
            input: {
              $concat: [{ $ifNull: ["$HoLot", ""] }, " ", { $ifNull: ["$Ten", ""] }],
            },
          },
        },
      },
    },
  ];

  if (search) {
    const regex = new RegExp(escapeRegex(search), "i");
    pipeline.push({
      $match: {
        $or: [
          { MaDocGia: regex },
          { HoTen: regex },
          { DienThoai: regex },
          { Email: regex },
          { DiaChi: regex },
        ],
      },
    });
  }

  // nối sang theodoimuonsach để thống kê số phiếu mượn của từng độc giả và ẩn mật khẩu
  pipeline.push(
    {
      $lookup: {
        from: COLLECTIONS.THEO_DOI_MUON_SACH,
        localField: "MaDocGia",
        foreignField: "MaDocGia",
        as: "borrows",
      },
    },
    {
      $addFields: {
        TongPhieuMuon: { $size: "$borrows" },
        DangMuonCount: {
          $size: {
            $filter: {
              input: "$borrows",
              as: "b",
              cond: { $in: ["$$b.TrangThai", ["ChoDuyet", "DangMuon"]] },
            },
          },
        },
      },
    },
    { $project: { Password: 0, borrows: 0 } },
    { $sort: { CreatedAt: -1, MaDocGia: 1 } },
    {
      $facet: {
        items: [{ $skip: skip }, { $limit: limit }],
        meta: [{ $count: "total" }],
      },
    }
  );

  const [result] = await getCollection(COLLECTIONS.DOC_GIA).aggregate(pipeline).toArray();
  const total = result?.meta?.[0]?.total || 0;

  return {
    items: result?.items || [],
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    },
  };
}

// thủ thư / admin xem hồ sơ chi tiết một độc giả kèm lịch sử mượn gần đây
async function getReaderByCode(maDocGia) {
  const code = String(maDocGia || "").trim().toUpperCase();
  const reader = await getCollection(COLLECTIONS.DOC_GIA).findOne(
    { MaDocGia: code },
    { projection: { Password: 0 } }
  );

  if (!reader) {
    throw new ApiError(404, `Không tìm thấy độc giả có mã ${code}.`);
  }

  // lấy thêm 20 phiếu mượn gần nhất của độc giả này kèm tên sách
  const recentBorrows = await getCollection(COLLECTIONS.THEO_DOI_MUON_SACH)
    .aggregate([
      { $match: { MaDocGia: code } },
      { $sort: { CreatedAt: -1 } },
      { $limit: 20 },
      {
        $lookup: {
          from: COLLECTIONS.SACH,
          localField: "MaSach",
          foreignField: "MaSach",
          as: "bookInfo",
        },
      },
      {
        $addFields: {
          TenSach: { $ifNull: [{ $arrayElemAt: ["$bookInfo.TenSach", 0] }, ""] },
        },
      },
      { $project: { bookInfo: 0 } },
    ])
    .toArray();

  return {
    ...reader,
    HoTen: `${reader.HoLot || ""} ${reader.Ten || ""}`.trim(),
    LichSuMuon: recentBorrows,
  };
}

// thủ thư / admin khóa hoặc mở khóa thẻ độc giả và tùy chọn đặt lại số lần vi phạm về 0
async function updateReaderStatus(maDocGia, payload = {}) {
  const code = String(maDocGia || "").trim().toUpperCase();
  const readersCol = getCollection(COLLECTIONS.DOC_GIA);

  const current = await readersCol.findOne({ MaDocGia: code });
  if (!current) {
    throw new ApiError(404, `Không tìm thấy độc giả có mã ${code}.`);
  }

  const updateSet = { UpdatedAt: new Date() };

  if (payload.TrangThai !== undefined) {
    if (!["HoatDong", "BiKhoa"].includes(payload.TrangThai)) {
      throw new ApiError(400, "Trạng thái thẻ chỉ chấp nhận HoatDong hoặc BiKhoa.");
    }
    updateSet.TrangThai = payload.TrangThai;
  }

  if (payload.resetViolations === true) {
    updateSet.SoLanViPham = 0;
  }

  const updated = await readersCol.findOneAndUpdate(
    { MaDocGia: code },
    { $set: updateSet },
    { returnDocument: "after", projection: { Password: 0 } }
  );

  return {
    ...updated,
    HoTen: `${updated.HoLot || ""} ${updated.Ten || ""}`.trim(),
  };
}

// độc giả lấy danh sách đầy đủ các cuốn sách trong kệ yêu thích (từ mảng SachYeuThich nhúng)
async function getMyFavorites(authUser) {
  const reader = await getCollection(COLLECTIONS.DOC_GIA).findOne(
    { MaDocGia: authUser.code },
    { projection: { SachYeuThich: 1 } }
  );

  if (!reader) {
    throw new ApiError(404, "Không tìm thấy hồ sơ độc giả.");
  }

  const codes = Array.isArray(reader.SachYeuThich) ? reader.SachYeuThich : [];
  if (codes.length === 0) {
    return [];
  }

  // truy vấn thông tin các đầu sách có mã nằm trong mảng SachYeuThich kèm tên nhà xuất bản
  const books = await getCollection(COLLECTIONS.SACH)
    .aggregate([
      { $match: { MaSach: { $in: codes } } },
      {
        $lookup: {
          from: COLLECTIONS.NHA_XUAT_BAN,
          localField: "MaNXB",
          foreignField: "MaNXB",
          as: "publisherInfo",
        },
      },
      {
        $addFields: {
          TenNXB: { $ifNull: [{ $arrayElemAt: ["$publisherInfo.TenNXB", 0] }, ""] },
        },
      },
      { $project: { publisherInfo: 0 } },
    ])
    .toArray();

  return books.map(attachRatingSummary);
}

// độc giả lưu một đầu sách vào mảng nhúng SachYeuThich bằng $addToSet (tự chống trùng)
async function addFavorite(authUser, maSach) {
  const code = String(maSach || "").trim().toUpperCase();

  const book = await getCollection(COLLECTIONS.SACH).findOne({ MaSach: code });
  if (!book) {
    throw new ApiError(404, `Không tìm thấy đầu sách có mã ${code}.`);
  }

  const updated = await getCollection(COLLECTIONS.DOC_GIA).findOneAndUpdate(
    { MaDocGia: authUser.code },
    {
      $addToSet: { SachYeuThich: code },
      $set: { UpdatedAt: new Date() },
    },
    { returnDocument: "after", projection: { SachYeuThich: 1 } }
  );

  return updated?.SachYeuThich || [];
}

// độc giả bỏ một đầu sách khỏi kệ yêu thích bằng $pull
async function removeFavorite(authUser, maSach) {
  const code = String(maSach || "").trim().toUpperCase();

  const updated = await getCollection(COLLECTIONS.DOC_GIA).findOneAndUpdate(
    { MaDocGia: authUser.code },
    {
      $pull: { SachYeuThich: code },
      $set: { UpdatedAt: new Date() },
    },
    { returnDocument: "after", projection: { SachYeuThich: 1 } }
  );

  return updated?.SachYeuThich || [];
}

module.exports = {
  listReaders,
  getReaderByCode,
  updateReaderStatus,
  getMyFavorites,
  addFavorite,
  removeFavorite,
};
