// file này xử lý nghiệp vụ quản lý nhân viên thư viện (collection nhanvien)
// chỉ dành riêng cho quản trị viên (Admin): xem danh sách, tạo tài khoản, sửa/đổi chức vụ và khóa/mở khóa

const bcrypt = require("bcryptjs");
const { COLLECTIONS, getCollection } = require("../config/db");
const ApiError = require("../utils/ApiError");
const { generateCode } = require("../utils/codeGenerator");

const PHONE_REGEX = /^0\d{9,10}$/;
const VALID_ROLES = ["Admin", "ThuThu"];

// thoát ký tự đặc biệt trước khi tạo regex tìm kiếm
function escapeRegex(text) {
  return String(text || "").replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

// lọc bỏ mật khẩu trước khi trả dữ liệu nhân viên ra ngoài
function sanitizeStaff(doc) {
  if (!doc) return null;
  const { Password, ...safe } = doc;
  return safe;
}

// lấy danh sách toàn bộ nhân viên kèm số phiếu mượn đã xử lý (có lọc theo tìm kiếm/chức vụ/trạng thái)
async function listStaff(query = {}) {
  const search = String(query.search || "").trim();
  const role = String(query.ChucVu || "").trim();
  const status = String(query.TrangThai || "").trim();

  const match = {};
  if (role && role !== "all") {
    match.ChucVu = role;
  }
  if (status && status !== "all") {
    match.TrangThai = status;
  }
  if (search) {
    const regex = new RegExp(escapeRegex(search), "i");
    match.$or = [
      { MSNV: regex },
      { HoTenNV: regex },
      { SoDienThoai: regex },
      { DiaChi: regex },
    ];
  }

  return getCollection(COLLECTIONS.NHAN_VIEN)
    .aggregate([
      { $match: match },
      {
        $lookup: {
          from: COLLECTIONS.THEO_DOI_MUON_SACH,
          localField: "MSNV",
          foreignField: "MSNV",
          as: "handledBorrows",
        },
      },
      {
        $addFields: {
          SoPhieuDaXuLy: { $size: "$handledBorrows" },
        },
      },
      { $project: { Password: 0, handledBorrows: 0 } },
      { $sort: { MSNV: 1 } },
    ])
    .toArray();
}

// admin tạo tài khoản nhân viên mới (tự sinh mã NV001, NV002...)
async function createStaff(payload = {}) {
  const hoTenNV = String(payload.HoTenNV || "").trim();
  const soDienThoai = String(payload.SoDienThoai || "").trim();
  const diaChi = String(payload.DiaChi || "").trim();
  const chucVu = payload.ChucVu ? String(payload.ChucVu).trim() : "ThuThu";
  const password = String(payload.Password || "");

  if (!hoTenNV) {
    throw new ApiError(400, "Vui lòng nhập họ tên nhân viên.");
  }
  if (!PHONE_REGEX.test(soDienThoai)) {
    throw new ApiError(400, "Số điện thoại phải gồm 10 đến 11 chữ số và bắt đầu bằng số 0.");
  }
  if (!VALID_ROLES.includes(chucVu)) {
    throw new ApiError(400, "Chức vụ chỉ chấp nhận ThuThu hoặc Admin.");
  }
  if (password.length < 6) {
    throw new ApiError(400, "Mật khẩu phải có ít nhất 6 ký tự.");
  }

  const staffCol = getCollection(COLLECTIONS.NHAN_VIEN);
  const duplicated = await staffCol.findOne({ SoDienThoai: soDienThoai });
  if (duplicated) {
    throw new ApiError(409, "Số điện thoại này đã được nhân viên khác sử dụng.");
  }

  const msnv = await generateCode(COLLECTIONS.NHAN_VIEN, "MSNV", "NV", 3);
  const hashedPassword = await bcrypt.hash(password, 10);
  const now = new Date();

  const newStaff = {
    MSNV: msnv,
    HoTenNV: hoTenNV,
    Password: hashedPassword,
    ChucVu: chucVu,
    DiaChi: diaChi,
    SoDienThoai: soDienThoai,
    TrangThai: "HoatDong",
    CreatedAt: now,
    UpdatedAt: now,
  };

  const result = await staffCol.insertOne(newStaff);
  return {
    ...sanitizeStaff(newStaff),
    _id: result.insertedId,
    SoPhieuDaXuLy: 0,
  };
}

// admin cập nhật thông tin, chức vụ hoặc đặt lại mật khẩu cho nhân viên
async function updateStaff(msnv, payload = {}, authUser) {
  const code = String(msnv || "").trim().toUpperCase();
  const staffCol = getCollection(COLLECTIONS.NHAN_VIEN);

  const current = await staffCol.findOne({ MSNV: code });
  if (!current) {
    throw new ApiError(404, `Không tìm thấy nhân viên có mã ${code}.`);
  }

  const hoTenNV =
    payload.HoTenNV !== undefined ? String(payload.HoTenNV).trim() : current.HoTenNV;
  const diaChi = payload.DiaChi !== undefined ? String(payload.DiaChi).trim() : current.DiaChi;
  const soDienThoai =
    payload.SoDienThoai !== undefined
      ? String(payload.SoDienThoai).trim()
      : current.SoDienThoai;
  const chucVu =
    payload.ChucVu !== undefined ? String(payload.ChucVu).trim() : current.ChucVu;

  if (!hoTenNV) {
    throw new ApiError(400, "Họ tên nhân viên không được để trống.");
  }
  if (!PHONE_REGEX.test(soDienThoai)) {
    throw new ApiError(400, "Số điện thoại phải gồm 10 đến 11 chữ số và bắt đầu bằng số 0.");
  }
  if (!VALID_ROLES.includes(chucVu)) {
    throw new ApiError(400, "Chức vụ chỉ chấp nhận ThuThu hoặc Admin.");
  }

  // không cho phép admin tự hạ quyền chính tài khoản đang đăng nhập của mình
  if (authUser && code === authUser.code && chucVu !== "Admin") {
    throw new ApiError(400, "Bạn không thể tự hạ quyền quản trị của chính mình.");
  }

  // kiểm tra số điện thoại có trùng với nhân viên khác không
  const duplicated = await staffCol.findOne({
    MSNV: { $ne: code },
    SoDienThoai: soDienThoai,
  });
  if (duplicated) {
    throw new ApiError(409, "Số điện thoại này đã được nhân viên khác sử dụng.");
  }

  const updateSet = {
    HoTenNV: hoTenNV,
    DiaChi: diaChi,
    SoDienThoai: soDienThoai,
    ChucVu: chucVu,
    UpdatedAt: new Date(),
  };

  // nếu admin có nhập mật khẩu mới thì băm và cập nhật lại mật khẩu cho nhân viên
  if (payload.Password && String(payload.Password).trim() !== "") {
    const newPassword = String(payload.Password);
    if (newPassword.length < 6) {
      throw new ApiError(400, "Mật khẩu mới phải có ít nhất 6 ký tự.");
    }
    updateSet.Password = await bcrypt.hash(newPassword, 10);
  }

  const updated = await staffCol.findOneAndUpdate(
    { MSNV: code },
    { $set: updateSet },
    { returnDocument: "after", projection: { Password: 0 } }
  );

  return updated;
}

// admin khóa hoặc mở khóa tài khoản nhân viên (chặn tự khóa chính mình)
async function updateStaffStatus(msnv, payload = {}, authUser) {
  const code = String(msnv || "").trim().toUpperCase();
  const trangThai = String(payload.TrangThai || "").trim();

  if (!["HoatDong", "BiKhoa"].includes(trangThai)) {
    throw new ApiError(400, "Trạng thái tài khoản chỉ chấp nhận HoatDong hoặc BiKhoa.");
  }

  if (authUser && code === authUser.code && trangThai === "BiKhoa") {
    throw new ApiError(400, "Bạn không thể tự khóa tài khoản quản trị của chính mình.");
  }

  const staffCol = getCollection(COLLECTIONS.NHAN_VIEN);
  const current = await staffCol.findOne({ MSNV: code });
  if (!current) {
    throw new ApiError(404, `Không tìm thấy nhân viên có mã ${code}.`);
  }

  return staffCol.findOneAndUpdate(
    { MSNV: code },
    { $set: { TrangThai: trangThai, UpdatedAt: new Date() } },
    { returnDocument: "after", projection: { Password: 0 } }
  );
}

module.exports = {
  listStaff,
  createStaff,
  updateStaff,
  updateStaffStatus,
};
