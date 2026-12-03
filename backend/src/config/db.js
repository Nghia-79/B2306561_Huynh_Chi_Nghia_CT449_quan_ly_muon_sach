// file này dùng để kết nối mongodb bằng thư viện chính thức mongodb native driver
// đồng thời quản lý 5 collection gốc của đề bài và tạo sẵn các chỉ mục (index) chống trùng dữ liệu

const { MongoClient } = require("mongodb");
const env = require("./env");

// khai báo tên 5 collection gốc bám sát lược đồ đề bài thầy giao để tránh gõ sai chính tả ở các file khác
const COLLECTIONS = {
  NHA_XUAT_BAN: "nhaxuatban",
  SACH: "sach",
  DOC_GIA: "docgia",
  NHAN_VIEN: "nhanvien",
  THEO_DOI_MUON_SACH: "theodoimuonsach",
};

// lưu lại biến client và db sau khi kết nối thành công để tái sử dụng cho toàn bộ backend
let client = null;
let db = null;

// hàm tạo các chỉ mục (index) cần thiết cho 5 collection
// index giúp đảm bảo mã không bị trùng lặp và tìm kiếm/lọc dữ liệu nhanh hơn
async function ensureIndexes(database) {
  // bảng nhà xuất bản: không cho phép trùng MaNXB
  await database
    .collection(COLLECTIONS.NHA_XUAT_BAN)
    .createIndex({ MaNXB: 1 }, { unique: true });

  // bảng sách: không trùng MaSach, thêm index cho MaNXB và TheLoai để lọc sách nhanh
  await database
    .collection(COLLECTIONS.SACH)
    .createIndex({ MaSach: 1 }, { unique: true });
  await database.collection(COLLECTIONS.SACH).createIndex({ MaNXB: 1 });
  await database.collection(COLLECTIONS.SACH).createIndex({ TheLoai: 1 });

  // bảng độc giả: không trùng MaDocGia và DienThoai; Email để sparse để người không nhập email không bị báo trùng
  await database
    .collection(COLLECTIONS.DOC_GIA)
    .createIndex({ MaDocGia: 1 }, { unique: true });
  await database
    .collection(COLLECTIONS.DOC_GIA)
    .createIndex({ DienThoai: 1 }, { unique: true });
  await database
    .collection(COLLECTIONS.DOC_GIA)
    .createIndex({ Email: 1 }, { unique: true, sparse: true });

  // bảng nhân viên: không trùng MSNV và SoDienThoai
  await database
    .collection(COLLECTIONS.NHAN_VIEN)
    .createIndex({ MSNV: 1 }, { unique: true });
  await database
    .collection(COLLECTIONS.NHAN_VIEN)
    .createIndex({ SoDienThoai: 1 }, { unique: true });

  // bảng theo dõi mượn sách: đánh index cho các trường hay dùng để lọc và thống kê
  await database
    .collection(COLLECTIONS.THEO_DOI_MUON_SACH)
    .createIndex({ MaDocGia: 1, TrangThai: 1 });
  await database
    .collection(COLLECTIONS.THEO_DOI_MUON_SACH)
    .createIndex({ MaSach: 1, TrangThai: 1 });
  await database
    .collection(COLLECTIONS.THEO_DOI_MUON_SACH)
    .createIndex({ TrangThai: 1, NgayDangKy: -1 });
}

// hàm mở kết nối tới mongodb local, chỉ kết nối 1 lần duy nhất
async function connectDB() {
  if (db) {
    return db;
  }

  // khởi tạo MongoClient từ địa chỉ lưu trong file .env
  client = new MongoClient(env.mongoUri);
  await client.connect();

  // chọn đúng database quanlymuonsach và kiểm tra kết nối bằng lệnh ping
  db = client.db(env.mongoDbName);
  await db.command({ ping: 1 });

  // tạo sẵn các index cho 5 collection ngay khi server khởi động
  await ensureIndexes(db);

  console.log(`Đã kết nối MongoDB thành công: ${env.mongoUri}/${env.mongoDbName}`);
  return db;
}

// hàm lấy đối tượng database đã kết nối để các tầng service gọi dùng
function getDB() {
  if (!db) {
    throw new Error("Chưa kết nối MongoDB. Hãy gọi connectDB() trước khi truy vấn.");
  }
  return db;
}

// hàm tiện ích lấy nhanh một collection theo tên
function getCollection(collectionName) {
  return getDB().collection(collectionName);
}

// hàm đóng kết nối mongodb gọn gàng (dùng khi tắt server hoặc chạy xong script seed)
async function closeDB() {
  if (client) {
    await client.close();
    client = null;
    db = null;
  }
}

module.exports = {
  COLLECTIONS,
  connectDB,
  getDB,
  getCollection,
  closeDB,
};
