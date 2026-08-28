import { Cart } from "../model/cart.model.js";
import { Product } from "../model/product.model.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { ApiError } from "../utils/ApiError.js";
import { ApiResponse } from "../utils/ApiResponse.js";

const addToCart = asyncHandler(async (req, res) => {
  const { productId, quantity = 1 } = req.body;

  if (!productId) {
    throw new ApiError(400, "Product ID is required");
  }

  const parsedQuantity = Number(quantity);

  if (!Number.isInteger(parsedQuantity) || parsedQuantity < 1) {
    throw new ApiError(400, "Quantity must be at least 1");
  }

  const product = await Product.findById(productId);

  if (!product) {
    throw new ApiError(404, "Product not found");
  }

  if (product.stock < parsedQuantity) {
    throw new ApiError(400, "Insufficient stock");
  }

  let cart = await Cart.findOne({
    user: req.user._id,
  });

  if (!cart) {
    cart = await Cart.create({
      user: req.user._id,
      items: [
        {
          product: product._id,
          quantity: parsedQuantity,
        },
      ],
    });
  } else {
    const existingItem = cart.items.find(
      (item) => item.product.toString() === productId,
    );

    if (existingItem) {
      const newQuantity = existingItem.quantity + parsedQuantity;

      if (newQuantity > product.stock) {
        throw new ApiError(400, "Requested quantity exceeds available stock");
      }

      existingItem.quantity = newQuantity;
    } else {
      cart.items.push({
        product: product._id,
        quantity: parsedQuantity,
      });
    }

    await cart.save();
  }

  const updatedCart = await Cart.findById(cart._id).populate("items.product");

  return res
    .status(200)
    .json(
      new ApiResponse(200, updatedCart, "Product added to cart successfully"),
    );
});

const getCart = asyncHandler(async (req, res) => {
  const cart = await Cart.findOne({
    user: req.user._id,
  }).populate("items.product");

  if (!cart) {
    return res.status(200).json(
      new ApiResponse(
        200,
        {
          items: [],
        },
        "Cart is empty",
      ),
    );
  }

  return res
    .status(200)
    .json(new ApiResponse(200, cart, "Cart fetched successfully"));
});

const updateCartItem = asyncHandler(async (req, res) => {
  const { productId } = req.params;
  const { quantity } = req.body;

  const parsedQuantity = Number(quantity);

  if (!Number.isInteger(parsedQuantity) || parsedQuantity < 1) {
    throw new ApiError(400, "Quantity must be at least 1");
  }

  const product = await Product.findById(productId);

  if (!product) {
    throw new ApiError(404, "Product not found");
  }

  if (parsedQuantity > product.stock) {
    throw new ApiError(400, "Requested quantity exceeds available stock");
  }

  const cart = await Cart.findOne({
    user: req.user._id,
  });

  if (!cart) {
    throw new ApiError(404, "Cart not found");
  }

  const item = cart.items.find((item) => item.product.toString() === productId);

  if (!item) {
    throw new ApiError(404, "Product is not in cart");
  }

  item.quantity = parsedQuantity;

  await cart.save();

  const updatedCart = await Cart.findById(cart._id).populate("items.product");

  return res
    .status(200)
    .json(new ApiResponse(200, updatedCart, "Cart updated successfully"));
});

const removeCartItem = asyncHandler(async (req, res) => {
  const { productId } = req.params;



  const cart = await Cart.findOne({
    user: req.user._id,
  });



  if (!cart) {
    throw new ApiError(404, "Cart not found");
  }

  const itemExists = cart.items.some(
    (item) => item.product.toString() === productId,
  );

  if (!itemExists) {
    throw new ApiError(404, "Product is not in cart");
  }

  cart.items = cart.items.filter(
    (item) => item.product.toString() !== productId,
  );

 

  await cart.save();

  const updatedCart = await Cart.findById(cart._id).populate("items.product");

  return res
    .status(200)
    .json(new ApiResponse(200, updatedCart, "Product removed from cart"));
});

const clearCart = asyncHandler(async (req, res) => {
  const cart = await Cart.findOne({
    user: req.user._id,
  });

  if (!cart) {
    return res
      .status(200)
      .json(new ApiResponse(200, { items: [] }, "Cart is already empty"));
  }

  cart.items = [];

  await cart.save();

  return res
    .status(200)
    .json(new ApiResponse(200, cart, "Cart cleared successfully"));
});

export { addToCart, getCart, updateCartItem, removeCartItem, clearCart };
