const fs = require("fs");
const Product = require("../models/productModel");
const cloudinary = require("../config/cloudinary");
require("dotenv").config();

const cleanupFiles = async (files = []) => {
  await Promise.all(
    files.map((file) =>
      file?.path ? fs.promises.unlink(file.path).catch(() => {}) : Promise.resolve()
    )
  );
};

const uploadFilesToCloudinary = async (files = []) => {
  const imageUrls = [];
  for (const file of files) {
    const result = await cloudinary.uploader.upload(file.path, {
      folder: "aqua_store_products",
    });
    imageUrls.push(result.secure_url);
  }
  return imageUrls;
};

// ----------------------------------------------------
// 🔹 CREATE PRODUCT (Admin)
// ----------------------------------------------------
const createProduct = async (req, res) => {
  console.log("inside Create Product");
  const files = req.files || [];

  try {
    if (files.length === 0) {
      return res.status(400).json({
        success: false,
        message: "At least one product image is required",
      });
    }

    const imageUrls = await uploadFilesToCloudinary(files);

    const productData = {
      ...req.body,
      price: Number(req.body.price),
      stock: Number(req.body.stock),
      isFeatured: req.body.isFeatured === true || req.body.isFeatured === "true",
      images: imageUrls,
    };

    if (productData.category === "Accessories") {
      delete productData.waterType;
    }

    const product = new Product(productData);
    await product.save();

    res.status(201).json(product);
  } catch (error) {
    console.log(error);
    res.status(500).json({
      success: false,
      message: error.message || "Failed to create product",
    });
  } finally {
    await cleanupFiles(files);
  }
};

// ----------------------------------------------------
// 🔹 GET ALL PRODUCTS (With Filters + Pagination)
// ----------------------------------------------------
const getAllProducts = async (req, res) => {
  try {
    const { category, waterType, difficulty, search, page = 1, limit = 10 } = req.query;

    const query = {};

    if (category) query.category = category;
    if (waterType) query.waterType = waterType;
    if (difficulty) query.difficulty = difficulty;

    if (search) {
      query.name = { $regex: search, $options: "i" };
    }

    const skip = (page - 1) * limit;

    const products = await Product.find(query)
      .sort({ createdAt: -1 })
      .skip(skip) 
      .limit(Number(limit));

    const total = await Product.countDocuments(query);

    res.status(200).json({
      success: true,
      total,
      page: Number(page),
      pages: Math.ceil(total / limit),
      data: products,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// ----------------------------------------------------
// 🔹 GET SINGLE PRODUCT
// ----------------------------------------------------
const getProductById = async (req, res) => {
  console.log("get single product");
  
  try {
    const products = await Product.findById(req.params.id);
  console.log(products);
  
    if (!products) {
      return res.status(404).json({
        success: false,
        message: "Product not found",
      });
    }
     let category = products.category
    const  relatedProducts = await Product.find({category:category}).limit(4)
    console.log(category);
    
    res.status(200).json({
      success: true,
      product: products,
      relatedProduct : relatedProducts
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// ----------------------------------------------------
// 🔹 UPDATE PRODUCT (Admin)
// ----------------------------------------------------
const updateProduct = async (req, res) => {
  console.log("inside product update ");
  const { id } = req.params;
  const files = req.files || [];

  try {
    const existingProduct = await Product.findById(id);

    if (!existingProduct) {
      return res.status(404).json({
        success: false,
        message: "Product not found",
      });
    }

    const { existingImages, ...restBody } = req.body;
    const updateData = { ...restBody };

    if (updateData.price !== undefined) updateData.price = Number(updateData.price);
    if (updateData.stock !== undefined) updateData.stock = Number(updateData.stock);
    if (updateData.isFeatured !== undefined) {
      updateData.isFeatured =
        updateData.isFeatured === true || updateData.isFeatured === "true";
    }
    if (updateData.category === "Accessories") {
      delete updateData.waterType;
    }

    const uploadedUrls = files.length > 0 ? await uploadFilesToCloudinary(files) : [];

    if (existingImages !== undefined || uploadedUrls.length > 0) {
      let keptImages = existingProduct.images || [];

      if (existingImages !== undefined) {
        if (Array.isArray(existingImages)) {
          keptImages = existingImages.filter(Boolean);
        } else if (typeof existingImages === "string") {
          try {
            const parsed = JSON.parse(existingImages);
            keptImages = Array.isArray(parsed) ? parsed.filter(Boolean) : [];
          } catch {
            keptImages = existingImages ? [existingImages] : [];
          }
        }
      }

      const finalImages = [...keptImages, ...uploadedUrls];
      if (finalImages.length === 0) {
        return res.status(400).json({
          success: false,
          message: "At least one product image is required",
        });
      }

      updateData.images = finalImages;
    }

    const product = await Product.findByIdAndUpdate(id, updateData, {
      new: true,
      runValidators: true,
    });

    res.status(200).json({
      success: true,
      message: "Product updated successfully",
      data: product,
    });
  } catch (error) {
    console.log(error);

    res.status(500).json({
      success: false,
      message: error.message,
    });
  } finally {
    await cleanupFiles(files);
  }
};

// ----------------------------------------------------
// 🔹 DELETE PRODUCT (Admin)
// ----------------------------------------------------
const deleteProduct = async (req, res) => {
  try {
    const product = await Product.findByIdAndDelete(req.params.id);

    if (!product) {
      return res.status(404).json({
        success: false,
        message: "Product not found",
      });
    }

    res.status(200).json({
      success: true,
      message: "Product deleted successfully",
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// --------------------------------------------
// GET ALL PRODUCTS (ADMIN)
// --------------------------------------------
const getAllProductsAdmin = async (req, res) => {
  try {

    const products = await Product.find().sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      total: products.length,
      data: products
    });

  } catch (error) {

    res.status(500).json({
      success: false,
      message: error.message
    });

  }
};
module.exports = {
  createProduct,
  getAllProducts,
  getProductById,
  updateProduct,
  deleteProduct,
  getAllProductsAdmin
};
