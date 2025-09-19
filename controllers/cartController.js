import userModel from "../models/userModel.js";

//Controller function for adding product to user cart with enhanced attributes
const addToCart = async (req, res) => {
  try {
    const { userId, itemId, color, size, volume } = req.body;
    const userData = await userModel.findById(userId);

    if (!userData) {
      return res.json({ success: false, message: "User not found" });
    }

    let cartData = userData.cartData || {};

    // Create a unique key for this combination of attributes
    const itemKey = `${itemId}-${color || ""}-${size || ""}-${volume || ""}`;

    if (cartData[itemKey]) {
      cartData[itemKey].quantity += 1;
    } else {
      cartData[itemKey] = {
        quantity: 1,
        color: color || "",
        size: size || "",
        volume: volume || "",
      };
    }

    await userModel.findByIdAndUpdate(userId, { cartData });
    res.json({ success: true, message: "Added to Cart", cartData });
  } catch (error) {
    console.log(error);
    res.json({ success: false, message: error.message });
  }
};

//Controller function for updating product in user cart
const updateCart = async (req, res) => {
  try {
    const { userId, itemId, color, size, volume, quantity } = req.body;
    const userData = await userModel.findById(userId);

    if (!userData) {
      return res.json({ success: false, message: "User not found" });
    }

    let cartData = userData.cartData || {};

    // Create the unique key
    const itemKey = `${itemId}-${color || ""}-${size || ""}-${volume || ""}`;

    if (cartData[itemKey]) {
      if (quantity <= 0) {
        // Remove item if quantity is 0 or less
        delete cartData[itemKey];
      } else {
        cartData[itemKey].quantity = quantity;
      }
    } else if (quantity > 0) {
      // Add new item if it doesn't exist and quantity is positive
      cartData[itemKey] = {
        quantity,
        color: color || "",
        size: size || "",
        volume: volume || "",
      };
    }

    await userModel.findByIdAndUpdate(userId, { cartData });
    res.json({ success: true, message: "Cart Updated", cartData });
  } catch (error) {
    console.log(error);
    res.json({ success: false, message: error.message });
  }
};

//Controller function for removing product from user cart
const removeFromCart = async (req, res) => {
  try {
    const { userId, itemId, color, size, volume } = req.body;
    const userData = await userModel.findById(userId);

    if (!userData) {
      return res.json({ success: false, message: "User not found" });
    }

    let cartData = userData.cartData || {};

    // Create the unique key
    const itemKey = `${itemId}-${color || ""}-${size || ""}-${volume || ""}`;

    if (cartData[itemKey]) {
      delete cartData[itemKey];
      await userModel.findByIdAndUpdate(userId, { cartData });
      res.json({ success: true, message: "Item removed from cart", cartData });
    } else {
      res.json({ success: false, message: "Item not found in cart" });
    }
  } catch (error) {
    console.log(error);
    res.json({ success: false, message: error.message });
  }
};

//Controller function for get product data from user cart
const getUserCart = async (req, res) => {
  try {
    const { userId } = req.body;
    const userData = await userModel.findById(userId);

    if (!userData) {
      return res.json({ success: false, message: "User not found" });
    }

    const cartData = userData.cartData || {};
    res.json({ success: true, cartData });
  } catch (error) {
    console.log(error);
    res.json({ success: false, message: error.message });
  }
};

// Controller function to clear entire cart
const clearCart = async (req, res) => {
  try {
    const { userId } = req.body;
    const userData = await userModel.findById(userId);

    if (!userData) {
      return res.json({ success: false, message: "User not found" });
    }

    await userModel.findByIdAndUpdate(userId, { cartData: {} });
    res.json({ success: true, message: "Cart cleared" });
  } catch (error) {
    console.log(error);
    res.json({ success: false, message: error.message });
  }
};

export { addToCart, updateCart, removeFromCart, getUserCart, clearCart };
