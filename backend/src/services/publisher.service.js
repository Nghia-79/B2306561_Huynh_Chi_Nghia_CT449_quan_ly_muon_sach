// file này xử lý nghiệp vụ quản lý danh mục nhà xuất bản (collection nhaxuatban)
// gồm: lấy danh sách kèm số lượng đầu sách, xem chi tiết, thêm mới, cập nhật và xóa có kiểm tra ràng buộc

const { COLLECTIONS, getCollection } = require("../config/db");
const ApiError = require("../utils/ApiError");
const { generateCode } = require("../utils/codeGenerator");

// hàm thoát các ký tự đặc biệt trong regex để tìm kiếm chuỗi an toàn
function escapeRegex(text) {
  return String(text || "").replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

// lấy danh sách toàn bộ nhà xuất bản, có hỗ trợ tìm kiếm và đếm số đầu sách thuộc từng nxb
async function listPublishers(query = {}) {
  const search = String(query.search || "").trim();
  const matchStage = {};

  // nếu có từ khóa tìm kiếm thì lọc theo mã nxb, tên nxb hoặc địa chỉ
  if (search) {
    const regex = new RegExp(escapeRegex(search), "i");
    matchStage.$or = [{ MaNXB: regex }, { TenNXB: regex }, { DiaChi: regex }];
  }

  // dùng aggregation $lookup sang collection sach để đếm số đầu sách của mỗi nhà xuất bản
  const pipeline = [
    { $match: matchStage },
    {
      $lookup: {
        from: COLLECTIONS.SACH,
        localField: "MaNXB",
        foreignField: "MaNXB",
        as: "books",
      },
    },
    {
      $addFields: {
        SoDauSach: { $size: "$books" },
      },
    },
    {
      $project: {
        books: 0,
      },
    },
    { $sort: { MaNXB: 1 } },
  ];

  return getCollection(COLLECTIONS.NHA_XUAT_BAN).aggregate(pipeline).toArray();
}

// lấy thông tin chi tiết một nhà xuất bản theo mã MaNXB
async function getPublisherByCode(maNXB) {
  const code = String(maNXB || "").trim().toUpperCase();
  const publisher = await getCollection(COLLECTIONS.NHA_XUAT_BAN).findOne({ MaNXB: code });

  if (!publisher) {
    throw new ApiError(404, `Không tìm thấy nhà xuất bản có mã ${code}.`);
  }

  return publisher;
}

// thêm mới một nhà xuất bản và tự động sinh mã NXB001, NXB002...
async function createPublisher(payload = {}) {
  const tenNXB = String(payload.TenNXB || "").trim();
  const diaChi = String(payload.DiaChi || "").trim();

  if (!tenNXB) {
    throw new ApiError(400, "Vui lòng nhập tên nhà xuất bản.");
  }

  const publishersCol = getCollection(COLLECTIONS.NHA_XUAT_BAN);

  // kiểm tra trùng tên nhà xuất bản (không phân biệt chữ hoa/thường)
  const duplicated = await publishersCol.findOne({
    TenNXB: { $regex: new RegExp(`^${escapeRegex(tenNXB)}$`, "i") },
  });
  if (duplicated) {
    throw new ApiError(409, `Nhà xuất bản "${tenNXB}" đã tồn tại trong hệ thống.`);
  }

  const maNXB = await generateCode(COLLECTIONS.NHA_XUAT_BAN, "MaNXB", "NXB", 3);
  const now = new Date();

  const newPublisher = {
    MaNXB: maNXB,
    TenNXB: tenNXB,
    DiaChi: diaChi,
    CreatedAt: now,
    UpdatedAt: now,
  };

  const result = await publishersCol.insertOne(newPublisher);
  return { ...newPublisher, _id: result.insertedId, SoDauSach: 0 };
}

// cập nhật tên và địa chỉ của nhà xuất bản (giữ cố định MaNXB để không hỏng liên kết với bảng sách)
async function updatePublisher(maNXB, payload = {}) {
  const code = String(maNXB || "").trim().toUpperCase();
  const publishersCol = getCollection(COLLECTIONS.NHA_XUAT_BAN);

  const current = await publishersCol.findOne({ MaNXB: code });
  if (!current) {
    throw new ApiError(404, `Không tìm thấy nhà xuất bản có mã ${code}.`);
  }

  const tenNXB =
    payload.TenNXB !== undefined ? String(payload.TenNXB).trim() : current.TenNXB;
  const diaChi =
    payload.DiaChi !== undefined ? String(payload.DiaChi).trim() : current.DiaChi;

  if (!tenNXB) {
    throw new ApiError(400, "Tên nhà xuất bản không được để trống.");
  }

  // kiểm tra tên mới có bị trùng với nhà xuất bản khác hay không
  const duplicated = await publishersCol.findOne({
    MaNXB: { $ne: code },
    TenNXB: { $regex: new RegExp(`^${escapeRegex(tenNXB)}$`, "i") },
  });
  if (duplicated) {
    throw new ApiError(409, `Nhà xuất bản "${tenNXB}" đã tồn tại trong hệ thống.`);
  }

  return publishersCol.findOneAndUpdate(
    { MaNXB: code },
    {
      $set: {
        TenNXB: tenNXB,
        DiaChi: diaChi,
        UpdatedAt: new Date(),
      },
    },
    { returnDocument: "after" }
  );
}

// xóa nhà xuất bản, chỉ cho xóa khi không còn đầu sách nào tham chiếu đến MaNXB này
async function deletePublisher(maNXB) {
  const code = String(maNXB || "").trim().toUpperCase();
  const publishersCol = getCollection(COLLECTIONS.NHA_XUAT_BAN);

  const current = await publishersCol.findOne({ MaNXB: code });
  if (!current) {
    throw new ApiError(404, `Không tìm thấy nhà xuất bản có mã ${code}.`);
  }

  // kiểm tra ràng buộc khóa ngoại logic sang collection sach
  const relatedBookCount = await getCollection(COLLECTIONS.SACH).countDocuments({
    MaNXB: code,
  });
  if (relatedBookCount > 0) {
    throw new ApiError(
      409,
      `Không thể xóa nhà xuất bản "${current.TenNXB}" vì đang có ${relatedBookCount} đầu sách thuộc nhà xuất bản này.`
    );
  }

  await publishersCol.deleteOne({ MaNXB: code });
  return { MaNXB: code };
}

module.exports = {
  listPublishers,
  getPublisherByCode,
  createPublisher,
  updatePublisher,
  deletePublisher,
};
