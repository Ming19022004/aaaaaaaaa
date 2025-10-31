const Cart = require('../model/model_cart');
const Product = require('../model/model_product');
const SaleProduct = require('../model/model_sale_product');

// Lấy giỏ hàng theo user_id
exports.getCartById = async (req, res) => {
  try {
    const { id } = req.params; // userId
    let cart = await Cart.findOne({ user_id: id });

    if (!cart) {
      cart = await Cart.create({ user_id: id, items: [] });
    }

    const normalItems = cart.items.filter(i => i.type !== 'sale');
    const saleItems = cart.items.filter(i => i.type === 'sale');

    // Populate normal items
    const populatedCart = await Cart.findById(cart._id)
      .populate({
        path: 'items.product_id',
        match: { _id: { $in: normalItems.map(i => i.product_id) } }
      });

    // Sale items detail
    const detailedSaleItems = await Promise.all(
      saleItems.map(async item => {
        const product = await SaleProduct.findById(item.product_id);
        return {
          ...item.toObject(),
          product_id: product
        };
      })
    );

    const mergedItems = [
      ...populatedCart.items.filter(item => item.product_id),
      ...detailedSaleItems
    ];

    res.json({ success: true, data: { _id: cart._id, user_id: cart.user_id, items: mergedItems } });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// Thêm sản phẩm vào giỏ
exports.addToCart = async (req, res) => {
  try {
    const { user_id, product_id, size, quantity, type } = req.body;
    if (!user_id || !product_id) return res.status(400).json({ success: false, message: 'Thiếu thông tin' });

    let cart = await Cart.findOne({ user_id });
    if (!cart) cart = await Cart.create({ user_id, items: [] });

    // Kiểm tra sản phẩm đã tồn tại trong giỏ chưa
    const index = cart.items.findIndex(
      item => item.product_id.toString() === product_id && item.size === size
    );

    if (index >= 0) {
      cart.items[index].quantity += quantity;
    } else {
      cart.items.push({ product_id, size, quantity, type });
    }

    await cart.save();

    res.json({ success: true, message: 'Thêm vào giỏ hàng thành công', cart });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// Cập nhật số lượng
exports.updateItemQuantity = async (req, res) => {
  try {
    const { user_id } = req.params;
    const { product_id, size, quantity } = req.body;

    const cart = await Cart.findOne({ user_id });
    if (!cart) return res.status(404).json({ success: false, message: 'Không tìm thấy giỏ hàng' });

    const index = cart.items.findIndex(
      item => item.product_id.toString() === product_id && item.size === size
    );

    if (index < 0) return res.status(404).json({ success: false, message: 'Không tìm thấy sản phẩm' });

    cart.items[index].quantity = quantity;
    await cart.save();

    res.json({ success: true, message: 'Cập nhật số lượng thành công', cart });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// Xoá 1 sản phẩm
exports.deleteItemFromCart = async (req, res) => {
  try {
    const { user_id } = req.params;
    const { product_id, size } = req.body;

    const cart = await Cart.findOne({ user_id });
    if (!cart) return res.status(404).json({ success: false, message: 'Không tìm thấy giỏ hàng' });

    cart.items = cart.items.filter(
      item => !(item.product_id.toString() === product_id && item.size === size)
    );

    await cart.save();
    res.json({ success: true, message: 'Xoá sản phẩm thành công', cart });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// Xoá toàn bộ giỏ hàng
exports.deleteCartByUserId = async (req, res) => {
  try {
    const { user_id } = req.params;
    await Cart.findOneAndDelete({ user_id });
    res.json({ success: true, message: 'Đã xoá toàn bộ giỏ hàng' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};
