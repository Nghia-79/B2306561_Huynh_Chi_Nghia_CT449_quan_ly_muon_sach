// file này xử lý nghiệp vụ quản lý kho sách (collection sach)
// gồm: tìm kiếm/lọc/phân trang, lấy danh sách thể loại, crud sách kèm upload ảnh bìa, và đánh giá nhúng (embedding)

const fs = require("fs");
const path = require("path");
const { COLLECTIONS, getCollection } = require("../config/db");
const { BOOKS_UPLOAD_DIR } = require("../middlewares/upload.middleware");
const ApiError = require("../utils/ApiError");
const { generateCode } = require("../utils/codeGenerator");

// hàm thoát ký tự đặc biệt trước khi đưa vào regex tìm kiếm
function escapeRegex(text) {
  return String(text || "").replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

// hàm xóa file ảnh bìa cũ trên ổ đĩa local khi đổi ảnh hoặc xóa sách (tránh rác ổ cứng)
function removeLocalCover(imageUrl) {
  if (!imageUrl || !String(imageUrl).startsWith("/uploads/books/")) {
    return;
  }
  const fileName = path.basename(imageUrl);
  const fullPath = path.join(BOOKS_UPLOAD_DIR, fileName);
  if (fs.existsSync(fullPath)) {
    try {
      fs.unlinkSync(fullPath);
    } catch (_) {
      // bỏ qua lỗi xóa file phụ để không làm gián đoạn nghiệp vụ chính
    }
  }
}

// hàm tính điểm đánh giá trung bình và tổng số lượt đánh giá từ mảng DanhGia nhúng trong sach
function enrichBookWithRatings(book) {
  const reviews = Array.isArray(book.DanhGia) ? book.DanhGia : [];
  const totalReviews = reviews.length;
  const averageRating =
    totalReviews > 0
      ? Number(
          (
            reviews.reduce((sum, item) => sum + Number(item.SoSao || 0), 0) / totalReviews
          ).toFixed(1)
        )
      : 0;

  // sắp xếp đánh giá mới nhất lên đầu
  const sortedReviews = [...reviews].sort(
    (a, b) => new Date(b.NgayCapNhat || b.NgayTao || 0) - new Date(a.NgayCapNhat || a.NgayTao || 0)
  );

  return {
    ...book,
    DanhGia: sortedReviews,
    SoLuotDanhGia: totalReviews,
    DiemDanhGiaTB: averageRating,
  };
}

// hàm kiểm tra và chuẩn hóa dữ liệu số cho đơn giá, số quyển và năm xuất bản
function parseNumberField(value, fieldLabel, { min = 0, max = Infinity, integer = false } = {}) {
  const num = Number(value);
  if (!Number.isFinite(num)) {
    throw new ApiError(400, `${fieldLabel} phải là một số hợp lệ.`);
  }
  if (integer && !Number.isInteger(num)) {
    throw new ApiError(400, `${fieldLabel} phải là số nguyên.`);
  }
  if (num < min || num > max) {
    throw new ApiError(400, `${fieldLabel} nằm ngoài khoảng hợp lệ.`);
  }
  return num;
}

// lấy danh sách sách có hỗ trợ tìm kiếm, lọc theo nxb/thể loại/năm/tồn kho, sắp xếp và phân trang
async function listBooks(query = {}) {
  const search = String(query.search || "").trim();
  const maNXB = String(query.MaNXB || "").trim().toUpperCase();
  const theLoai = String(query.TheLoai || "").trim();
  const namXuatBan = query.NamXuatBan ? Number(query.NamXuatBan) : null;
  const inStock = String(query.inStock || "").toLowerCase() === "true";
  const sortKey = String(query.sort || "newest").trim();

  const page = Math.max(1, parseInt(query.page, 10) || 1);
  const limit = Math.min(100, Math.max(1, parseInt(query.limit, 10) || 12));
  const skip = (page - 1) * limit;

  // xây dựng điều kiện lọc $match
  const match = {};
  if (search) {
    const regex = new RegExp(escapeRegex(search), "i");
    match.$or = [
      { MaSach: regex },
      { TenSach: regex },
      { NguonGocTacGia: regex },
      { TheLoai: regex },
    ];
  }
  if (maNXB) {
    match.MaNXB = maNXB;
  }
  if (theLoai) {
    match.TheLoai = theLoai;
  }
  if (Number.isInteger(namXuatBan) && namXuatBan > 0) {
    match.NamXuatBan = namXuatBan;
  }
  if (inStock) {
    match.SoQuyen = { $gt: 0 };
  }

  // ánh xạ khóa sắp xếp từ frontend sang cú pháp sort của mongodb
  const sortMap = {
    newest: { CreatedAt: -1, MaSach: -1 },
    oldest: { CreatedAt: 1, MaSach: 1 },
    price_asc: { DonGia: 1, TenSach: 1 },
    price_desc: { DonGia: -1, TenSach: 1 },
    title_asc: { TenSach: 1 },
    stock_desc: { SoQuyen: -1, TenSach: 1 },
  };
  const sortStage = sortMap[sortKey] || sortMap.newest;

  const booksCol = getCollection(COLLECTIONS.SACH);
  const total = await booksCol.countDocuments(match);

  // dùng $lookup nối sang collection nhaxuatban để lấy tên nhà xuất bản hiển thị luôn
  const rawItems = await booksCol
    .aggregate([
      { $match: match },
      { $sort: sortStage },
      { $skip: skip },
      { $limit: limit },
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
          DiaChiNXB: { $ifNull: [{ $arrayElemAt: ["$publisherInfo.DiaChi", 0] }, ""] },
        },
      },
      { $project: { publisherInfo: 0 } },
    ])
    .toArray();

  const items = rawItems.map(enrichBookWithRatings);

  return {
    items,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    },
  };
}

// lấy danh sách các thể loại sách đang có (không trùng lặp) bằng lệnh distinct của mongodb
async function listCategories() {
  const categories = await getCollection(COLLECTIONS.SACH).distinct("TheLoai");
  return categories
    .map((item) => String(item || "").trim())
    .filter(Boolean)
    .sort((a, b) => a.localeCompare(b, "vi"));
}

// lấy chi tiết một đầu sách theo mã MaSach kèm thông tin nhà xuất bản và danh sách đánh giá
async function getBookByCode(maSach) {
  const code = String(maSach || "").trim().toUpperCase();
  const docs = await getCollection(COLLECTIONS.SACH)
    .aggregate([
      { $match: { MaSach: code } },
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
          DiaChiNXB: { $ifNull: [{ $arrayElemAt: ["$publisherInfo.DiaChi", 0] }, ""] },
        },
      },
      { $project: { publisherInfo: 0 } },
    ])
    .toArray();

  if (!docs.length) {
    throw new ApiError(404, `Không tìm thấy đầu sách có mã ${code}.`);
  }

  return enrichBookWithRatings(docs[0]);
}

// thêm mới đầu sách vào kho, có kiểm tra nhà xuất bản tồn tại và hỗ trợ upload ảnh bìa local
async function createBook(payload = {}, uploadedFile = null) {
  try {
    const tenSach = String(payload.TenSach || "").trim();
    const maNXB = String(payload.MaNXB || "").trim().toUpperCase();
    const nguonGocTacGia = String(payload.NguonGocTacGia || "").trim();
    const theLoai = String(payload.TheLoai || "").trim() || "Tổng hợp";
    const moTa = String(payload.MoTa || "").trim();

    if (!tenSach) {
      throw new ApiError(400, "Vui lòng nhập tên sách.");
    }
    if (!maNXB) {
      throw new ApiError(400, "Vui lòng chọn nhà xuất bản.");
    }

    const currentYear = new Date().getFullYear();
    const donGia = parseNumberField(payload.DonGia, "Đơn giá", { min: 0 });
    const soQuyen = parseNumberField(payload.SoQuyen, "Số quyển", { min: 0, integer: true });
    const namXuatBan = parseNumberField(payload.NamXuatBan, "Năm xuất bản", {
      min: 1800,
      max: currentYear + 1,
      integer: true,
    });

    // kiểm tra mã nhà xuất bản có thật trong collection nhaxuatban hay không
    const publisher = await getCollection(COLLECTIONS.NHA_XUAT_BAN).findOne({ MaNXB: maNXB });
    if (!publisher) {
      throw new ApiError(400, `Nhà xuất bản có mã ${maNXB} không tồn tại.`);
    }

    const maSach = await generateCode(COLLECTIONS.SACH, "MaSach", "S", 3);
    const now = new Date();
    const hinhAnh = uploadedFile
      ? `/uploads/books/${uploadedFile.filename}`
      : String(payload.HinhAnh || "").trim();

    const newBook = {
      MaSach: maSach,
      TenSach: tenSach,
      DonGia: donGia,
      SoQuyen: soQuyen,
      NamXuatBan: namXuatBan,
      MaNXB: maNXB,
      NguonGocTacGia: nguonGocTacGia,
      TheLoai: theLoai,
      HinhAnh: hinhAnh,
      MoTa: moTa,
      DanhGia: [],
      CreatedAt: now,
      UpdatedAt: now,
    };

    const result = await getCollection(COLLECTIONS.SACH).insertOne(newBook);
    return enrichBookWithRatings({
      ...newBook,
      _id: result.insertedId,
      TenNXB: publisher.TenNXB,
      DiaChiNXB: publisher.DiaChi,
    });
  } catch (err) {
    // nếu dữ liệu nhập lỗi mà multer đã lỡ ghi file ảnh thì xóa file vừa upload đi
    if (uploadedFile) {
      removeLocalCover(`/uploads/books/${uploadedFile.filename}`);
    }
    throw err;
  }
}

// cập nhật thông tin đầu sách theo MaSach (có thể thay ảnh bìa mới)
async function updateBook(maSach, payload = {}, uploadedFile = null) {
  try {
    const code = String(maSach || "").trim().toUpperCase();
    const booksCol = getCollection(COLLECTIONS.SACH);
    const current = await booksCol.findOne({ MaSach: code });

    if (!current) {
      throw new ApiError(404, `Không tìm thấy đầu sách có mã ${code}.`);
    }

    const tenSach =
      payload.TenSach !== undefined ? String(payload.TenSach).trim() : current.TenSach;
    const maNXB =
      payload.MaNXB !== undefined ? String(payload.MaNXB).trim().toUpperCase() : current.MaNXB;
    const nguonGocTacGia =
      payload.NguonGocTacGia !== undefined
        ? String(payload.NguonGocTacGia).trim()
        : current.NguonGocTacGia;
    const theLoai =
      payload.TheLoai !== undefined
        ? String(payload.TheLoai).trim() || "Tổng hợp"
        : current.TheLoai;
    const moTa = payload.MoTa !== undefined ? String(payload.MoTa).trim() : current.MoTa;

    if (!tenSach) {
      throw new ApiError(400, "Tên sách không được để trống.");
    }

    const currentYear = new Date().getFullYear();
    const donGia =
      payload.DonGia !== undefined
        ? parseNumberField(payload.DonGia, "Đơn giá", { min: 0 })
        : current.DonGia;
    const soQuyen =
      payload.SoQuyen !== undefined
        ? parseNumberField(payload.SoQuyen, "Số quyển", { min: 0, integer: true })
        : current.SoQuyen;
    const namXuatBan =
      payload.NamXuatBan !== undefined
        ? parseNumberField(payload.NamXuatBan, "Năm xuất bản", {
            min: 1800,
            max: currentYear + 1,
            integer: true,
          })
        : current.NamXuatBan;

    // kiểm tra nhà xuất bản mới có tồn tại không nếu có thay đổi MaNXB
    if (maNXB !== current.MaNXB) {
      const publisher = await getCollection(COLLECTIONS.NHA_XUAT_BAN).findOne({ MaNXB: maNXB });
      if (!publisher) {
        throw new ApiError(400, `Nhà xuất bản có mã ${maNXB} không tồn tại.`);
      }
    }

    const updateSet = {
      TenSach: tenSach,
      DonGia: donGia,
      SoQuyen: soQuyen,
      NamXuatBan: namXuatBan,
      MaNXB: maNXB,
      NguonGocTacGia: nguonGocTacGia,
      TheLoai: theLoai,
      MoTa: moTa,
      UpdatedAt: new Date(),
    };

    const oldCover = current.HinhAnh;
    if (uploadedFile) {
      updateSet.HinhAnh = `/uploads/books/${uploadedFile.filename}`;
    } else if (payload.HinhAnh !== undefined) {
      updateSet.HinhAnh = String(payload.HinhAnh || "").trim();
    }

    await booksCol.updateOne({ MaSach: code }, { $set: updateSet });

    // nếu đã upload ảnh bìa mới thành công thì xóa ảnh bìa cũ trên ổ đĩa
    if (uploadedFile && oldCover && oldCover !== updateSet.HinhAnh) {
      removeLocalCover(oldCover);
    }

    return getBookByCode(code);
  } catch (err) {
    if (uploadedFile) {
      removeLocalCover(`/uploads/books/${uploadedFile.filename}`);
    }
    throw err;
  }
}

// xóa đầu sách khỏi kho, chặn xóa nếu đang có phiếu chờ duyệt hoặc đang mượn sách này
async function deleteBook(maSach) {
  const code = String(maSach || "").trim().toUpperCase();
  const booksCol = getCollection(COLLECTIONS.SACH);
  const current = await booksCol.findOne({ MaSach: code });

  if (!current) {
    throw new ApiError(404, `Không tìm thấy đầu sách có mã ${code}.`);
  }

  // kiểm tra ràng buộc phiếu mượn đang hoạt động
  const activeBorrows = await getCollection(COLLECTIONS.THEO_DOI_MUON_SACH).countDocuments({
    MaSach: code,
    TrangThai: { $in: ["ChoDuyet", "DangMuon"] },
  });

  if (activeBorrows > 0) {
    throw new ApiError(
      409,
      `Không thể xóa sách "${current.TenSach}" vì đang có ${activeBorrows} phiếu chờ duyệt hoặc đang mượn.`
    );
  }

  await booksCol.deleteOne({ MaSach: code });
  removeLocalCover(current.HinhAnh);
  return { MaSach: code };
}

// độc giả gửi mới hoặc cập nhật đánh giá sao & bình luận (nhúng trực tiếp vào mảng DanhGia của sách)
async function upsertReview(maSach, authUser, payload = {}) {
  const code = String(maSach || "").trim().toUpperCase();
  const soSao = parseNumberField(payload.SoSao, "Số sao đánh giá", {
    min: 1,
    max: 5,
    integer: true,
  });
  const binhLuan = String(payload.BinhLuan || "").trim();

  if (binhLuan.length > 500) {
    throw new ApiError(400, "Nội dung nhận xét không được vượt quá 500 ký tự.");
  }

  const booksCol = getCollection(COLLECTIONS.SACH);
  const book = await booksCol.findOne({ MaSach: code });
  if (!book) {
    throw new ApiError(404, `Không tìm thấy đầu sách có mã ${code}.`);
  }

  const now = new Date();
  const existingReviews = Array.isArray(book.DanhGia) ? book.DanhGia : [];
  const hasReviewed = existingReviews.some((item) => item.MaDocGia === authUser.code);

  // nếu độc giả đã từng đánh giá sách này thì cập nhật lại, ngược lại thì thêm mới vào mảng nhúng
  if (hasReviewed) {
    await booksCol.updateOne(
      { MaSach: code, "DanhGia.MaDocGia": authUser.code },
      {
        $set: {
          "DanhGia.$.TenDocGia": authUser.fullName,
          "DanhGia.$.SoSao": soSao,
          "DanhGia.$.BinhLuan": binhLuan,
          "DanhGia.$.NgayCapNhat": now,
          UpdatedAt: now,
        },
      }
    );
  } else {
    await booksCol.updateOne(
      { MaSach: code },
      {
        $push: {
          DanhGia: {
            MaDocGia: authUser.code,
            TenDocGia: authUser.fullName,
            SoSao: soSao,
            BinhLuan: binhLuan,
            NgayTao: now,
            NgayCapNhat: now,
          },
        },
        $set: { UpdatedAt: now },
      }
    );
  }

  return getBookByCode(code);
}

// xóa một đánh giá khỏi mảng nhúng DanhGia (chính độc giả đó hoặc thủ thư/admin được phép xóa)
async function deleteReview(maSach, maDocGia, authUser) {
  const code = String(maSach || "").trim().toUpperCase();
  const readerCode = String(maDocGia || "").trim().toUpperCase();

  // độc giả thường chỉ được xóa đánh giá của chính mình
  if (authUser.role === "DocGia" && authUser.code !== readerCode) {
    throw new ApiError(403, "Bạn chỉ có thể xóa đánh giá của chính mình.");
  }

  const booksCol = getCollection(COLLECTIONS.SACH);
  const result = await booksCol.updateOne(
    { MaSach: code },
    {
      $pull: { DanhGia: { MaDocGia: readerCode } },
      $set: { UpdatedAt: new Date() },
    }
  );

  if (result.matchedCount === 0) {
    throw new ApiError(404, `Không tìm thấy đầu sách có mã ${code}.`);
  }

  return getBookByCode(code);
}

module.exports = {
  listBooks,
  listCategories,
  getBookByCode,
  createBook,
  updateBook,
  deleteBook,
  upsertReview,
  deleteReview,
};
