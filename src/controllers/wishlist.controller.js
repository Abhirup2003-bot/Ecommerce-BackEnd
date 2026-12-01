import { Wishlist } from "../models/wishlist.model.js";
import { Product } from "../models/product.model.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { ApiError } from "../utils/ApiError.js";
import { ApiResponse } from "../utils/ApiResponse.js";

const getWishlist = asyncHandler(async (req, res) => {
  const wishlist = await Wishlist.findOne({ user: req.user._id }).populate(
    "products",
  );

  if (!wishlist) {
    return res
      .status(200)
      .json(new ApiResponse(200, { products: [] }, "Wishlist is empty"));
  }

  return res
    .status(200)
    .json(new ApiResponse(200, wishlist, "Wishlist fetched successfully"));
});

const addToWishlist = asyncHandler(async (req, res) => {
  const { productId } = req.body;

  if (!productId) {
    throw new ApiError(400, "Product ID is required");
  }

  const product = await Product.findById(productId);

  if (!product) {
    throw new ApiError(404, "Product not found");
  }

  let wishlist = await Wishlist.findOne({ user: req.user._id });

  if (!wishlist) {
    wishlist = await Wishlist.create({
      user: req.user._id,
      products: [product._id],
    });
  } else {
    const alreadyExists = wishlist.products.some(
      (id) => id.toString() === productId,
    );

    if (!alreadyExists) {
      wishlist.products.push(product._id);
      await wishlist.save();
    }
  }

  const updatedWishlist = await Wishlist.findById(wishlist._id).populate(
    "products",
  );

  return res
    .status(200)
    .json(
      new ApiResponse(
        200,
        updatedWishlist,
        "Product added to wishlist successfully",
      ),
    );
});

const removeFromWishlist = asyncHandler(async (req, res) => {
  const { productId } = req.params;

  const wishlist = await Wishlist.findOne({ user: req.user._id });

  if (!wishlist) {
    throw new ApiError(404, "Wishlist not found");
  }

  wishlist.products = wishlist.products.filter(
    (id) => id.toString() !== productId,
  );

  await wishlist.save();

  const updatedWishlist = await Wishlist.findById(wishlist._id).populate(
    "products",
  );

  return res
    .status(200)
    .json(
      new ApiResponse(200, updatedWishlist, "Product removed from wishlist"),
    );
});

export { getWishlist, addToWishlist, removeFromWishlist };
