const Cart = require('../model/model_cart');
const Product = require('../model/model_product');
const SaleProduct = require('../model/model_sale_product');

// Lấy tất cả giỏ hàng
exports.getAllCarts = async (req, res) => {
  try {
    const carts = await Cart.find().populate('items.product_id');
    res.json({ success: true, data: carts });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// Lấy giỏ hàng theo user_id
exports.getCartByUserId = async (req, res) => {
  try {
    const { user_id } = req.params;
    let cart = await Cart.findOne({ user_id });

    if (!cart) {
      return res.json({ success: true, data: { user_id, items: [] } });
    }

    // Tách items theo type
    const normalItems = cart.items.filter(i => i.type === 'normal' || !i.type);
    const saleItems = cart.items.filter(i => i.type === 'sale');

    // Lấy thông tin chi tiết cho normal products
    const detailedNormalItems = await Promise.all(
      normalItems.map(async item => {
        const product = await Product.findById(item.product_id);
        if (!product) return null; // Bỏ qua nếu product không tồn tại
        return {
          product_id: product,
          quantity: item.quantity,
          size: item.size,
          type: item.type || 'normal'
        };
      })
    );

    // Lấy thông tin chi tiết cho sale products
    const detailedSaleItems = await Promise.all(
      saleItems.map(async item => {
        const product = await SaleProduct.findById(item.product_id);
        if (!product) return null; // Bỏ qua nếu product không tồn tại
        return {
          product_id: product,
          quantity: item.quantity,
          size: item.size,
          type: 'sale'
        };
      })
    );

    // Gộp lại và loại bỏ null items
    const mergedItems = [
      ...detailedNormalItems.filter(item => item !== null),
      ...detailedSaleItems.filter(item => item !== null)
    ];

    res.json({ 
      success: true, 
      data: { 
        _id: cart._id, 
        user_id: cart.user_id, 
        items: mergedItems 
      } 
    });
  } catch (err) {
    console.error('Get cart error:', err);
    res.status(500).json({ success: false, message: err.message });
  }
};

// Lấy giỏ hàng theo user_id (legacy support)
exports.getCartById = async (req, res) => {
  try {
    const { id } = req.params; // userId
    let cart = await Cart.findOne({ user_id: id });

    if (!cart) {
      return res.json({ success: true, data: { user_id: id, items: [] } });
    }

    // Tách items theo type
    const normalItems = cart.items.filter(i => i.type === 'normal' || !i.type);
    const saleItems = cart.items.filter(i => i.type === 'sale');

    // Lấy thông tin chi tiết cho normal products
    const detailedNormalItems = await Promise.all(
      normalItems.map(async item => {
        const product = await Product.findById(item.product_id);
        if (!product) return null;
        return {
          product_id: product,
          quantity: item.quantity,
          size: item.size,
          type: item.type || 'normal'
        };
      })
    );

    // Lấy thông tin chi tiết cho sale products
    const detailedSaleItems = await Promise.all(
      saleItems.map(async item => {
        const product = await SaleProduct.findById(item.product_id);
        if (!product) return null;
        return {
          product_id: product,
          quantity: item.quantity,
          size: item.size,
          type: 'sale'
        };
      })
    );

    // Gộp lại và loại bỏ null items
    const mergedItems = [
      ...detailedNormalItems.filter(item => item !== null),
      ...detailedSaleItems.filter(item => item !== null)
    ];

    res.json({ 
      success: true, 
      data: { 
        _id: cart._id, 
        user_id: cart.user_id, 
        items: mergedItems 
      } 
    });
  } catch (err) {
    console.error('Get cart error:', err);
    res.status(500).json({ success: false, message: err.message });
  }
};

// Thêm sản phẩm vào giỏ
exports.addToCart = async (req, res) => {
  try {
    const { user_id, product_id, size, quantity, type } = req.body;
    
    if (!user_id || !product_id) {
      return res.status(400).json({ success: false, message: 'Thiếu thông tin user_id hoặc product_id' });
    }

    if (!size || !quantity) {
      return res.status(400).json({ success: false, message: 'Thiếu thông tin size hoặc quantity' });
    }

    let cart = await Cart.findOne({ user_id });
    if (!cart) {
      cart = await Cart.create({ user_id, items: [] });
    }

    // Đảm bảo type có giá trị mặc định
    const itemType = type || 'normal';

    // Kiểm tra sản phẩm đã tồn tại trong giỏ chưa
    const index = cart.items.findIndex(
      item => item.product_id.toString() === product_id && item.size === size && item.type === itemType
    );

    if (index >= 0) {
      // Nếu đã có thì tăng số lượng
      cart.items[index].quantity += parseInt(quantity);
    } else {
      // Nếu chưa có thì thêm mới
      cart.items.push({ 
        product_id, 
        size, 
        quantity: parseInt(quantity), 
        type: itemType 
      });
    }

    await cart.save();

    res.json({ 
      success: true, 
      message: 'Thêm vào giỏ hàng thành công', 
      data: cart 
    });
  } catch (err) {
    console.error('Add to cart error:', err);
    res.status(500).json({ success: false, message: err.message });
  }
};

// Cập nhật số lượng
exports.updateItemQuantity = async (req, res) => {
  try {
    const { user_id } = req.params;
    const { product_id, size, quantity, type } = req.body;

    if (!product_id || !size || quantity === undefined) {
      return res.status(400).json({ success: false, message: 'Thiếu thông tin cần thiết' });
    }

    const cart = await Cart.findOne({ user_id });
    if (!cart) {
      return res.status(404).json({ success: false, message: 'Không tìm thấy giỏ hàng' });
    }

    const itemType = type || 'normal';
    const index = cart.items.findIndex(
      item => item.product_id.toString() === product_id && 
              item.size === size && 
              (item.type || 'normal') === itemType
    );

    if (index < 0) {
      return res.status(404).json({ success: false, message: 'Không tìm thấy sản phẩm trong giỏ hàng' });
    }

    cart.items[index].quantity = parseInt(quantity);
    await cart.save();

    res.json({ success: true, message: 'Cập nhật số lượng thành công', data: cart });
  } catch (err) {
    console.error('Update quantity error:', err);
    res.status(500).json({ success: false, message: err.message });
  }
};

// Xoá 1 sản phẩm
exports.deleteItemFromCart = async (req, res) => {
  try {
    const { user_id } = req.params;
    const { product_id, size, type } = req.body;

    if (!product_id || !size) {
      return res.status(400).json({ success: false, message: 'Thiếu thông tin product_id hoặc size' });
    }

    const cart = await Cart.findOne({ user_id });
    if (!cart) {
      return res.status(404).json({ success: false, message: 'Không tìm thấy giỏ hàng' });
    }

    const itemType = type || 'normal';
    cart.items = cart.items.filter(
      item => !(item.product_id.toString() === product_id && 
                item.size === size && 
                (item.type || 'normal') === itemType)
    );

    await cart.save();
    res.json({ success: true, message: 'Xoá sản phẩm thành công', data: cart });
  } catch (err) {
    console.error('Delete item error:', err);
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

// Upsert giỏ hàng (cập nhật hoặc tạo mới)
exports.upsertCart = async (req, res) => {
  try {
    const { user_id, items } = req.body;
    
    if (!user_id) {
      return res.status(400).json({ success: false, message: 'Thiếu user_id' });
    }

    let cart = await Cart.findOne({ user_id });
    
    if (cart) {
      // Cập nhật giỏ hàng hiện có
      cart.items = items || [];
      await cart.save();
    } else {
      // Tạo giỏ hàng mới
      cart = await Cart.create({ user_id, items: items || [] });
    }

    res.json({ success: true, message: 'Cập nhật giỏ hàng thành công', cart });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

module.exports = exports;
