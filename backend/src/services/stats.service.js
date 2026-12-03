// file này tổng hợp số liệu thống kê cho trang chủ độc giả và trang dashboard quản trị
// sử dụng mongodb aggregation pipeline để tính kpi, biểu đồ 6 tháng gần nhất, top sách và danh sách quá hạn

const env = require("../config/env");
const { COLLECTIONS, getCollection } = require("../config/db");

const MS_PER_DAY = 24 * 60 * 60 * 1000;

// đưa thời gian về đầu ngày (00:00:00) để so sánh quá hạn chính xác theo ngày lịch
function startOfDay(date) {
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  return d;
}

// tính số ngày trễ hạn từ NgayHenTra đến hiện tại
function calculateLateDays(dueDate) {
  if (!dueDate) return 0;
  const diff = startOfDay(new Date()).getTime() - startOfDay(dueDate).getTime();
  return diff > 0 ? Math.floor(diff / MS_PER_DAY) : 0;
}

// tạo sẵn danh sách 6 tháng gần nhất (từ cũ đến mới) để biểu đồ luôn đủ 6 cột dù tháng đó chưa có phiếu
function buildLastSixMonths() {
  const now = new Date();
  const months = [];

  for (let i = 5; i >= 0; i -= 1) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const year = d.getFullYear();
    const month = d.getMonth() + 1;
    const monthKey = `${year}-${String(month).padStart(2, "0")}`;
    const label = `${String(month).padStart(2, "0")}/${year}`;
    months.push({ year, month, monthKey, label, count: 0 });
  }

  return months;
}

// thống kê công khai nhẹ cho trang chủ cổng độc giả (không cần đăng nhập)
async function getPublicSummary() {
  const booksCol = getCollection(COLLECTIONS.SACH);
  const publishersCol = getCollection(COLLECTIONS.NHA_XUAT_BAN);
  const readersCol = getCollection(COLLECTIONS.DOC_GIA);

  const [bookAgg, totalPublishers, totalReaders, categories] = await Promise.all([
    booksCol
      .aggregate([
        {
          $group: {
            _id: null,
            totalTitles: { $sum: 1 },
            totalCopies: { $sum: "$SoQuyen" },
            availableTitles: {
              $sum: { $cond: [{ $gt: ["$SoQuyen", 0] }, 1, 0] },
            },
          },
        },
      ])
      .toArray(),
    publishersCol.countDocuments(),
    readersCol.countDocuments(),
    booksCol.distinct("TheLoai"),
  ]);

  const bookStats = bookAgg[0] || { totalTitles: 0, totalCopies: 0, availableTitles: 0 };

  return {
    totalBookTitles: bookStats.totalTitles,
    totalBookCopies: bookStats.totalCopies,
    availableBookTitles: bookStats.availableTitles,
    totalPublishers,
    totalReaders,
    totalCategories: categories.filter(Boolean).length,
    maxActiveBorrows: env.borrowRules.maxActiveBorrows,
    borrowDays: env.borrowRules.borrowDays,
  };
}

// thống kê chi tiết cho trang dashboard của thủ thư và quản trị viên
async function getAdminOverview() {
  const booksCol = getCollection(COLLECTIONS.SACH);
  const publishersCol = getCollection(COLLECTIONS.NHA_XUAT_BAN);
  const readersCol = getCollection(COLLECTIONS.DOC_GIA);
  const borrowsCol = getCollection(COLLECTIONS.THEO_DOI_MUON_SACH);

  const todayStart = startOfDay(new Date());
  const monthsWindow = buildLastSixMonths();
  const sixMonthsStart = new Date(monthsWindow[0].year, monthsWindow[0].month - 1, 1);

  // chạy song song các truy vấn tổng hợp để tăng tốc độ tải dashboard
  const [
    bookAgg,
    totalPublishers,
    totalReaders,
    statusAgg,
    overdueCount,
    fineAgg,
    monthlyAgg,
    topBooks,
    overdueDocs,
  ] = await Promise.all([
    // tổng số đầu sách và tổng số quyển đang có trong kho
    booksCol
      .aggregate([
        {
          $group: {
            _id: null,
            totalTitles: { $sum: 1 },
            totalCopies: { $sum: "$SoQuyen" },
          },
        },
      ])
      .toArray(),

    publishersCol.countDocuments(),
    readersCol.countDocuments(),

    // đếm số lượng phiếu theo từng trạng thái cho biểu đồ tròn
    borrowsCol
      .aggregate([
        {
          $group: {
            _id: "$TrangThai",
            count: { $sum: 1 },
          },
        },
      ])
      .toArray(),

    // đếm số phiếu đang mượn nhưng đã quá hạn trả
    borrowsCol.countDocuments({
      TrangThai: "DangMuon",
      NgayHenTra: { $lt: todayStart },
    }),

    // tính tổng tiền phạt đã ghi nhận trên các phiếu đã trả
    borrowsCol
      .aggregate([
        { $match: { TrangThai: "DaTra", TienPhat: { $gt: 0 } } },
        { $group: { _id: null, totalFines: { $sum: "$TienPhat" } } },
      ])
      .toArray(),

    // thống kê số lượt đăng ký mượn theo từng tháng trong 6 tháng gần nhất
    borrowsCol
      .aggregate([
        { $match: { NgayDangKy: { $gte: sixMonthsStart } } },
        {
          $group: {
            _id: {
              year: { $year: "$NgayDangKy" },
              month: { $month: "$NgayDangKy" },
            },
            count: { $sum: 1 },
          },
        },
      ])
      .toArray(),

    // tìm top 5 đầu sách được mượn nhiều nhất (bỏ qua các phiếu đã hủy và bị từ chối)
    borrowsCol
      .aggregate([
        { $match: { TrangThai: { $in: ["ChoDuyet", "DangMuon", "DaTra"] } } },
        {
          $group: {
            _id: "$MaSach",
            borrowCount: { $sum: 1 },
          },
        },
        { $sort: { borrowCount: -1 } },
        { $limit: 5 },
        {
          $lookup: {
            from: COLLECTIONS.SACH,
            localField: "_id",
            foreignField: "MaSach",
            as: "bookInfo",
          },
        },
        {
          $project: {
            _id: 0,
            MaSach: "$_id",
            SoLuotMuon: "$borrowCount",
            TenSach: { $ifNull: [{ $arrayElemAt: ["$bookInfo.TenSach", 0] }, ""] },
            NguonGocTacGia: {
              $ifNull: [{ $arrayElemAt: ["$bookInfo.NguonGocTacGia", 0] }, ""],
            },
            HinhAnh: { $ifNull: [{ $arrayElemAt: ["$bookInfo.HinhAnh", 0] }, ""] },
            SoQuyen: { $ifNull: [{ $arrayElemAt: ["$bookInfo.SoQuyen", 0] }, 0] },
          },
        },
      ])
      .toArray(),

    // lấy danh sách tối đa 10 phiếu quá hạn lâu nhất để thủ thư ưu tiên nhắc trả
    borrowsCol
      .aggregate([
        {
          $match: {
            TrangThai: "DangMuon",
            NgayHenTra: { $lt: todayStart },
          },
        },
        { $sort: { NgayHenTra: 1 } },
        { $limit: 10 },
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
            DienThoaiDocGia: {
              $ifNull: [{ $arrayElemAt: ["$readerInfo.DienThoai", 0] }, ""],
            },
            TenSach: { $ifNull: [{ $arrayElemAt: ["$bookInfo.TenSach", 0] }, ""] },
          },
        },
        { $project: { readerInfo: 0, bookInfo: 0 } },
      ])
      .toArray(),
  ]);

  // gom phân bố trạng thái phiếu thành object đủ 5 trạng thái chuẩn
  const statusMap = {
    ChoDuyet: 0,
    DangMuon: 0,
    DaTra: 0,
    TuChoi: 0,
    DaHuy: 0,
  };
  for (const row of statusAgg) {
    if (Object.prototype.hasOwnProperty.call(statusMap, row._id)) {
      statusMap[row._id] = row.count;
    }
  }

  // điền dữ liệu lượt mượn vào khung 6 tháng gần nhất
  const monthLookup = new Map();
  for (const row of monthlyAgg) {
    const key = `${row._id.year}-${String(row._id.month).padStart(2, "0")}`;
    monthLookup.set(key, row.count);
  }
  const monthlyBorrows = monthsWindow.map((item) => ({
    monthKey: item.monthKey,
    label: item.label,
    count: monthLookup.get(item.monthKey) || 0,
  }));

  // gắn số ngày trễ và tiền phạt tạm tính cho từng phiếu quá hạn
  const overdueList = overdueDocs.map((doc) => {
    const lateDays = calculateLateDays(doc.NgayHenTra);
    return {
      ...doc,
      SoNgayTre: lateDays,
      TienPhatTamTinh: lateDays * env.borrowRules.lateFeePerDay,
    };
  });

  const bookStats = bookAgg[0] || { totalTitles: 0, totalCopies: 0 };

  return {
    kpi: {
      totalBookTitles: bookStats.totalTitles,
      totalBookCopies: bookStats.totalCopies,
      totalPublishers,
      totalReaders,
      pendingBorrows: statusMap.ChoDuyet,
      activeBorrows: statusMap.DangMuon,
      overdueBorrows: overdueCount,
      totalFines: fineAgg[0]?.totalFines || 0,
    },
    statusDistribution: statusMap,
    monthlyBorrows,
    topBooks,
    overdueList,
  };
}

module.exports = {
  getPublicSummary,
  getAdminOverview,
};
