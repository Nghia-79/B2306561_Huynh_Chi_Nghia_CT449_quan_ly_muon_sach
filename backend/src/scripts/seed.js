// file script nạp dữ liệu mẫu ban đầu vào 5 collection gốc trong mongodb local
// chạy bằng lệnh: npm run seed (trong thư mục backend) để có sẵn tài khoản, sách, ảnh bìa và biểu đồ để test

const bcrypt = require("bcryptjs");
const { COLLECTIONS, connectDB, getCollection, closeDB } = require("../config/db");
const { generateBookCoverSvg } = require("../utils/coverGenerator");

// hàm tiện ích lùi hoặc cộng số ngày từ thời điểm hiện tại để tạo mốc lịch sử mượn trả chân thực
function daysAgo(days) {
  const d = new Date();
  d.setDate(d.getDate() - days);
  return d;
}

function daysFromNow(days) {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d;
}

// hàm chính thực hiện xóa dữ liệu mẫu cũ và nạp lại dữ liệu mới sạch sẽ cho cả 5 bảng gốc
async function seed() {
  try {
    await connectDB();

    const publishersCol = getCollection(COLLECTIONS.NHA_XUAT_BAN);
    const booksCol = getCollection(COLLECTIONS.SACH);
    const readersCol = getCollection(COLLECTIONS.DOC_GIA);
    const staffCol = getCollection(COLLECTIONS.NHAN_VIEN);
    const borrowsCol = getCollection(COLLECTIONS.THEO_DOI_MUON_SACH);

    // xóa sạch dữ liệu cũ trong 5 collection để có thể chạy lại seed nhiều lần không bị lỗi trùng
    await Promise.all([
      publishersCol.deleteMany({}),
      booksCol.deleteMany({}),
      readersCol.deleteMany({}),
      staffCol.deleteMany({}),
      borrowsCol.deleteMany({}),
    ]);

    const now = new Date();
    const defaultPasswordHash = await bcrypt.hash("123456", 10);

    // 1. nạp 5 nhà xuất bản mẫu
    const publishers = [
      {
        MaNXB: "NXB001",
        TenNXB: "Nhà Xuất Bản Trẻ",
        DiaChi: "161B Lý Chính Thắng, Quận 3, TP. Hồ Chí Minh",
        CreatedAt: daysAgo(180),
        UpdatedAt: daysAgo(180),
      },
      {
        MaNXB: "NXB002",
        TenNXB: "Nhà Xuất Bản Kim Đồng",
        DiaChi: "55 Quang Trung, Hai Bà Trưng, Hà Nội",
        CreatedAt: daysAgo(180),
        UpdatedAt: daysAgo(180),
      },
      {
        MaNXB: "NXB003",
        TenNXB: "Nhà Xuất Bản Giáo Dục Việt Nam",
        DiaChi: "81 Trần Hưng Đạo, Hoàn Kiếm, Hà Nội",
        CreatedAt: daysAgo(180),
        UpdatedAt: daysAgo(180),
      },
      {
        MaNXB: "NXB004",
        TenNXB: "Nhà Xuất Bản Khoa Học và Kỹ Thuật",
        DiaChi: "70 Trần Hưng Đạo, Hoàn Kiếm, Hà Nội",
        CreatedAt: daysAgo(180),
        UpdatedAt: daysAgo(180),
      },
      {
        MaNXB: "NXB005",
        TenNXB: "Nhà Xuất Bản Văn Học",
        DiaChi: "18 Nguyễn Trường Tộ, Ba Đình, Hà Nội",
        CreatedAt: daysAgo(180),
        UpdatedAt: daysAgo(180),
      },
    ];
    await publishersCol.insertMany(publishers);

    // 2. nạp 3 tài khoản nhân viên (1 Admin và 2 Thủ thư, mật khẩu đều là 123456)
    const staffList = [
      {
        MSNV: "NV001",
        HoTenNV: "Huỳnh Chí Nghĩa",
        Password: defaultPasswordHash,
        ChucVu: "Admin",
        DiaChi: "Ninh Kiều, TP. Cần Thơ",
        SoDienThoai: "0901000001",
        TrangThai: "HoatDong",
        CreatedAt: daysAgo(180),
        UpdatedAt: daysAgo(180),
      },
      {
        MSNV: "NV002",
        HoTenNV: "Nguyễn Minh Anh",
        Password: defaultPasswordHash,
        ChucVu: "ThuThu",
        DiaChi: "Cái Răng, TP. Cần Thơ",
        SoDienThoai: "0901000002",
        TrangThai: "HoatDong",
        CreatedAt: daysAgo(150),
        UpdatedAt: daysAgo(150),
      },
      {
        MSNV: "NV003",
        HoTenNV: "Trần Quốc Bảo",
        Password: defaultPasswordHash,
        ChucVu: "ThuThu",
        DiaChi: "Bình Thủy, TP. Cần Thơ",
        SoDienThoai: "0901000003",
        TrangThai: "HoatDong",
        CreatedAt: daysAgo(120),
        UpdatedAt: daysAgo(120),
      },
    ];
    await staffCol.insertMany(staffList);

    // 3. nạp 5 tài khoản độc giả mẫu (mật khẩu đều là 123456, có 1 thẻ bị khóa để dễ test quản trị)
    const readers = [
      {
        MaDocGia: "DG001",
        HoLot: "Lê Hoàng",
        Ten: "Nam",
        NgaySinh: new Date("2004-05-14"),
        Phai: "Nam",
        DiaChi: "Xuân Khánh, Ninh Kiều, Cần Thơ",
        DienThoai: "0911000001",
        Email: "nam.le@student.ctu.edu.vn",
        Password: defaultPasswordHash,
        TrangThai: "HoatDong",
        SoLanViPham: 0,
        SachYeuThich: ["S001", "S005", "S009"],
        CreatedAt: daysAgo(160),
        UpdatedAt: daysAgo(10),
      },
      {
        MaDocGia: "DG002",
        HoLot: "Phạm Thị Thu",
        Ten: "Hà",
        NgaySinh: new Date("2005-09-22"),
        Phai: "Nu",
        DiaChi: "An Khánh, Ninh Kiều, Cần Thơ",
        DienThoai: "0911000002",
        Email: "ha.pham@student.ctu.edu.vn",
        Password: defaultPasswordHash,
        TrangThai: "HoatDong",
        SoLanViPham: 0,
        SachYeuThich: ["S002", "S012"],
        CreatedAt: daysAgo(140),
        UpdatedAt: daysAgo(5),
      },
      {
        MaDocGia: "DG003",
        HoLot: "Võ Thanh",
        Ten: "Tùng",
        NgaySinh: new Date("2003-11-08"),
        Phai: "Nam",
        DiaChi: "Hưng Lợi, Ninh Kiều, Cần Thơ",
        DienThoai: "0911000003",
        Email: "tung.vo@student.ctu.edu.vn",
        Password: defaultPasswordHash,
        TrangThai: "HoatDong",
        SoLanViPham: 1,
        SachYeuThich: ["S006"],
        CreatedAt: daysAgo(130),
        UpdatedAt: daysAgo(20),
      },
      {
        MaDocGia: "DG004",
        HoLot: "Đặng Ngọc",
        Ten: "Mai",
        NgaySinh: new Date("2005-02-19"),
        Phai: "Nu",
        DiaChi: "An Bình, Ninh Kiều, Cần Thơ",
        DienThoai: "0911000004",
        Email: "mai.dang@student.ctu.edu.vn",
        Password: defaultPasswordHash,
        TrangThai: "HoatDong",
        SoLanViPham: 0,
        SachYeuThich: ["S003", "S014"],
        CreatedAt: daysAgo(90),
        UpdatedAt: daysAgo(3),
      },
      {
        MaDocGia: "DG005",
        HoLot: "Bùi Văn",
        Ten: "Khánh",
        NgaySinh: new Date("2002-07-30"),
        Phai: "Nam",
        DiaChi: "Ô Môn, TP. Cần Thơ",
        DienThoai: "0911000005",
        Email: "khanh.bui@student.ctu.edu.vn",
        Password: defaultPasswordHash,
        TrangThai: "BiKhoa",
        SoLanViPham: 3,
        SachYeuThich: [],
        CreatedAt: daysAgo(170),
        UpdatedAt: daysAgo(15),
      },
    ];
    await readersCol.insertMany(readers);

    // 4. nạp 16 đầu sách phong phú kèm ảnh bìa svg tự sinh local và một số đánh giá nhúng (embedding)
    const rawBooks = [
      {
        MaSach: "S001",
        TenSach: "Mắt Biếc",
        DonGia: 110000,
        SoQuyen: 6,
        NamXuatBan: 2021,
        MaNXB: "NXB001",
        NguonGocTacGia: "Nguyễn Nhật Ánh",
        TheLoai: "Văn học Việt Nam",
        MoTa: "Câu chuyện tình yêu trong trẻo nhưng đầy day dứt của Ngạn dành cho Hà Lan từ làng Đo Đo đến phố thị.",
        DanhGia: [
          {
            MaDocGia: "DG001",
            TenDocGia: "Lê Hoàng Nam",
            SoSao: 5,
            BinhLuan: "Truyện rất cảm động, ngôn từ mộc mạc và giàu chất thơ.",
            NgayTao: daysAgo(40),
            NgayCapNhat: daysAgo(40),
          },
          {
            MaDocGia: "DG002",
            TenDocGia: "Phạm Thị Thu Hà",
            SoSao: 4,
            BinhLuan: "Đọc lại vẫn thấy buồn man mác, rất đáng đọc.",
            NgayTao: daysAgo(25),
            NgayCapNhat: daysAgo(25),
          },
        ],
      },
      {
        MaSach: "S002",
        TenSach: "Cho Tôi Xin Một Vé Đi Tuổi Thơ",
        DonGia: 95000,
        SoQuyen: 5,
        NamXuatBan: 2020,
        MaNXB: "NXB001",
        NguonGocTacGia: "Nguyễn Nhật Ánh",
        TheLoai: "Văn học Việt Nam",
        MoTa: "Hành trình hài hước và sâu lắng đưa người đọc trở về thế giới hồn nhiên của bốn đứa trẻ 8 tuổi.",
        DanhGia: [
          {
            MaDocGia: "DG004",
            TenDocGia: "Đặng Ngọc Mai",
            SoSao: 5,
            BinhLuan: "Cuốn sách chữa lành tuyệt vời sau những giờ học căng thẳng.",
            NgayTao: daysAgo(18),
            NgayCapNhat: daysAgo(18),
          },
        ],
      },
      {
        MaSach: "S003",
        TenSach: "Đất Rừng Phương Nam",
        DonGia: 105000,
        SoQuyen: 4,
        NamXuatBan: 2019,
        MaNXB: "NXB002",
        NguonGocTacGia: "Đoàn Giỏi",
        TheLoai: "Văn học Việt Nam",
        MoTa: "Bức tranh thiên nhiên hùng vĩ và con người hào sảng miền Tây Nam Bộ qua hành trình đi tìm cha của cậu bé An.",
        DanhGia: [
          {
            MaDocGia: "DG001",
            TenDocGia: "Lê Hoàng Nam",
            SoSao: 5,
            BinhLuan: "Đọc mà thấy gần gũi với miền Tây sông nước vô cùng.",
            NgayTao: daysAgo(52),
            NgayCapNhat: daysAgo(52),
          },
        ],
      },
      {
        MaSach: "S004",
        TenSach: "Cánh Đồng Bất Tận",
        DonGia: 88000,
        SoQuyen: 0,
        NamXuatBan: 2018,
        MaNXB: "NXB001",
        NguonGocTacGia: "Nguyễn Ngọc Tư",
        TheLoai: "Văn học Việt Nam",
        MoTa: "Tập truyện ngắn xuất sắc khắc họa thân phận con người vùng đồng bằng sông nước Nam Bộ (đang tạm hết trong kho).",
        DanhGia: [],
      },
      {
        MaSach: "S005",
        TenSach: "Clean Code - Mã Nguồn Sạch",
        DonGia: 285000,
        SoQuyen: 7,
        NamXuatBan: 2022,
        MaNXB: "NXB004",
        NguonGocTacGia: "Robert C. Martin",
        TheLoai: "Công nghệ thông tin",
        MoTa: "Cẩm nang kinh điển giúp lập trình viên rèn luyện tư duy đặt tên, chia hàm và tái cấu trúc mã nguồn dễ bảo trì.",
        DanhGia: [
          {
            MaDocGia: "DG001",
            TenDocGia: "Lê Hoàng Nam",
            SoSao: 5,
            BinhLuan: "Sách gối đầu giường cho sinh viên CNTT, ví dụ thực tế rõ ràng.",
            NgayTao: daysAgo(30),
            NgayCapNhat: daysAgo(30),
          },
          {
            MaDocGia: "DG003",
            TenDocGia: "Võ Thanh Tùng",
            SoSao: 5,
            BinhLuan: "Áp dụng ngay vào đồ án web thấy code gọn hơn hẳn.",
            NgayTao: daysAgo(12),
            NgayCapNhat: daysAgo(12),
          },
        ],
      },
      {
        MaSach: "S006",
        TenSach: "Phát Triển Ứng Dụng Web Hiện Đại Với Node.js",
        DonGia: 165000,
        SoQuyen: 8,
        NamXuatBan: 2024,
        MaNXB: "NXB004",
        NguonGocTacGia: "Nguyễn Hoàng Minh",
        TheLoai: "Công nghệ thông tin",
        MoTa: "Hướng dẫn xây dựng RESTful API với Express, kết nối MongoDB Native Driver và triển khai ứng dụng SPA.",
        DanhGia: [
          {
            MaDocGia: "DG003",
            TenDocGia: "Võ Thanh Tùng",
            SoSao: 4,
            BinhLuan: "Nội dung bám sát kiến thức học phần CT449.",
            NgayTao: daysAgo(14),
            NgayCapNhat: daysAgo(14),
          },
        ],
      },
      {
        MaSach: "S007",
        TenSach: "Cấu Trúc Dữ Liệu Và Giải Thuật",
        DonGia: 145000,
        SoQuyen: 10,
        NamXuatBan: 2021,
        MaNXB: "NXB003",
        NguonGocTacGia: "Đỗ Xuân Lôi",
        TheLoai: "Công nghệ thông tin",
        MoTa: "Giáo trình nền tảng về danh sách, cây, đồ thị, sắp xếp và phân tích độ phức tạp thuật toán.",
        DanhGia: [],
      },
      {
        MaSach: "S008",
        TenSach: "Hệ Quản Trị Cơ Sở Dữ Liệu NoSQL & MongoDB",
        DonGia: 175000,
        SoQuyen: 5,
        NamXuatBan: 2023,
        MaNXB: "NXB004",
        NguonGocTacGia: "Trần Đức Huy",
        TheLoai: "Công nghệ thông tin",
        MoTa: "Phân tích mô hình dữ liệu hướng tài liệu, kỹ thuật Embedding vs Referencing, Indexing và Aggregation Pipeline.",
        DanhGia: [],
      },
      {
        MaSach: "S009",
        TenSach: "Nhà Giả Kim",
        DonGia: 79000,
        SoQuyen: 9,
        NamXuatBan: 2020,
        MaNXB: "NXB005",
        NguonGocTacGia: "Paulo Coelho",
        TheLoai: "Văn học nước ngoài",
        MoTa: "Hành trình theo đuổi vận mệnh và lắng nghe trái tim của chàng chăn cừu Santiago băng qua sa mạc Ai Cập.",
        DanhGia: [
          {
            MaDocGia: "DG002",
            TenDocGia: "Phạm Thị Thu Hà",
            SoSao: 5,
            BinhLuan: "Ngắn gọn, dễ đọc nhưng mang nhiều triết lý truyền cảm hứng.",
            NgayTao: daysAgo(22),
            NgayCapNhat: daysAgo(22),
          },
        ],
      },
      {
        MaSach: "S010",
        TenSach: "Hoàng Tử Bé",
        DonGia: 68000,
        SoQuyen: 6,
        NamXuatBan: 2022,
        MaNXB: "NXB002",
        NguonGocTacGia: "Antoine de Saint-Exupéry",
        TheLoai: "Văn học nước ngoài",
        MoTa: "Tác phẩm kinh điển dành cho mọi lứa tuổi về tình bạn, tình yêu và những điều cốt lõi chỉ nhìn thấy bằng trái tim.",
        DanhGia: [],
      },
      {
        MaSach: "S011",
        TenSach: "Đắc Nhân Tâm",
        DonGia: 86000,
        SoQuyen: 8,
        NamXuatBan: 2021,
        MaNXB: "NXB001",
        NguonGocTacGia: "Dale Carnegie",
        TheLoai: "Kỹ năng sống",
        MoTa: "Nghệ thuật giao tiếp, lắng nghe và thu phục lòng người được ứng dụng rộng rãi qua nhiều thế hệ.",
        DanhGia: [],
      },
      {
        MaSach: "S012",
        TenSach: "Thói Quen Nguyên Tử",
        DonGia: 155000,
        SoQuyen: 5,
        NamXuatBan: 2023,
        MaNXB: "NXB001",
        NguonGocTacGia: "James Clear",
        TheLoai: "Kỹ năng sống",
        MoTa: "Phương pháp khoa học để xây dựng thói quen tốt và loại bỏ thói quen xấu thông qua cải thiện 1% mỗi ngày.",
        DanhGia: [
          {
            MaDocGia: "DG004",
            TenDocGia: "Đặng Ngọc Mai",
            SoSao: 5,
            BinhLuan: "Rất thực tế, có thể áp dụng ngay cho việc tự học mỗi ngày.",
            NgayTao: daysAgo(9),
            NgayCapNhat: daysAgo(9),
          },
        ],
      },
      {
        MaSach: "S013",
        TenSach: "Tư Duy Nhanh Và Chậm",
        DonGia: 215000,
        SoQuyen: 4,
        NamXuatBan: 2022,
        MaNXB: "NXB005",
        NguonGocTacGia: "Daniel Kahneman",
        TheLoai: "Kinh tế & Quản trị",
        MoTa: "Khám phá hai hệ thống tư duy điều khiển các quyết định hằng ngày của con người và những thiên kiến nhận thức.",
        DanhGia: [],
      },
      {
        MaSach: "S014",
        TenSach: "Khởi Nghiệp Tinh Gọn",
        DonGia: 148000,
        SoQuyen: 5,
        NamXuatBan: 2020,
        MaNXB: "NXB001",
        NguonGocTacGia: "Eric Ries",
        TheLoai: "Kinh tế & Quản trị",
        MoTa: "Vòng lặp Xây dựng - Đo lường - Học hỏi giúp các đội ngũ sáng tạo sản phẩm nhanh chóng và giảm rủi ro.",
        DanhGia: [],
      },
      {
        MaSach: "S015",
        TenSach: "Lược Sử Loài Người - Sapiens",
        DonGia: 209000,
        SoQuyen: 6,
        NamXuatBan: 2021,
        MaNXB: "NXB005",
        NguonGocTacGia: "Yuval Noah Harari",
        TheLoai: "Khoa học & Lịch sử",
        MoTa: "Cái nhìn toàn cảnh hấp dẫn về tiến trình phát triển của loài người từ thời đồ đá đến kỷ nguyên công nghệ.",
        DanhGia: [],
      },
      {
        MaSach: "S016",
        TenSach: "Vũ Trụ Trong Vỏ Hạt Dẻ",
        DonGia: 135000,
        SoQuyen: 4,
        NamXuatBan: 2019,
        MaNXB: "NXB004",
        NguonGocTacGia: "Stephen Hawking",
        TheLoai: "Khoa học & Lịch sử",
        MoTa: "Giải thích dễ hiểu các khái niệm vật lý hiện đại như thuyết tương đối, hố đen và không-thời gian.",
        DanhGia: [],
      },
    ];

    // sinh ảnh bìa svg local cho từng đầu sách và chuẩn bị document chèn vào mongodb
    const books = rawBooks.map((book, index) => {
      const coverUrl = generateBookCoverSvg(book);
      const createdDate = daysAgo(150 - index * 6);
      return {
        ...book,
        HinhAnh: coverUrl,
        CreatedAt: createdDate,
        UpdatedAt: createdDate,
      };
    });
    await booksCol.insertMany(books);

    // 5. nạp 18 phiếu mượn rải đều 6 tháng gần nhất với đủ 5 trạng thái (gồm cả phiếu đang quá hạn)
    const borrows = [
      // các phiếu đã trả trong 5 tháng trước để biểu đồ 6 tháng lên dáng đẹp
      {
        MaDocGia: "DG001",
        MaSach: "S001",
        MSNV: "NV002",
        NgayDangKy: daysAgo(145),
        NgayMuon: daysAgo(144),
        NgayHenTra: daysAgo(130),
        NgayTra: daysAgo(133),
        TrangThai: "DaTra",
        SoLanGiaHan: 0,
        TienPhat: 0,
        GhiChu: "Trả sách đúng hạn, sách giữ gìn tốt.",
        CreatedAt: daysAgo(145),
        UpdatedAt: daysAgo(133),
      },
      {
        MaDocGia: "DG002",
        MaSach: "S009",
        MSNV: "NV002",
        NgayDangKy: daysAgo(138),
        NgayMuon: daysAgo(137),
        NgayHenTra: daysAgo(123),
        NgayTra: daysAgo(125),
        TrangThai: "DaTra",
        SoLanGiaHan: 0,
        TienPhat: 0,
        GhiChu: "Hoàn tất trả sách.",
        CreatedAt: daysAgo(138),
        UpdatedAt: daysAgo(125),
      },
      {
        MaDocGia: "DG003",
        MaSach: "S005",
        MSNV: "NV003",
        NgayDangKy: daysAgo(115),
        NgayMuon: daysAgo(114),
        NgayHenTra: daysAgo(100),
        NgayTra: daysAgo(97),
        TrangThai: "DaTra",
        SoLanGiaHan: 0,
        TienPhat: 15000,
        GhiChu: "Trả trễ 3 ngày, đã đóng phạt tại quầy.",
        CreatedAt: daysAgo(115),
        UpdatedAt: daysAgo(97),
      },
      {
        MaDocGia: "DG004",
        MaSach: "S002",
        MSNV: "NV002",
        NgayDangKy: daysAgo(108),
        NgayMuon: daysAgo(107),
        NgayHenTra: daysAgo(93),
        NgayTra: daysAgo(95),
        TrangThai: "DaTra",
        SoLanGiaHan: 0,
        TienPhat: 0,
        GhiChu: "",
        CreatedAt: daysAgo(108),
        UpdatedAt: daysAgo(95),
      },
      {
        MaDocGia: "DG001",
        MaSach: "S005",
        MSNV: "NV002",
        NgayDangKy: daysAgo(88),
        NgayMuon: daysAgo(87),
        NgayHenTra: daysAgo(73),
        NgayTra: daysAgo(74),
        TrangThai: "DaTra",
        SoLanGiaHan: 0,
        TienPhat: 0,
        GhiChu: "Đăng ký mượn học đồ án.",
        CreatedAt: daysAgo(88),
        UpdatedAt: daysAgo(74),
      },
      {
        MaDocGia: "DG002",
        MaSach: "S012",
        MSNV: "NV003",
        NgayDangKy: daysAgo(82),
        NgayMuon: daysAgo(81),
        NgayHenTra: daysAgo(67),
        NgayTra: daysAgo(69),
        TrangThai: "DaTra",
        SoLanGiaHan: 0,
        TienPhat: 0,
        GhiChu: "",
        CreatedAt: daysAgo(82),
        UpdatedAt: daysAgo(69),
      },
      {
        MaDocGia: "DG005",
        MaSach: "S007",
        MSNV: "NV001",
        NgayDangKy: daysAgo(76),
        NgayMuon: daysAgo(75),
        NgayHenTra: daysAgo(61),
        NgayTra: daysAgo(55),
        TrangThai: "DaTra",
        SoLanGiaHan: 0,
        TienPhat: 30000,
        GhiChu: "Trả trễ 6 ngày.",
        CreatedAt: daysAgo(76),
        UpdatedAt: daysAgo(55),
      },
      {
        MaDocGia: "DG001",
        MaSach: "S003",
        MSNV: "NV002",
        NgayDangKy: daysAgo(58),
        NgayMuon: daysAgo(57),
        NgayHenTra: daysAgo(43),
        NgayTra: daysAgo(45),
        TrangThai: "DaTra",
        SoLanGiaHan: 0,
        TienPhat: 0,
        GhiChu: "",
        CreatedAt: daysAgo(58),
        UpdatedAt: daysAgo(45),
      },
      {
        MaDocGia: "DG003",
        MaSach: "S006",
        MSNV: "NV003",
        NgayDangKy: daysAgo(50),
        NgayMuon: daysAgo(49),
        NgayHenTra: daysAgo(28),
        NgayTra: daysAgo(30),
        TrangThai: "DaTra",
        SoLanGiaHan: 1,
        TienPhat: 0,
        GhiChu: "Đã gia hạn 1 lần và trả đúng hạn mới.",
        CreatedAt: daysAgo(50),
        UpdatedAt: daysAgo(30),
      },
      {
        MaDocGia: "DG004",
        MaSach: "S015",
        MSNV: "NV002",
        NgayDangKy: daysAgo(42),
        NgayMuon: daysAgo(41),
        NgayHenTra: daysAgo(27),
        NgayTra: daysAgo(29),
        TrangThai: "DaTra",
        SoLanGiaHan: 0,
        TienPhat: 0,
        GhiChu: "",
        CreatedAt: daysAgo(42),
        UpdatedAt: daysAgo(29),
      },
      // 1 phiếu bị từ chối và 1 phiếu độc giả tự hủy
      {
        MaDocGia: "DG002",
        MaSach: "S004",
        MSNV: "NV002",
        NgayDangKy: daysAgo(26),
        NgayMuon: null,
        NgayHenTra: null,
        NgayTra: null,
        TrangThai: "TuChoi",
        SoLanGiaHan: 0,
        TienPhat: 0,
        GhiChu: "Sách đang tạm hết bản lưu thông trong kho.",
        CreatedAt: daysAgo(26),
        UpdatedAt: daysAgo(25),
      },
      {
        MaDocGia: "DG004",
        MaSach: "S011",
        MSNV: null,
        NgayDangKy: daysAgo(19),
        NgayMuon: null,
        NgayHenTra: null,
        NgayTra: null,
        TrangThai: "DaHuy",
        SoLanGiaHan: 0,
        TienPhat: 0,
        GhiChu: "Độc giả hủy do đổi sang cuốn khác.",
        CreatedAt: daysAgo(19),
        UpdatedAt: daysAgo(19),
      },
      // 2 phiếu đang mượn ĐÃ QUÁ HẠN để Dashboard hiển thị cảnh báo quá hạn & tiền phạt tạm tính ngay
      {
        MaDocGia: "DG003",
        MaSach: "S008",
        MSNV: "NV002",
        NgayDangKy: daysAgo(21),
        NgayMuon: daysAgo(20),
        NgayHenTra: daysAgo(6),
        NgayTra: null,
        TrangThai: "DangMuon",
        SoLanGiaHan: 0,
        TienPhat: 0,
        GhiChu: "Mượn tham khảo làm bài tập MongoDB.",
        CreatedAt: daysAgo(21),
        UpdatedAt: daysAgo(20),
      },
      {
        MaDocGia: "DG002",
        MaSach: "S001",
        MSNV: "NV003",
        NgayDangKy: daysAgo(18),
        NgayMuon: daysAgo(17),
        NgayHenTra: daysAgo(3),
        NgayTra: null,
        TrangThai: "DangMuon",
        SoLanGiaHan: 0,
        TienPhat: 0,
        GhiChu: "Đăng ký mượn trực tuyến.",
        CreatedAt: daysAgo(18),
        UpdatedAt: daysAgo(17),
      },
      // 2 phiếu đang mượn CÒN HẠN (có thể test nút gia hạn +7 ngày)
      {
        MaDocGia: "DG001",
        MaSach: "S006",
        MSNV: "NV002",
        NgayDangKy: daysAgo(6),
        NgayMuon: daysAgo(5),
        NgayHenTra: daysFromNow(9),
        NgayTra: null,
        TrangThai: "DangMuon",
        SoLanGiaHan: 0,
        TienPhat: 0,
        GhiChu: "Mượn đọc ôn thi cuối kỳ CT449.",
        CreatedAt: daysAgo(6),
        UpdatedAt: daysAgo(5),
      },
      {
        MaDocGia: "DG004",
        MaSach: "S009",
        MSNV: "NV002",
        NgayDangKy: daysAgo(4),
        NgayMuon: daysAgo(3),
        NgayHenTra: daysFromNow(11),
        NgayTra: null,
        TrangThai: "DangMuon",
        SoLanGiaHan: 0,
        TienPhat: 0,
        GhiChu: "Mượn đọc cuối tuần.",
        CreatedAt: daysAgo(4),
        UpdatedAt: daysAgo(3),
      },
      // 2 phiếu ĐANG CHỜ DUYỆT để test thao tác Duyệt / Từ chối của thủ thư và Hủy của độc giả
      {
        MaDocGia: "DG001",
        MaSach: "S012",
        MSNV: null,
        NgayDangKy: daysAgo(1),
        NgayMuon: null,
        NgayHenTra: null,
        NgayTra: null,
        TrangThai: "ChoDuyet",
        SoLanGiaHan: 0,
        TienPhat: 0,
        GhiChu: "Em hẹn chiều mai ghé quầy nhận sách ạ.",
        CreatedAt: daysAgo(1),
        UpdatedAt: daysAgo(1),
      },
      {
        MaDocGia: "DG004",
        MaSach: "S005",
        MSNV: null,
        NgayDangKy: now,
        NgayMuon: null,
        NgayHenTra: null,
        NgayTra: null,
        TrangThai: "ChoDuyet",
        SoLanGiaHan: 0,
        TienPhat: 0,
        GhiChu: "Đăng ký mượn học lập trình sạch.",
        CreatedAt: now,
        UpdatedAt: now,
      },
    ];
    await borrowsCol.insertMany(borrows);

    console.log("--------------------------------------------------");
    console.log("Nạp dữ liệu mẫu thành công vào 5 collection gốc!");
    console.log(`- nhaxuatban      : ${publishers.length} nhà xuất bản`);
    console.log(`- sach            : ${books.length} đầu sách (đã sinh ảnh bìa SVG local)`);
    console.log(`- nhanvien        : ${staffList.length} nhân viên`);
    console.log(`- docgia          : ${readers.length} độc giả`);
    console.log(`- theodoimuonsach : ${borrows.length} phiếu mượn`);
    console.log("--------------------------------------------------");
    console.log("Tài khoản demo (mật khẩu chung: 123456):");
    console.log("- Admin   : 0901000001 (hoặc NV001)");
    console.log("- Thủ thư : 0901000002 (hoặc NV002)");
    console.log("- Độc giả : 0911000001 (DG001 - hoạt động)");
    console.log("- Độc giả : 0911000005 (DG005 - đang bị khóa)");
    console.log("--------------------------------------------------");
  } catch (err) {
    console.error("Lỗi khi nạp dữ liệu mẫu:", err);
    process.exitCode = 1;
  } finally {
    await closeDB();
  }
}

seed();
