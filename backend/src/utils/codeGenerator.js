// file này dùng để tự động sinh mã nghiệp vụ tăng dần cho các collection
// ví dụ: NXB001, S001, DG001, NV001 giúp người dùng không phải tự gõ mã bằng tay

const { getCollection } = require("../config/db");

// hàm tìm số lớn nhất hiện có theo tiền tố rồi cộng thêm 1 để tạo mã mới không bị trùng
async function generateCode(collectionName, fieldName, prefix, padLength = 3) {
  const collection = getCollection(collectionName);

  // biểu thức chính quy lọc đúng các mã có dạng tiền tố + dãy chữ số (ví dụ ^S\d+$)
  const pattern = new RegExp(`^${prefix}(\\d+)$`);

  // chỉ lấy đúng cột mã cần thiết để truy vấn nhẹ nhất
  const docs = await collection
    .find({ [fieldName]: { $regex: pattern } }, { projection: { [fieldName]: 1, _id: 0 } })
    .toArray();

  // duyệt qua các mã hiện có để tìm số thứ tự lớn nhất (tránh lỗi sắp xếp chuỗi khi vượt qua 999)
  let maxNumber = 0;
  for (const doc of docs) {
    const match = String(doc[fieldName] || "").match(pattern);
    if (match) {
      const currentNumber = Number(match[1]);
      if (currentNumber > maxNumber) {
        maxNumber = currentNumber;
      }
    }
  }

  // ghép tiền tố với số tiếp theo đã đệm số 0 ở đầu (ví dụ 1 -> 001 -> S001)
  const nextNumber = String(maxNumber + 1).padStart(padLength, "0");
  return `${prefix}${nextNumber}`;
}

module.exports = {
  generateCode,
};
