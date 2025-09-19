import orderModel from "../models/orderModel.js";
import userModel from "../models/userModel.js";
import Stripe from "stripe";

//Global Variable for Payments
const currency = "Pkr";
const delivery_charges = 10;

// GateWary Initialization
const stripe = new Stripe(process.env.STRIPE_SECRET_KEY);

//Controller Function for placing orders using COD method (No authentication required)
const placeOrderCOD = async (req, res) => {
  try {
    const { items, amount, address } = req.body;
    const userId = req.body.userId || ""; // Optional for guest users

    // Validate required address fields
    if (
      !address ||
      !address.firstName ||
      !address.lastName ||
      !address.email ||
      !address.phone
    ) {
      return res.json({
        success: false,
        message: "Name, email, and phone are required for COD orders",
      });
    }

    const orderData = {
      userId,
      items,
      amount,
      address,
      paymentMethod: "cod",
      payment: false,
      date: Date.now(),
    };

    const newOrder = new orderModel(orderData);
    await newOrder.save();

    // Only clear cart if user is authenticated
    if (userId) {
      await userModel.findByIdAndUpdate(userId, { cartData: {} });
    }

    res.json({ success: true, message: "Order Placed", orderId: newOrder._id });
  } catch (error) {
    console.log(error);
    res.json({ success: false, message: error.message });
  }
};

//Controller Function for placing orders using STRIPE method (Authentication required)
const placeOrderStripe = async (req, res) => {
  try {
    const { userId, items, amount, address } = req.body;
    const { origin } = req.headers;

    // Authentication REQUIRED for Stripe payments
    if (!userId) {
      return res.json({
        success: false,
        message: "Authentication required for Stripe payments",
      });
    }

    // Verify user exists for authenticated Stripe orders
    const user = await userModel.findById(userId);
    if (!user) {
      return res.json({ success: false, message: "User not found" });
    }

    const orderData = {
      userId,
      items,
      amount,
      address,
      paymentMethod: "Stripe",
      payment: false,
      date: Date.now(),
    };

    const newOrder = new orderModel(orderData);
    await newOrder.save();

    const line_items = items.map((item) => ({
      price_data: {
        currency: currency,
        product_data: { name: item.name },
        unit_amount: item.price * 100 * 277, //convert into pakistani currency "Pkr"
      },
      quantity: item.quantity,
    }));

    line_items.push({
      price_data: {
        currency: currency,
        product_data: { name: "Delivery Charges" },
        unit_amount: delivery_charges * 100 * 277,
      },
      quantity: 1,
    });

    const session = await stripe.checkout.sessions.create({
      success_url: `${origin}/verify?success=true&orderId=${newOrder._id}`,
      cancel_url: `${origin}/verify?success=false&orderId=${newOrder._id}`,
      line_items,
      mode: "payment",
    });

    res.json({ success: true, session_url: session.url });
  } catch (error) {
    console.log(error);
    res.json({ success: false, message: error.message });
  }
};

// Controller function for verifying Stripe
const verifyStripe = async (req, res) => {
  const { orderId, success } = req.body;
  const userId = req.body.userId || ""; // Optional for guest verification

  try {
    if (success === "true") {
      await orderModel.findByIdAndUpdate(orderId, { payment: true });

      // Only clear cart if user is authenticated
      if (userId) {
        await userModel.findByIdAndUpdate(userId, { cartData: {} });
      }

      res.json({ success: true });
    } else {
      await orderModel.findByIdAndDelete(orderId);
      res.json({ success: false });
    }
  } catch (error) {
    console.log(error);
    res.json({ success: false, message: error.message });
  }
};

//Controller Function for getting all orders data for Admin Panel
const allOrders = async (req, res) => {
  try {
    const orders = await orderModel.find({});

    const latestOrder = await orderModel
      .findOne()
      .sort({ date: -1 })
      .select("date");

    const orderRegistration = latestOrder ? latestOrder.date : null;

    res.json({
      success: true,
      orders,
      orderRegistration: orderRegistration,
    });
  } catch (error) {
    console.log(error);
    res.json({ success: false, message: error.message });
  }
};

//Controller Function for getting user orders data for frontEnd
const userOrders = async (req, res) => {
  try {
    const { userId } = req.body;

    if (!userId) {
      return res.json({ success: false, message: "User ID required" });
    }

    // For authenticated users, get their orders
    const orders = await orderModel.find({ userId }).sort({ date: -1 });

    res.json({
      success: true,
      orders,
      message: `Found ${orders.length} orders`,
    });
  } catch (error) {
    console.log(error);
    res.json({ success: false, message: error.message });
  }
};

//Controller Function for updating user orders status
const updateStatus = async (req, res) => {
  try {
    const { orderId, status } = req.body;

    // Create update object with the new status
    const updateData = { status };

    // If status is being changed to "Delivered", also set payment to true
    if (status === "Delivered") {
      updateData.payment = true;
    } else {
      updateData.payment = false;
    }

    await orderModel.findByIdAndUpdate(orderId, updateData);
    res.json({ success: true, message: "Status Updated" });
  } catch (error) {
    console.log(error);
    res.json({ success: false, message: error.message });
  }
};

// Controller function to get total revenue and order statistics
const getRevenueStats = async (req, res) => {
  try {
    // Get all orders
    const orders = await orderModel.find({});

    // Calculate metrics
    const totalOrders = orders.length;
    const paidOrders = orders.filter((order) => order.payment === true);
    const unpaidOrders = orders.filter((order) => order.payment === false);

    // Calculate revenue from paid orders
    const totalRevenue = paidOrders.reduce(
      (sum, order) => sum + order.amount,
      0
    );

    // Calculate pending amount from unpaid orders
    const pendingAmount = unpaidOrders.reduce(
      (sum, order) => sum + order.amount,
      0
    );

    // Calculate orders by status
    const statusCounts = {};
    orders.forEach((order) => {
      statusCounts[order.status] = (statusCounts[order.status] || 0) + 1;
    });

    // Calculate COD vs Stripe payments
    const paymentMethodCounts = {};
    orders.forEach((order) => {
      paymentMethodCounts[order.paymentMethod] =
        (paymentMethodCounts[order.paymentMethod] || 0) + 1;
    });

    // Calculate delivered vs non-delivered orders
    const deliveredOrders = orders.filter(
      (order) =>
        order.status.toLowerCase().includes("delivered") ||
        order.status.toLowerCase().includes("completed")
    );

    const nonDeliveredOrders = orders.filter(
      (order) =>
        !order.status.toLowerCase().includes("delivered") &&
        !order.status.toLowerCase().includes("completed")
    );

    // Calculate revenue from delivered orders
    const deliveredRevenue = deliveredOrders
      .filter((order) => order.payment === true)
      .reduce((sum, order) => sum + order.amount, 0);

    // Calculate revenue from paid but not delivered orders
    const paidButNotDelivered = nonDeliveredOrders
      .filter((order) => order.payment === true)
      .reduce((sum, order) => sum + order.amount, 0);

    res.json({
      success: true,
      data: {
        // Order counts
        totalOrders,
        paidOrders: paidOrders.length,
        unpaidOrders: unpaidOrders.length,

        // Revenue metrics
        totalRevenue,
        pendingAmount,
        deliveredRevenue,
        paidButNotDelivered,

        // Status breakdown
        deliveredOrders: deliveredOrders.length,
        nonDeliveredOrders: nonDeliveredOrders.length,

        // Detailed breakdowns
        statusBreakdown: statusCounts,
        paymentMethodBreakdown: paymentMethodCounts,

        // Additional insights
        averageOrderValue: totalOrders > 0 ? totalRevenue / totalOrders : 0,
        conversionRate:
          totalOrders > 0 ? (paidOrders.length / totalOrders) * 100 : 0,

        // Time-based metrics (if you have date field)
        recentOrders: orders
          .sort((a, b) => b.date - a.date)
          .slice(0, 10)
          .map((order) => ({
            id: order._id,
            amount: order.amount,
            status: order.status,
            payment: order.payment,
            date: order.date,
          })),
      },
    });
  } catch (error) {
    console.log(error);
    res.json({ success: false, message: error.message });
  }
};

export {
  placeOrderCOD,
  placeOrderStripe,
  allOrders,
  userOrders,
  updateStatus,
  verifyStripe,
  getRevenueStats,
};
