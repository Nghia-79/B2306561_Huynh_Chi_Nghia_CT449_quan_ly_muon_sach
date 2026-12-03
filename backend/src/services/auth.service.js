// file này xử lý toàn bộ nghiệp vụ xác thực cho cả độc giả và nhân viên
// gồm: đăng ký độc giả, đăng nhập độc giả/nhân viên, xem và sửa hồ sơ cá nhân, đổi mật khẩu

const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const { ObjectId } = require("mongodb");
const env = require("../config/env");
const { COLLECTIONS, getCollection } = require("../config/db");
const ApiError = require("../utils/ApiError");
const { generateCode } = require("../utils/codeGenerator");

// biểu thức kiểm tra định dạng số điện thoại việt nam (10-11 chữ số, bắt đầu bằng 0)
const PHONE_REGEX = /^0\d{9,10}$/;
// biểu thức kiểm tra định dạng email cơ bản
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
// danh sách giới tính hợp lệ
const VALID_GENDERS = ["Nam", "Nu", "Khac"];

// hàm lọc bỏ mật khẩu trước khi trả thông tin độc giả về frontend
function sanitizeReader(doc) {
  if (!doc) return null;
  const { Password, ...safe } = doc;
  return {
    ...safe,
    VaiTro: "DocGia",
    HoTen: `${doc.HoLot || ""} ${doc.Ten || ""}`.trim(),
  };
}

// hàm lọc bỏ mật khẩu trước khi trả thông tin nhân viên về frontend
function sanitizeStaff(doc) {
  if (!doc) return null;
  const { Password, ...safe } = doc;
  return {
    ...safe,
    VaiTro: doc.ChucVu,
  };
}

// hàm tạo chuỗi jwt token chứa thông tin nhận diện tài khoản
function signToken({ sub, accountType, role, code }) {
  return jwt.sign({ sub, accountType, role, code }, env.jwtSecret, {
    expiresIn: env.jwtExpiresIn,
  });
}

// hàm chuyển chuỗi ngày sinh sang đối tượng Date hợp lệ (hoặc null nếu không nhập)
function parseOptionalDate(value) {
  if (!value) return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    throw new ApiError(400, "Ngày sinh không đúng định dạng hợp lệ.");
  }
  return date;
}

// đăng ký tài khoản độc giả mới
async function registerReader(payload = {}) {
  const hoLot = String(payload.HoLot || "").trim();
  const ten = String(payload.Ten || "").trim();
  const dienThoai = String(payload.DienThoai || "").trim();
  const email = String(payload.Email || "").trim().toLowerCase();
  const diaChi = String(payload.DiaChi || "").trim();
  const phai = VALID_GENDERS.includes(payload.Phai) ? payload.Phai : "Khac";
  const password = String(payload.Password || "");

  // kiểm tra các trường bắt buộc
  if (!hoLot || !ten) {
    throw new ApiError(400, "Vui lòng nhập đầy đủ họ lót và tên.");
  }
  if (!PHONE_REGEX.test(dienThoai)) {
    throw new ApiError(400, "Số điện thoại phải gồm 10 đến 11 chữ số và bắt đầu bằng số 0.");
  }
  if (email && !EMAIL_REGEX.test(email)) {
    throw new ApiError(400, "Địa chỉ email không đúng định dạng.");
  }
  if (password.length < 6) {
    throw new ApiError(400, "Mật khẩu phải có ít nhất 6 ký tự.");
  }

  const ngaySinh = parseOptionalDate(payload.NgaySinh);
  const readersCol = getCollection(COLLECTIONS.DOC_GIA);

  // kiểm tra số điện thoại hoặc email đã có người đăng ký chưa
  const duplicatePhone = await readersCol.findOne({ DienThoai: dienThoai });
  if (duplicatePhone) {
    throw new ApiError(409, "Số điện thoại này đã được đăng ký trước đó.");
  }

  if (email) {
    const duplicateEmail = await readersCol.findOne({ Email: email });
    if (duplicateEmail) {
      throw new ApiError(409, "Email này đã được đăng ký trước đó.");
    }
  }

  // tự động sinh mã độc giả mới (ví dụ DG001) và băm mật khẩu bằng bcrypt
  const maDocGia = await generateCode(COLLECTIONS.DOC_GIA, "MaDocGia", "DG", 3);
  const hashedPassword = await bcrypt.hash(password, 10);
  const now = new Date();

  const newReader = {
    MaDocGia: maDocGia,
    HoLot: hoLot,
    Ten: ten,
    NgaySinh: ngaySinh,
    Phai: phai,
    DiaChi: diaChi,
    DienThoai: dienThoai,
    Password: hashedPassword,
    TrangThai: "HoatDong",
    SoLanViPham: 0,
    SachYeuThich: [],
    CreatedAt: now,
    UpdatedAt: now,
  };

  // chỉ lưu trường Email khi người dùng có nhập để không đụng unique sparse index
  if (email) {
    newReader.Email = email;
  }

  const result = await readersCol.insertOne(newReader);
  const created = { ...newReader, _id: result.insertedId };

  // cấp luôn token sau khi đăng ký thành công để người dùng vào thẳng hệ thống
  const token = signToken({
    sub: created._id.toString(),
    accountType: "reader",
    role: "DocGia",
    code: created.MaDocGia,
  });

  return {
    token,
    user: sanitizeReader(created),
  };
}

// đăng nhập cho độc giả bằng số điện thoại hoặc email
async function loginReader(payload = {}) {
  const identifier = String(payload.identifier || payload.DienThoai || payload.Email || "").trim();
  const password = String(payload.Password || "");

  if (!identifier || !password) {
    throw new ApiError(400, "Vui lòng nhập số điện thoại (hoặc email) và mật khẩu.");
  }

  const readersCol = getCollection(COLLECTIONS.DOC_GIA);
  const reader = await readersCol.findOne({
    $or: [{ DienThoai: identifier }, { Email: identifier.toLowerCase() }],
  });

  if (!reader) {
    throw new ApiError(401, "Thông tin đăng nhập hoặc mật khẩu không chính xác.");
  }

  const isMatch = await bcrypt.compare(password, reader.Password || "");
  if (!isMatch) {
    throw new ApiError(401, "Thông tin đăng nhập hoặc mật khẩu không chính xác.");
  }

  if (reader.TrangThai === "BiKhoa") {
    throw new ApiError(403, "Thẻ độc giả của bạn đang bị khóa, vui lòng liên hệ thư viện.");
  }

  const token = signToken({
    sub: reader._id.toString(),
    accountType: "reader",
    role: "DocGia",
    code: reader.MaDocGia,
  });

  return {
    token,
    user: sanitizeReader(reader),
  };
}

// đăng nhập cho nhân viên (thủ thư hoặc admin) bằng số điện thoại hoặc mã nhân viên MSNV
async function loginStaff(payload = {}) {
  const identifier = String(payload.identifier || payload.SoDienThoai || payload.MSNV || "").trim();
  const password = String(payload.Password || "");

  if (!identifier || !password) {
    throw new ApiError(400, "Vui lòng nhập số điện thoại (hoặc MSNV) và mật khẩu.");
  }

  const staffCol = getCollection(COLLECTIONS.NHAN_VIEN);
  const staff = await staffCol.findOne({
    $or: [{ SoDienThoai: identifier }, { MSNV: identifier.toUpperCase() }],
  });

  if (!staff) {
    throw new ApiError(401, "Thông tin đăng nhập hoặc mật khẩu không chính xác.");
  }

  const isMatch = await bcrypt.compare(password, staff.Password || "");
  if (!isMatch) {
    throw new ApiError(401, "Thông tin đăng nhập hoặc mật khẩu không chính xác.");
  }

  if (staff.TrangThai === "BiKhoa") {
    throw new ApiError(403, "Tài khoản nhân viên đang bị khóa, vui lòng liên hệ quản trị viên.");
  }

  const token = signToken({
    sub: staff._id.toString(),
    accountType: "staff",
    role: staff.ChucVu,
    code: staff.MSNV,
  });

  return {
    token,
    user: sanitizeStaff(staff),
  };
}

// lấy thông tin hồ sơ hiện tại của người đang đăng nhập
async function getCurrentProfile(authUser) {
  const objectId = new ObjectId(authUser.id);

  if (authUser.accountType === "reader") {
    const reader = await getCollection(COLLECTIONS.DOC_GIA).findOne({ _id: objectId });
    if (!reader) {
      throw new ApiError(404, "Không tìm thấy hồ sơ độc giả.");
    }
    return sanitizeReader(reader);
  }

  const staff = await getCollection(COLLECTIONS.NHAN_VIEN).findOne({ _id: objectId });
  if (!staff) {
    throw new ApiError(404, "Không tìm thấy hồ sơ nhân viên.");
  }
  return sanitizeStaff(staff);
}

// cập nhật thông tin cá nhân của chính người dùng đang đăng nhập
async function updateCurrentProfile(authUser, payload = {}) {
  const objectId = new ObjectId(authUser.id);
  const now = new Date();

  if (authUser.accountType === "reader") {
    const readersCol = getCollection(COLLECTIONS.DOC_GIA);
    const current = await readersCol.findOne({ _id: objectId });
    if (!current) {
      throw new ApiError(404, "Không tìm thấy hồ sơ độc giả.");
    }

    const hoLot = payload.HoLot !== undefined ? String(payload.HoLot).trim() : current.HoLot;
    const ten = payload.Ten !== undefined ? String(payload.Ten).trim() : current.Ten;
    const diaChi = payload.DiaChi !== undefined ? String(payload.DiaChi).trim() : current.DiaChi;
    const phai =
      payload.Phai !== undefined && VALID_GENDERS.includes(payload.Phai)
        ? payload.Phai
        : current.Phai;
    const ngaySinh =
      payload.NgaySinh !== undefined ? parseOptionalDate(payload.NgaySinh) : current.NgaySinh;

    if (!hoLot || !ten) {
      throw new ApiError(400, "Họ lót và tên không được để trống.");
    }

    const updateSet = {
      HoLot: hoLot,
      Ten: ten,
      DiaChi: diaChi,
      Phai: phai,
      NgaySinh: ngaySinh,
      UpdatedAt: now,
    };
    const updateUnset = {};

    // kiểm tra cập nhật email nếu người dùng có truyền lên
    if (payload.Email !== undefined) {
      const email = String(payload.Email || "").trim().toLowerCase();
      if (email) {
        if (!EMAIL_REGEX.test(email)) {
          throw new ApiError(400, "Địa chỉ email không đúng định dạng.");
        }
        const existed = await readersCol.findOne({ Email: email, _id: { $ne: objectId } });
        if (existed) {
          throw new ApiError(409, "Email này đã được sử dụng bởi độc giả khác.");
        }
        updateSet.Email = email;
      } else {
        updateUnset.Email = "";
      }
    }

    const updateQuery = { $set: updateSet };
    if (Object.keys(updateUnset).length > 0) {
      updateQuery.$unset = updateUnset;
    }

    const updated = await readersCol.findOneAndUpdate(
      { _id: objectId },
      updateQuery,
      { returnDocument: "after" }
    );
    return sanitizeReader(updated);
  }

  // trường hợp nhân viên tự cập nhật hồ sơ của mình (không cho tự đổi chức vụ)
  const staffCol = getCollection(COLLECTIONS.NHAN_VIEN);
  const current = await staffCol.findOne({ _id: objectId });
  if (!current) {
    throw new ApiError(404, "Không tìm thấy hồ sơ nhân viên.");
  }

  const hoTenNV =
    payload.HoTenNV !== undefined ? String(payload.HoTenNV).trim() : current.HoTenNV;
  const diaChi = payload.DiaChi !== undefined ? String(payload.DiaChi).trim() : current.DiaChi;
  const soDienThoai =
    payload.SoDienThoai !== undefined
      ? String(payload.SoDienThoai).trim()
      : current.SoDienThoai;

  if (!hoTenNV) {
    throw new ApiError(400, "Họ tên nhân viên không được để trống.");
  }
  if (!PHONE_REGEX.test(soDienThoai)) {
    throw new ApiError(400, "Số điện thoại phải gồm 10 đến 11 chữ số và bắt đầu bằng số 0.");
  }

  const existedPhone = await staffCol.findOne({
    SoDienThoai: soDienThoai,
    _id: { $ne: objectId },
  });
  if (existedPhone) {
    throw new ApiError(409, "Số điện thoại này đã được nhân viên khác sử dụng.");
  }

  const updated = await staffCol.findOneAndUpdate(
    { _id: objectId },
    {
      $set: {
        HoTenNV: hoTenNV,
        DiaChi: diaChi,
        SoDienThoai: soDienThoai,
        UpdatedAt: now,
      },
    },
    { returnDocument: "after" }
  );

  return sanitizeStaff(updated);
}

// đổi mật khẩu cho người dùng đang đăng nhập (áp dụng chung cho độc giả và nhân viên)
async function changePassword(authUser, payload = {}) {
  const currentPassword = String(payload.currentPassword || "");
  const newPassword = String(payload.newPassword || "");

  if (!currentPassword || !newPassword) {
    throw new ApiError(400, "Vui lòng nhập đầy đủ mật khẩu hiện tại và mật khẩu mới.");
  }
  if (newPassword.length < 6) {
    throw new ApiError(400, "Mật khẩu mới phải có ít nhất 6 ký tự.");
  }
  if (currentPassword === newPassword) {
    throw new ApiError(400, "Mật khẩu mới không được trùng với mật khẩu hiện tại.");
  }

  const collectionName =
    authUser.accountType === "reader" ? COLLECTIONS.DOC_GIA : COLLECTIONS.NHAN_VIEN;
  const col = getCollection(collectionName);
  const objectId = new ObjectId(authUser.id);

  const account = await col.findOne({ _id: objectId });
  if (!account) {
    throw new ApiError(404, "Không tìm thấy tài khoản.");
  }

  const isMatch = await bcrypt.compare(currentPassword, account.Password || "");
  if (!isMatch) {
    throw new ApiError(400, "Mật khẩu hiện tại không chính xác.");
  }

  const hashedPassword = await bcrypt.hash(newPassword, 10);
  await col.updateOne(
    { _id: objectId },
    { $set: { Password: hashedPassword, UpdatedAt: new Date() } }
  );

  return { message: "Đổi mật khẩu thành công." };
}

module.exports = {
  registerReader,
  loginReader,
  loginStaff,
  getCurrentProfile,
  updateCurrentProfile,
  changePassword,
};
