// import mongoose, { Schema, model } from "mongoose";

// const productSchema = new Schema(
//   {
//     sku: {
//       type: String,
//       required: [true, "Please enter a product SKU"],
//       unique: true,
//       trim: true,
//     },

//     name: {
//       type: String,
//       required: [true, "Please enter a product name"],
//       trim: true,
//     },

//     description: {
//       type: String,
//       required: [true, "Please enter product description"],
//       trim: true,
//     },

//     price: {
//       type: Number,
//       required: [true, "Please enter product price"],
//       min: [0, "Price cannot be negative"],
//     },

//     category: {
//       type: String,
//       required: [true, "Please enter product category"],
//       trim: true,
//     },

//     stock: {
//       type: Number,
//       required: [true, "Please enter product stock"],
//       min: [0, "Stock cannot be negative"],
//       default: 0,
//     },

//     images: {
//       type: [String],
//       required: [true, "Please provide product images"],
//     },

//     createdBy: {
//       type: mongoose.Schema.Types.ObjectId,
//       ref: "User",
//       required: true,
//     },
//   },
//   {
//     timestamps: true,
//   }
// );

// const Product = model("Product", productSchema);

// export { Product };

import mongoose, { Schema, model } from "mongoose";

const productSchema = new Schema(
  {
    sku: {
      type: String,
      required: [true, "Please enter a product SKU"],
      unique: true,
      trim: true,
    },

    name: {
      type: String,
      required: [true, "Please enter a product name"],
      trim: true,
    },

    description: {
      type: String,
      required: [true, "Please enter product description"],
      trim: true,
    },

    price: {
      type: Number,
      required: [true, "Please enter product price"],
      min: [0, "Price cannot be negative"],
    },

    category: {
      type: String,
      required: [true, "Please enter product category"],
      trim: true,
    },

    stock: {
      type: Number,
      required: [true, "Please enter product stock"],
      min: [0, "Stock cannot be negative"],
      default: 0,
    },

    images: [
      {
        url: {
          type: String,
          required: true,
        },

        publicId: {
          type: String,
          required: true,
        },
      },
    ],

    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
  },
  {
    timestamps: true,
  },
);

const Product = model("Product", productSchema);

export { Product };
