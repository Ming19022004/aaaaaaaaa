const Product = require("../model/model_product");
const ProductSize = require("../model/model_product_size");
const { Types } = require("mongoose");

// Lấy danh sách tất cả sản phẩm
exports.getAllProducts = async (req, res) => {
  try {
    const products = await Product.find().populate("sizes");
    res.json(products);
  } catch (error) {
    res.status(500).json({
      message: "Lỗi khi lấy danh sách sản phẩm",
      error: error.message,
    });
  }
};

// Tìm kiếm sản phẩm
exports.searchProducts = async (req, res) => {
  try {
    const { keyword } = req.query;
    if (!keyword) {
      return res.status(400).json({
        status: 400,
        message: "Vui lòng cung cấp từ khóa tìm kiếm",
        data: null,
      });
    }

    const products = await Product.find({
      $or: [
        { name: { $regex: keyword, $options: 'i' } },
        { description: { $regex: keyword, $options: 'i' } }
      ]
    }).populate("sizes");

    res.json({
      status: 200,
      message: "Tìm kiếm thành công",
      data: products,
    });
  } catch (error) {
    res.status(500).json({
      status: 500,
      message: "Lỗi server",
      error: error.message,
    });
  }
};

// Lấy sản phẩm theo category
exports.getProductsByCategory = async (req, res) => {
  try {
    const { categoryCode } = req.params;
    const products = await Product.find({ categoryCode }).populate("sizes");
    
    res.json({
      status: 200,
      message: "Lấy sản phẩm theo danh mục thành công",
      data: products,
    });
  } catch (error) {
    res.status(500).json({
      status: 500,
      message: "Lỗi server",
      error: error.message,
    });
  }
};

// Lấy chi tiết sản phẩm theo ID
exports.getProductById = async (req, res) => {
  try {
    const { id } = req.params;

    if (!Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        status: 400,
        message: "ID không hợp lệ",
        data: null,
      });
    }

    const objectId = new Types.ObjectId(id);
    const result = await Product.findById(objectId).populate('sizes');

    if (result) {
      res.json({
        status: 200,
        message: "Đã tìm thấy sản phẩm",
        data: result,
      });
    } else {
      res.status(404).json({
        status: 404,
        message: "Không tìm thấy sản phẩm",
        data: null,
      });
    }
  } catch (error) {
    console.error("Get product error:", error);
    res.status(500).json({
      status: 500,
      message: "Lỗi server",
      error: error.message,
    });
  }
};

// Tạo sản phẩm mới
exports.createProduct = async (req, res) => {
  try {
    const {
      name,
      price,
      stock,
      sold = 0,
      description,
      images,
      categoryCode,
      size_items,
    } = req.body;

    // Validation
    if (
      !name ||
      !price ||
      !stock ||
      !description ||
      !images ||
      !Array.isArray(images) ||
      !categoryCode
    ) {
      return res.status(400).json({
        status: 400,
        message: "Thiếu thông tin bắt buộc để tạo sản phẩm",
      });
    }
    // Validate images array
    if (images.length === 0) {
      return res.status(400).json({
        status: 400,
        message: "Sản phẩm phải có ít nhất một hình ảnh",
      });
    }

    if (price <= 0) {
      return res.status(400).json({
        status: 400,
        message: "Giá sản phẩm phải lớn hơn 0",
      });
    }

    if (stock < 0) {
      return res.status(400).json({
        status: 400,
        message: "Số lượng tồn kho không được âm",
      });
    }

    if (sold < 0) {
      return res.status(400).json({
        status: 400,
        message: "Số lượng đã bán không được âm",
      });
    }

    const product = new Product({
      name,
      price,
      stock,
      sold,
      description,
      images,
      categoryCode,
    });

    const savedProduct = await product.save();

    res.status(201).json({
      status: 201,
      message: "Tạo sản phẩm thành công",
      data: savedProduct,
    });
  } catch (error) {
    console.error("Create product error:", error);
    res.status(500).json({
      status: 500,
      message: "Lỗi khi tạo sản phẩm",
      error: error.message,
    });
  }
};

// Cập nhật sản phẩm
exports.updateProduct = async (req, res) => {
  try {
    const {
      name,
      price,
      stock,
      sold,
      description,
      images,
      categoryCode,
    } = req.body;

    const objectId = new Types.ObjectId(req.params.id);

    const product = await Product.findById(objectId);
    if (!product) {
      return res.status(404).json({
        status: 404,
        message: "Không tìm thấy sản phẩm",
      });
    }

    // Validation
    if (price !== undefined && price <= 0) {
      return res.status(400).json({
        status: 400,
        message: "Giá sản phẩm phải lớn hơn 0",
      });
    }

    if (stock !== undefined && stock < 0) {
      return res.status(400).json({
        status: 400,
        message: "Số lượng tồn kho không được âm",
      });
    }

    if (sold !== undefined && sold < 0) {
      return res.status(400).json({
        status: 400,
        message: "Số lượng đã bán không được âm",
      });
    }

    // Update fields
    if (name) product.name = name;
    if (price !== undefined) product.price = price;
    if (stock !== undefined) product.stock = stock;
    if (sold !== undefined) product.sold = sold;
    if (description) product.description = description;
    if (images && Array.isArray(images)) product.images = images;
    if (categoryCode) product.categoryCode = categoryCode;

    const updatedProduct = await product.save();

    res.json({
      status: 200,
      message: "Cập nhật sản phẩm thành công",
      data: updatedProduct,
    });
  } catch (error) {
    console.error("Update product error:", error);
    res.status(500).json({
      status: 500,
      message: "Lỗi khi cập nhật sản phẩm",
      error: error.message,
    });
  }
};

// Xóa sản phẩm
exports.deleteProduct = async (req, res) => {
  try {
    const objectId = new Types.ObjectId(req.params.id);
    const product = await Product.findByIdAndDelete(objectId);

    if (!product) {
      return res.status(404).json({
        status: 404,
        message: "Không tìm thấy sản phẩm",
      });
    }

    res.json({
      status: 200,
      message: "Xóa sản phẩm thành công",
    });
  } catch (error) {
    console.error("Delete product error:", error);
    res.status(500).json({
      status: 500,
      message: "Lỗi khi xóa sản phẩm",
      error: error.message,
    });
  }
};

module.exports = exports;