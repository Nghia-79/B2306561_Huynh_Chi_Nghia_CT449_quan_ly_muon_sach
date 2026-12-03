// file này là tầng controller cho module nhà xuất bản (publishers)
// tiếp nhận request từ route, gọi publisher.service và trả về json chuẩn

const publisherService = require("../services/publisher.service");

// lấy danh sách toàn bộ nhà xuất bản (có thể truyền ?search=... để tìm kiếm)
async function getAll(req, res, next) {
  try {
    const items = await publisherService.listPublishers(req.query);
    return res.json({
      success: true,
      data: items,
    });
  } catch (err) {
    return next(err);
  }
}

// lấy chi tiết một nhà xuất bản theo MaNXB
async function getByCode(req, res, next) {
  try {
    const item = await publisherService.getPublisherByCode(req.params.maNXB);
    return res.json({
      success: true,
      data: item,
    });
  } catch (err) {
    return next(err);
  }
}

// thêm mới nhà xuất bản
async function create(req, res, next) {
  try {
    const item = await publisherService.createPublisher(req.body);
    return res.status(201).json({
      success: true,
      message: "Thêm nhà xuất bản thành công.",
      data: item,
    });
  } catch (err) {
    return next(err);
  }
}

// cập nhật thông tin nhà xuất bản theo MaNXB
async function update(req, res, next) {
  try {
    const item = await publisherService.updatePublisher(req.params.maNXB, req.body);
    return res.json({
      success: true,
      message: "Cập nhật nhà xuất bản thành công.",
      data: item,
    });
  } catch (err) {
    return next(err);
  }
}

// xóa nhà xuất bản theo MaNXB
async function remove(req, res, next) {
  try {
    await publisherService.deletePublisher(req.params.maNXB);
    return res.json({
      success: true,
      message: "Xóa nhà xuất bản thành công.",
    });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  getAll,
  getByCode,
  create,
  update,
  remove,
};
