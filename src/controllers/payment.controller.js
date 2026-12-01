import mongoose from "mongoose";
import { Order } from "../models/order.model.js";
import { Payment } from "../models/payment.model.js";
import { Product } from "../models/product.model.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { ApiError } from "../utils/ApiError.js";
import { ApiResponse } from "../utils/ApiResponse.js";

const getPaymentByOrder = asyncHandler(async (req, res) => {
  const { orderId } = req.params;

  if (!mongoose.Types.ObjectId.isValid(orderId)) {
    throw new ApiError(400, "Invalid order ID");
  }

  const payment = await Payment.findOne({
    order: orderId,
    user: req.user._id,
  });

  if (!payment) {
    throw new ApiError(404, "Payment not found");
  }

  return res
    .status(200)
    .json(new ApiResponse(200, payment, "Payment fetched successfully"));
});

// This is a DEMO confirmation endpoint. "demoOutcome" simulates the result a real
// payment gateway would return (e.g. the bank/UPI app's response) — it does NOT let the
// client directly flag an order as paid. Ownership, order state and idempotency are all
// enforced server-side, and no real money or payment credentials are ever involved.
const confirmDemoPayment = asyncHandler(async (req, res) => {
  const { orderId } = req.params;
  const { demoOutcome = "SUCCESS" } = req.body;

  if (!mongoose.Types.ObjectId.isValid(orderId)) {
    throw new ApiError(400, "Invalid order ID");
  }

  if (!["SUCCESS", "FAILED", "CANCELLED"].includes(demoOutcome)) {
    throw new ApiError(400, "Invalid demo payment outcome");
  }

  const order = await Order.findOne({ _id: orderId, user: req.user._id });

  if (!order) {
    throw new ApiError(404, "Order not found");
  }

  if (order.paymentMethod === "COD") {
    throw new ApiError(400, "Cash on delivery orders do not require online payment");
  }

  const payment = await Payment.findOne({ order: order._id, user: req.user._id });

  if (!payment) {
    throw new ApiError(404, "Payment record not found for this order");
  }

  if (payment.status !== "PENDING") {
    throw new ApiError(409, "This payment has already been processed");
  }

  payment.status = demoOutcome;
  await payment.save();

  order.paymentStatus = demoOutcome;

  if (demoOutcome === "SUCCESS") {
    order.status = "CONFIRMED";
  } else {
    order.status = "CANCELLED";

    if (!order.stockRestored) {
      for (const item of order.items) {
        await Product.findByIdAndUpdate(item.product, {
          $inc: { stock: item.quantity },
        });
      }
      order.stockRestored = true;
    }
  }

  await order.save();

  return res
    .status(200)
    .json(
      new ApiResponse(200, { order, payment }, `Demo payment ${demoOutcome.toLowerCase()}`),
    );
});

export { getPaymentByOrder, confirmDemoPayment };
