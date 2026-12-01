import mongoose from "mongoose";
import { Cart } from "../models/cart.model.js";
import { Order } from "../models/order.model.js";
import { Payment } from "../models/payment.model.js";
import { Product } from "../models/product.model.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { ApiError } from "../utils/ApiError.js";
import { ApiResponse } from "../utils/ApiResponse.js";

const PAYMENT_METHODS = ["DEMO_UPI", "DEMO_CARD", "COD"];

const createOrder = asyncHandler(async (req, res) => {
  const { shippingAddress, paymentMethod } = req.body;

  if (!shippingAddress) {
    throw new ApiError(400, "Shipping address is required");
  }

  if (!paymentMethod || !PAYMENT_METHODS.includes(paymentMethod)) {
    throw new ApiError(400, "A valid payment method is required");
  }

  const requiredAddressFields = [
    "fullName",
    "phone",
    "address",
    "city",
    "state",
    "postalCode",
  ];

  for (const field of requiredAddressFields) {
    if (!shippingAddress[field] || !String(shippingAddress[field]).trim()) {
      throw new ApiError(400, `Shipping address ${field} is required`);
    }
  }

  if (!/^\d{10}$/.test(String(shippingAddress.phone).trim())) {
    throw new ApiError(400, "Phone number must be a valid 10-digit number");
  }

  if (!/^\d{6}$/.test(String(shippingAddress.postalCode).trim())) {
    throw new ApiError(400, "Postal code must be a valid 6-digit PIN code");
  }

  const cart = await Cart.findOne({ user: req.user._id }).populate(
    "items.product",
  );

  if (!cart || cart.items.length === 0) {
    throw new ApiError(400, "Cart is empty");
  }

  const orderItems = [];

  for (const cartItem of cart.items) {
    const product = cartItem.product;

    if (!product) {
      throw new ApiError(400, "One of the products in your cart no longer exists");
    }

    if (product.stock < cartItem.quantity) {
      throw new ApiError(
        400,
        `Insufficient stock for "${product.name}". Only ${product.stock} left`,
      );
    }

    const subtotal = product.price * cartItem.quantity;

    orderItems.push({
      product: product._id,
      name: product.name,
      price: product.price,
      quantity: cartItem.quantity,
      subtotal,
    });
  }

  const totalAmount = orderItems.reduce(
    (total, item) => total + item.subtotal,
    0,
  );

  // Reserve stock at order creation so it can't be oversold while payment is pending.
  for (const item of orderItems) {
    const updated = await Product.findOneAndUpdate(
      { _id: item.product, stock: { $gte: item.quantity } },
      { $inc: { stock: -item.quantity } },
    );

    if (!updated) {
      // Roll back any decrements already applied for earlier items in this order.
      for (const rollbackItem of orderItems) {
        if (rollbackItem.product === item.product) break;
        await Product.findByIdAndUpdate(rollbackItem.product, {
          $inc: { stock: rollbackItem.quantity },
        });
      }

      throw new ApiError(400, `Insufficient stock for "${item.name}"`);
    }
  }

  const order = await Order.create({
    user: req.user._id,
    items: orderItems,
    shippingAddress,
    totalAmount,
    paymentMethod,
    paymentStatus: paymentMethod === "COD" ? "PENDING" : "PENDING",
    status: "PENDING",
  });

  const transactionReference = `DEMO-${order._id}-${Date.now()}`;

  const payment = await Payment.create({
    order: order._id,
    user: req.user._id,
    amount: totalAmount,
    method: paymentMethod,
    status: "PENDING",
    transactionReference,
  });

  // Cash on delivery has no online payment step, confirm the order immediately.
  if (paymentMethod === "COD") {
    order.status = "CONFIRMED";
    await order.save();
    payment.status = "SUCCESS";
    await payment.save();
  }

  cart.items = [];
  await cart.save();

  return res.status(201).json(
    new ApiResponse(
      201,
      { order, payment },
      "Order created successfully",
    ),
  );
});

const getMyOrders = asyncHandler(async (req, res) => {
  const orders = await Order.find({
    user: req.user._id,
  }).sort({ createdAt: -1 });

  return res
    .status(200)
    .json(new ApiResponse(200, orders, "Orders fetched successfully"));
});

const getOrderById = asyncHandler(async (req, res) => {
  const { id } = req.params;

  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new ApiError(400, "Invalid order ID");
  }

  const order = await Order.findOne({
    _id: id,
    user: req.user._id,
  }).populate("items.product");

  if (!order) {
    throw new ApiError(404, "Order not found");
  }

  const payment = await Payment.findOne({ order: order._id });

  return res
    .status(200)
    .json(new ApiResponse(200, { order, payment }, "Order fetched successfully"));
});

const restoreStockForOrder = async (order) => {
  if (order.stockRestored) return;

  for (const item of order.items) {
    await Product.findByIdAndUpdate(item.product, {
      $inc: { stock: item.quantity },
    });
  }

  order.stockRestored = true;
};

const cancelOrder = asyncHandler(async (req, res) => {
  const { id } = req.params;

  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new ApiError(400, "Invalid order ID");
  }

  const order = await Order.findOne({
    _id: id,
    user: req.user._id,
  });

  if (!order) {
    throw new ApiError(404, "Order not found");
  }

  if (order.status === "SHIPPED" || order.status === "DELIVERED") {
    throw new ApiError(400, "Order cannot be cancelled");
  }

  if (order.status === "CANCELLED") {
    throw new ApiError(400, "Order is already cancelled");
  }

  order.status = "CANCELLED";

  await restoreStockForOrder(order);

  await order.save();

  const payment = await Payment.findOne({ order: order._id });

  if (payment && payment.status === "PENDING") {
    payment.status = "CANCELLED";
    await payment.save();
    order.paymentStatus = "CANCELLED";
    await order.save();
  }

  return res
    .status(200)
    .json(new ApiResponse(200, order, "Order cancelled successfully"));
});

// Admin: list all orders
const getAllOrders = asyncHandler(async (req, res) => {
  const orders = await Order.find({})
    .populate("user", "name email")
    .sort({ createdAt: -1 });

  return res
    .status(200)
    .json(new ApiResponse(200, orders, "Orders fetched successfully"));
});

// Admin: update order status
const ORDER_STATUSES = [
  "PENDING",
  "CONFIRMED",
  "PROCESSING",
  "SHIPPED",
  "DELIVERED",
  "CANCELLED",
];

const updateOrderStatus = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { status } = req.body;

  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new ApiError(400, "Invalid order ID");
  }

  if (!status || !ORDER_STATUSES.includes(status)) {
    throw new ApiError(400, "A valid order status is required");
  }

  const order = await Order.findById(id);

  if (!order) {
    throw new ApiError(404, "Order not found");
  }

  if (order.status === "CANCELLED" || order.status === "DELIVERED") {
    throw new ApiError(400, `Order is already ${order.status} and cannot be updated`);
  }

  if (status === "CANCELLED") {
    await restoreStockForOrder(order);
  }

  order.status = status;
  await order.save();

  return res
    .status(200)
    .json(new ApiResponse(200, order, "Order status updated successfully"));
});

export {
  createOrder,
  getMyOrders,
  getOrderById,
  cancelOrder,
  getAllOrders,
  updateOrderStatus,
};
