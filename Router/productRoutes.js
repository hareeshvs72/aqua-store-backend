const express = require("express");
const router = express.Router();

const {
  createProduct,
  getAllProducts,
  getProductById,
  updateProduct,
  deleteProduct,
  getAllProductsAdmin
} = require("../controllers/productController");
const upload = require("../middleware/multer");
const isAdmin = require("../middleware/auth");

// Public
router.get("/", getAllProducts);
router.get("/admin/products", isAdmin, getAllProductsAdmin);
router.get("/:id", getProductById);

// Admin protected
router.post("/", isAdmin, upload.array("images"), createProduct);
router.put("/:id", isAdmin, upload.array("images"), updateProduct);
router.delete("/:id", isAdmin, deleteProduct);

module.exports = router;
