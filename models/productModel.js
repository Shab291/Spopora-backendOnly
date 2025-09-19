import mongoose from "mongoose";

const productSchema = new mongoose.Schema({
  name: { type: String, required: true },
  description: { type: String, required: true },
  price: { type: Number, required: true },
  volumePricing: {
    type: Map,
    of: Number,
    default: {},
  },
  image: { type: Array, required: true },
  details: { type: String, required: true },
  category: { type: String, required: true },
  colors: { type: Array, required: true },
  popular: { type: Boolean },
  featured: { type: Boolean },
  date: { type: Number, required: true },
  rating: {
    type: Number,
    default: 0,
    min: 0,
    max: 5,
  },
  reviewCount: {
    type: Number,
    default: 0,
  },
  // Optional attributes for different product types
  sizes: {
    type: Array,
    required: true,
    default: [],
  },
  volumes: {
    type: Array,
    required: true,
    default: [],
  },
  // For additional specifications
  specifications: {
    type: Map,
    of: String,
    default: {},
  },
});

const productModel =
  mongoose.models.product || mongoose.model("product", productSchema);
export default productModel;
