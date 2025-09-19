import productModel from "../models/productModel.js";
import {
  uploadImagesToCloudinary,
  extractImagesFromRequest,
  mergeImageArrays,
} from "../utils/cloudinaryUtils.js";

//Controller function for adding product
const addProduct = async (req, res) => {
  try {
    const {
      name,
      description,
      details,
      price,
      volumePricing,
      category,
      colors,
      popular,
      featured,
      sizes,
      volumes,
      specifications,
    } = req.body;

    // Check if files were uploaded
    if (!req.files) {
      return res.json({
        success: false,
        message: "No images were uploaded",
      });
    }

    // Extract images
    const images = extractImagesFromRequest(req.files);

    //upload images to cloudinary or use a default image
    const imagesUrl = await uploadImagesToCloudinary(images);

    // Parse JSON fields if they are strings
    const parsedColors = colors
      ? typeof colors === "string"
        ? JSON.parse(colors)
        : colors
      : [];
    const parsedSizes = sizes
      ? typeof sizes === "string"
        ? JSON.parse(sizes)
        : sizes
      : [];
    const parsedVolumes = volumes
      ? typeof volumes === "string"
        ? JSON.parse(volumes)
        : volumes
      : [];
    const parsedSpecifications = specifications
      ? typeof specifications === "string"
        ? JSON.parse(specifications)
        : specifications
      : {};

    // Parse volume pricing if provided
    const parsedVolumePricing = volumePricing
      ? typeof volumePricing === "string"
        ? JSON.parse(volumePricing)
        : volumePricing
      : {};

    //Create Product Data
    const productData = {
      name,
      description,
      details,
      price,
      category,
      popular: popular == "true" ? true : false,
      featured: featured == "true" ? true : false,
      colors: parsedColors,
      sizes: parsedSizes,
      volumes: parsedVolumes,
      specifications: parsedSpecifications,
      image: imagesUrl,
      date: Date.now(),
    };

    // Add volume pricing only for specific categories
    const volumeBasedCategories = ["liquids", "Perfumes", "cosmetics"];
    if (
      volumeBasedCategories.includes(category) &&
      Object.keys(parsedVolumePricing).length > 0
    ) {
      productData.volumePricing = parsedVolumePricing;
    }

    const product = new productModel(productData);
    await product.save();

    res.json({ success: true, message: "Product Added Successfully" });
  } catch (error) {
    console.log(error);
    res.json({ success: false, message: error.message });
  }
};

//Controller function for update product
const updateProduct = async (req, res) => {
  try {
    const {
      productId,
      name,
      description,
      details,
      price,
      category,
      colors,
      popular,
      featured,
      sizes,
      volumes,
      specifications,
      volumePricing,
    } = req.body;

    // Parse JSON fields if they are strings
    const parsedColors = colors
      ? typeof colors === "string"
        ? JSON.parse(colors)
        : colors
      : [];
    const parsedSizes = sizes
      ? typeof sizes === "string"
        ? JSON.parse(sizes)
        : sizes
      : [];
    const parsedVolumes = volumes
      ? typeof volumes === "string"
        ? JSON.parse(volumes)
        : volumes
      : [];
    const parsedSpecifications = specifications
      ? typeof specifications === "string"
        ? JSON.parse(specifications)
        : specifications
      : {};

    // Parse volume pricing if provided
    const parsedVolumePricing = volumePricing
      ? typeof volumePricing === "string"
        ? JSON.parse(volumePricing)
        : volumePricing
      : {};

    // Handle image updates if new images are provided
    let updateData = {
      name,
      description,
      details,
      price,
      category,
      popular: popular == "true" ? true : false,
      featured: featured == "true" ? true : false,
      colors: parsedColors,
      sizes: parsedSizes,
      volumes: parsedVolumes,
      specifications: parsedSpecifications,
    };

    // Add volume pricing only for specific categories
    const volumeBasedCategories = ["liquids", "Perfumes", "cosmetics"];
    if (volumeBasedCategories.includes(category)) {
      updateData.volumePricing = parsedVolumePricing;
    } else {
      // Remove volume pricing for non-applicable categories
      updateData.volumePricing = {};
    }

    // Handle image updates if new images are provided
    if (req.files) {
      const newImages = extractImagesFromRequest(req.files);

      if (newImages.length > 0) {
        const uploadedUrls = await uploadImagesToCloudinary(newImages);

        // Get existing product to preserve current images
        const existingProduct = await productModel.findById(productId);
        const existingImages = existingProduct.image || [];

        // Merge existing and new images
        updateData.image = mergeImageArrays(
          existingImages,
          newImages,
          uploadedUrls
        );
      }
    }

    const product = await productModel.findByIdAndUpdate(
      productId,
      updateData,
      { new: true }
    );

    res.json({
      success: true,
      message: "Product Updated Successfully",
      product,
    });
  } catch (error) {
    console.log(error);
    res.json({ success: false, message: error.message });
  }
};

//Controller function for remove product
const removeProduct = async (req, res) => {
  try {
    await productModel.findByIdAndDelete(req.body.id);
    res.json({ success: true, message: "Product removed" });
  } catch (error) {
    console.log(error);
    res.json({ success: false, message: error.message });
  }
};

//Controller function for list product
const listProducts = async (req, res) => {
  try {
    const products = await productModel.find({});
    res.json({ success: true, products });
  } catch (error) {
    console.log(error);
    res.json({ success: false, message: error.message });
  }
};

// Helper function to get product price
const getProductPrice = (product, selectedVolume = null) => {
  const volumeBasedCategories = ["liquids", "Perfumes", "cosmetics"];

  if (
    volumeBasedCategories.includes(product.category) &&
    selectedVolume &&
    product.volumePricing[selectedVolume]
  ) {
    return product.volumePricing[selectedVolume];
  }

  return product.price;
};

//Controller function for single product
const singleProduct = async (req, res) => {
  try {
    const productId = req.body.productId || req.params.id;

    if (!productId) {
      return res.json({ success: false, message: "Product ID is required" });
    }

    const product = await productModel.findById(productId);

    if (!product) {
      return res.json({ success: false, message: "Product not found" });
    }

    // Add calculated price to the response
    const productWithPrice = {
      ...product.toObject(),
      calculatedPrice: getProductPrice(product), // Default price
    };

    res.json({ success: true, product: productWithPrice });
  } catch (error) {
    console.log(error);
    res.json({ success: false, message: error.message });
  }
};

// Controller function for products by category with filtering
const productsByCategory = async (req, res) => {
  try {
    const { category } = req.params;
    const {
      size,
      color,
      volume,
      minPrice,
      maxPrice,
      sort,
      page = 1,
      limit = 10,
    } = req.query;

    let filter = { category };
    const skip = (parseInt(page) - 1) * parseInt(limit);

    // Add filters if provided
    if (size) filter.sizes = size;
    if (color) filter.colors = color;
    if (volume) filter.volumes = volume;
    if (minPrice || maxPrice) {
      filter.price = {};
      if (minPrice) filter.price.$gte = parseFloat(minPrice);
      if (maxPrice) filter.price.$lte = parseFloat(maxPrice);
    }

    // Map frontend sort values to database fields
    let sortOption = {};
    switch (sort) {
      case "newest":
        sortOption = { date: -1 }; // Most recent first
        break;
      case "price_asc":
        sortOption = { price: 1 }; // Price: Low to High
        break;
      case "price_desc":
        sortOption = { price: -1 }; // Price: High to Low
        break;
      case "popular":
        sortOption = { popular: -1, rating: -1 }; // Popular first, then by rating
        break;
      case "name_asc":
        sortOption = { name: 1 }; // Name: A to Z
        break;
      case "name_desc":
        sortOption = { name: -1 }; // Name: Z to A
        break;
      default:
        sortOption = { date: -1 }; // Default: newest first
    }

    const products = await productModel
      .find(filter)
      .skip(skip)
      .limit(parseInt(limit))
      .sort(sortOption);

    const total = await productModel.countDocuments(filter);

    res.json({
      success: true,
      products,
      total,
      pages: Math.ceil(total / parseInt(limit)),
      currentPage: parseInt(page),
    });
  } catch (error) {
    console.log(error);
    res.json({ success: false, message: error.message });
  }
};

export {
  addProduct,
  updateProduct,
  removeProduct,
  listProducts,
  singleProduct,
  productsByCategory,
};
