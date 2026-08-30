import { Product } from "../models/product.model.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { ApiError } from "../utils/ApiError.js";
import { ApiResponse } from "../utils/ApiResponse.js";
import {
  uploadOnCloudinary,
  deleteFromCloudinary,
} from "../utils/cloudinary.js";

const generateSKU = async (category) => {
  const prefix = category.substring(0, 3).toUpperCase();

  let number = (await Product.countDocuments({ category })) + 1;

  let sku = `${prefix}-${String(number).padStart(4, "0")}`;

  // Check if SKU already exists
  while (await Product.findOne({ sku })) {
    number++;
    sku = `${prefix}-${String(number).padStart(4, "0")}`;
  }

  return sku;
};

const createProduct = asyncHandler(async (req, res) => {
  const { name, description, price, category, stock } = req.body;

  if (
    !name ||
    !description ||
    price === undefined ||
    !category ||
    stock === undefined
  ) {
    throw new ApiError(400, "All fields required");
  }

  const existingProduct = await Product.findOne({ name: name.trim() });

  if (existingProduct) {
    throw new ApiError(409, "Product with this name  already exists");
  }

  const sku = await generateSKU(category);

  const uploadedImages = [];

  for (const file of req.files) {
    const uploadImage = await uploadOnCloudinary(file.path);

    if (!uploadImage) {
      throw new ApiError(500, `Failed to upload image: ${file.originalname}`);
    }

    uploadedImages.push({
      url: uploadImage.secure_url,
      publicId: uploadImage.public_id,
    });
  }

  // 6. Create product
  const product = await Product.create({
    sku,
    name: name.trim(),
    description: description.trim(),
    price: Number(price),
    category: category.trim(),
    stock: Number(stock),
    images: uploadedImages,
    createdBy: req.user._id,
  });

  // 7. Send response
  return res
    .status(201)
    .json(new ApiResponse(201, product, "Product created successfully"));
});

const updateProduct = asyncHandler(async (req, res) => {
  const { id } = req.params;

  const { name, description, price, category, stock } = req.body;

  // 1. Find product
  const product = await Product.findById(id);

  if (!product) {
    throw new ApiError(404, "Product not found");
  }

  // 2. Check duplicate product name
  if (name && name.trim() !== product.name) {
    const existingProduct = await Product.findOne({
      name: name.trim(),
      _id: { $ne: id },
    });

    if (existingProduct) {
      throw new ApiError(409, "A product with this name already exists");
    }
  }

  // 3. Update normal fields
  if (name !== undefined) {
    product.name = name.trim();
  }

  if (description !== undefined) {
    product.description = description.trim();
  }

  if (price !== undefined) {
    product.price = Number(price);
  }

  if (category !== undefined) {
    product.category = category.trim();
  }

  if (stock !== undefined) {
    product.stock = Number(stock);
  }

  // 4. Handle new images
  if (req.files && req.files.length > 0) {
    const uploadedImages = [];

    try {
      // Upload ALL new images first
      for (const file of req.files) {
        const uploadedImage = await uploadOnCloudinary(file.path);

        if (!uploadedImage) {
          throw new Error(`Failed to upload image: ${file.originalname}`);
        }

        uploadedImages.push({
          url: uploadedImage.secure_url,
          publicId: uploadedImage.public_id,
        });
      }
    } catch (error) {
      // If one upload fails, delete the images
      // that were already uploaded during this request
      for (const image of uploadedImages) {
        await deleteFromCloudinary(image.publicId);
      }

      throw new ApiError(500, "Failed to upload product images");
    }

    // 5. Only after ALL new images uploaded successfully,
    // delete old images
    for (const oldImage of product.images) {
      await deleteFromCloudinary(oldImage.publicId);
    }

    // 6. Replace old images with new images
    product.images = uploadedImages;
  }

  // 7. Save product
  const updatedProduct = await product.save();

  // 8. Response
  return res
    .status(200)
    .json(new ApiResponse(200, updatedProduct, "Product updated successfully"));
});

const deleteProduct = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!id) {
    throw new ApiError(400, "Product id is required");
  }

  const deletedProduct = await Product.findByIdAndDelete(id);

  if (!deletedProduct) {
    throw new ApiResponse(404, "Product not found");
  }

  return res
    .status(200)
    .json(new ApiResponse(200, {}, "Product deleted successfully"));
});

const getAllProducts = asyncHandler(async (req, res) => {
  const { search, category, minPrice, maxPrice, sort } = req.query;

  // Pagination
  const page = Math.max(Number(req.query.page) || 1, 1);

  const limit = Math.min(Math.max(Number(req.query.limit) || 10, 1), 100);

  const skip = (page - 1) * limit;

  // MongoDB filter
  const filter = {};

  // Search
  if (search) {
    filter.$or = [
      {
        name: {
          $regex: search,
          $options: "i",
        },
      },
      {
        description: {
          $regex: search,
          $options: "i",
        },
      },
    ];
  }

  // Category
  if (category) {
    filter.category = category;
  }

  // Price
  if (minPrice || maxPrice) {
    filter.price = {};

    if (minPrice) {
      filter.price.$gte = Number(minPrice);
    }

    if (maxPrice) {
      filter.price.$lte = Number(maxPrice);
    }
  }

  // Sorting
  let sortOption = {
    createdAt: -1,
  };

  switch (sort) {
    case "price_asc":
      sortOption = { price: 1 };
      break;

    case "price_desc":
      sortOption = { price: -1 };
      break;

    case "name_asc":
      sortOption = { name: 1 };
      break;

    case "name_desc":
      sortOption = { name: -1 };
      break;

    case "oldest":
      sortOption = { createdAt: 1 };
      break;

    case "newest":
    default:
      sortOption = { createdAt: -1 };
  }

  // Get products
  const products = await Product.find(filter)
    .sort(sortOption)
    .skip(skip)
    .limit(limit);

  // Count filtered products
  const total = await Product.countDocuments(filter);

  const totalPages = Math.ceil(total / limit);

  return res.status(200).json(
    new ApiResponse(
      200,
      {
        products,
        pagination: {
          page,
          limit,
          total,
          totalPages,
          hasNextPage: page < totalPages,
          hasPreviousPage: page > 1,
        },
      },
      "Products fetched successfully",
    ),
  );
});

const getProductById = asyncHandler(async (req, res) => {
  const { id } = req.params;

  if (!id) {
    throw new ApiError(400, "Product id is required");
  }

  const product = await Product.findById(id);

  if (!product) {
    throw new ApiError(404, "Product not found");
  }

  return res
    .status(200)
    .json(new ApiResponse(200, product, "Product fetched successfully"));
});

export {
  createProduct,
  updateProduct,
  deleteProduct,
  getAllProducts,
  getProductById,
};
