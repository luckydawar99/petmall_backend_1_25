// controllers/categoryController.js
import Admin from "../models/Admin.js";
import Category from "../models/Category.js";
import User from "../models/User.js";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import dotenv from "dotenv";
import fs from "fs";
import path from "path";
import mongoose from "mongoose";
import PrivacyPolicy from "../models/PrivacyPolicy.js";
import AddStore from "../models/AddStore.js";
import Product from "../models/Product.js";
import Faq from "../models/Faq.js";
import Terms from "../models/Terms.js";
import Partner from "../models/Partner.js";
import RejectedPartner from "../models/RejectedPartner.js";
import SubCategories from "../models/SubCategories.js";
import Brand from "../models/Brand.js";
import Unit from "../models/Unit.js";
import Variant from "../models/VariantSchema.js";
import MainCategories from "../models/MainCategories.js";
import Banner from "../models/Banner.js";
import Blog from "../models/Blog.js";
import Reel from "../models/Reel.js";
import{ RedeemCode}  from "../models/RedeemCode.js";
import crypto from "crypto";
import { Coupon } from "../models/Coupon.js";
import GiftCard from "../models/GiftCard.js";
dotenv.config();

const JWT_SECRET = process.env.JWT_SECRET;

export const registerAdmin = async (req, res) => {
  const { name, email, password } = req.body;
  if (!name || !email || !password) {
    return res
      .status(400)
      .json({ message: `name,email,password are requered` });
  }
  try {
    const existingAdmin = await Admin.findOne({ email });
    if (existingAdmin)
      return res.status(400).json({ message: "Admin already exists" });
    const hashedPassword = await bcrypt.hash(password, 10);
    const newAdmin = new Admin({ name, email, password: hashedPassword });
    await newAdmin.save();
    res.status(201).json({ message: "Admin registered successfully" });
  } catch (error) {
    res.status(500).json({ message: "Server Error", error });
  }
  // res.status(201).json({ message: 'Admin registered successfully' });
};

// admin login
export const loginAdmin = async (req, res) => {
  const { email, password } = req.body;
  try {
    const admin = await Admin.findOne({ email });
    if (!admin) return res.status(404).json({ message: "Admin not found" });
    const isMatch = await bcrypt.compare(password, admin.password);
    if (!isMatch)
      return res.status(401).json({ message: "Invalid credentials" });
    const token = jwt.sign({ id: admin._id }, JWT_SECRET, { expiresIn: "1d" });
    res.json({
      message: "Login successful",
      token,
      admin: { id: admin._id, name: admin.name, email: admin.email },
    });
  } catch (error) {
    res.status(500).json({ message: "Server Error", error });
    console.log(error);
  }

  //  res.status(201).json({ message: 'Admin registered successfully' });
};

export const getAllPartners = async (req, res) => {
  try {
    // Extract query parameters
    const { page = 1, limit = 10, search = "" } = req.query;
    // Construct search filter (case-insensitive)
    const searchFilter = {
      $or: [
        { name: { $regex: search, $options: "i" } },
        { email: { $regex: search, $options: "i" } },
        { phone: { $regex: search, $options: "i" } },
      ],
    };
    // Count total matching results
    const total = await Partner.countDocuments(searchFilter);

    // Fetch paginated and filtered results
    const partners = await Partner.find(searchFilter)
      .select("-password -otp") // hide sensitive fields
      .sort({ createdAt: -1 }) // latest first
      .skip((page - 1) * limit)
      .limit(Number(limit));

    res.status(200).json({
      success: true,
      count: partners.length,
      total,
      currentPage: Number(page),
      totalPages: Math.ceil(total / limit),
      data: partners,
    });
  } catch (error) {
    console.error("Error fetching partners with pagination:", error);
    res.status(500).json({ success: false, message: "Server error" });
  }
};

export const approvePartner = async (req, res) => {
  const { partnerId } = req.params;
  const { isApproved, reason = "No reason provided" } = req.body;
  try {
    const partner = await Partner.findById(partnerId);
    if (!partner) {
      return res
        .status(404)
        .json({ success: false, message: "Partner not found" });
    }
    if (isApproved === true) {
      if (partner.isApproved) {
        return res
          .status(400)
          .json({ success: false, message: "Partner is already approved" });
      }

      partner.isApproved = true;
      partner.isRejected = false; // optional: if you're tracking rejected status
      await partner.save();

      return res
        .status(200)
        .json({ success: true, message: "Partner approved successfully" });
    } else {
      // Archive rejected partner
      await RejectedPartner.create({
        partnerData: partner.toObject(),
        reason,
        rejectedAt: new Date(),
      });

      // Optional: if you prefer marking rejected instead of deleting:
      partner.isRejected = true;
      await partner.save();

      // Delete from Partner collection
      await partner.deleteOne();

      return res
        .status(200)
        .json({ success: true, message: "Partner rejected and archived" });
    }
  } catch (error) {
    console.error("Approval/Rejection Error:", error);
    res.status(500).json({ success: false, message: "Server error" });
  }
};

export const rejectPartner = async (req, res) => {
  const { partnerId } = req.params;
  const { reason } = req.body;
  try {
    const partner = await Partner.findById(partnerId);
    if (!partner) {
      return res
        .status(404)
        .json({ success: false, message: "Partner not found" });
    }
    // Save to rejected list
    await RejectedPartner.create({
      partnerData: partner.toObject(),
      reason,
    });

    // Delete from main Partner list
    await partner.deleteOne();

    res
      .status(200)
      .json({
        success: true,
        message: "Partner rejected and moved to rejected list",
      });
  } catch (error) {
    console.error("Rejection Error:", error);
    res.status(500).json({ success: false, message: "Server error" });
  }
};

export const getRejectedPartners = async (req, res) => {
  try {
    const rejected = await RejectedPartner.find().sort({ rejectedAt: -1 });
    res.status(200).json({ success: true, data: rejected });
  } catch (err) {
    res.status(500).json({ success: false, message: "Server error" });
  }
};

export const blockOrUnblockPartner = async (req, res) => {
  const partnerId = req.params.id;
  const { isBlocked } = req.body;

  if (typeof isBlocked !== "boolean") {
    return res.status(400).json({ message: "isBlocked must be true or false" });
  }

  try {
    const partner = await Partner.findById(partnerId);
    if (!partner) {
      return res.status(404).json({ message: "Partner not found" });
    }

    partner.isBlocked = isBlocked;
    await partner.save();

    res.status(200).json({
      message: `Partner has been ${isBlocked ? "blocked" : "unblocked"
        } successfully`,
      partner,
    });
  } catch (error) {
    console.error("Block/Unblock error:", error);
    res.status(500).json({ message: "Server error" });
  }
};

export const getPartnerDetails = async (req, res) => {
  try {
    const partnerId = req.params.partnerId;
    const partner = await Partner.findById(partnerId);

    if (!partner) {
      return res
        .status(404)
        .json({ success: false, message: "Partner not found" });
    }

    res.status(200).json({ success: true, data: partner });
  } catch (error) {
    console.error("Error fetching partner details:", error);
    res.status(500).json({ success: false, message: "Internal Server Error" });
  }
};

// POST: Add a new category

export const createMainCategory = async (req, res) => {
  try {
    const { name, status = true } = req.body;
    const mainCategoryImage = req.files?.mainCategoryImage?.[0]?.path?.replace(
      /\\/g,
      "/"
    ); // ✅ correct access

    const newMainCategory = new MainCategories({
      name,
      mainCategoryImage,
      status,
    });
    await newMainCategory.save();
    res.status(201).json(newMainCategory);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const getAllMainCategories = async (req, res) => {
  try {
    const mainCategories = await MainCategories.find()
      .sort({ orderIndex: 1 })
      .lean();

    const enrichedCategories = await Promise.all(
      mainCategories.map(async (mainCat) => {
        // 🔁 Find categories where any mainCategoryMeta.mainCategory matches current mainCat._id
        const categories = await Category.find({
          "mainCategoryMeta.mainCategory": mainCat._id,
        })
          .sort({ orderIndex: 1 })
          .lean();

        // 🔁 Get subcategories for each category
        const categoriesWithSub = await Promise.all(
          categories.map(async (cat) => {
            const subcategories = await SubCategories.find({
              category: cat._id,
            })
              .sort({ orderIndex: 1 })
              .lean();
            return { ...cat, subcategories };
          })
        );

        return { ...mainCat, categories: categoriesWithSub };
      })
    );

    res.status(200).json(enrichedCategories);
  } catch (error) {
    console.error("Error fetching main categories:", error);
    res.status(500).json({ message: error.message });
  }
};

export const updateMainCategoryOrder = async (req, res) => {
  try {
    const { newOrder } = req.body;

    if (!Array.isArray(newOrder)) {
      return res
        .status(400)
        .json({
          error: "Invalid order format. Must be an array of {_id, orderIndex}.",
        });
    }

    const updatePromises = newOrder.map(async ({ _id, orderIndex }) => {
      if (!_id || typeof orderIndex !== "number") {
        console.warn(`Skipping invalid item:`, { _id, orderIndex });
        return;
      }

      const updated = await MainCategories.findByIdAndUpdate(
        _id,
        { orderIndex },
        { new: true }
      );

      if (!updated) {
        console.warn(`MainCategory not found for ID: ${_id}`);
      }
    });

    await Promise.all(updatePromises);

    // Return updated main categories sorted by orderIndex
    const mainCategories = await MainCategories.find()
      .sort({ orderIndex: 1 })
      .lean();

    res
      .status(200)
      .json({
        message: "Main category order updated successfully",
        mainCategories,
      });
  } catch (err) {
    console.error("Main category order update error:", err);
    res.status(500).json({ error: "Server error" });
  }
};

export const updateMainCategory = async (req, res) => {
  try {
    const { id } = req.params;
    const { name, status } = req.body;

    let mainCategoryImage;
    if (req.files?.mainCategoryImage?.[0]) {
      mainCategoryImage = req.files.mainCategoryImage[0].path.replace(
        /\\/g,
        "/"
      );
    }

    const updateData = { name, status };
    if (mainCategoryImage) updateData.mainCategoryImage = mainCategoryImage;

    const updated = await MainCategories.findByIdAndUpdate(id, updateData, {
      new: true,
    });

    if (!updated)
      return res.status(404).json({ message: "Main category not found" });

    res.json(updated);
  } catch (err) {
    console.error("Error updating main category:", err);
    res.status(500).json({ message: "Server error" });
  }
};

export const deleteMainCategory = async (req, res) => {
  try {
    const { id } = req.params;
    const deleted = await MainCategories.findByIdAndDelete(id);
    if (!deleted)
      return res.status(404).json({ message: "Main category not found" });

    res.json({ message: "Main category deleted successfully" });
  } catch (err) {
    console.error("Error deleting main category:", err);
    res.status(500).json({ message: "Server error" });
  }
};

// category
export const addCategory = async (req, res) => {
  try {
    const { name, status = true } = req.body;
    let { mainCategoryMeta } = req.body;

    if (!name) {
      return res.status(400).json({ error: "Category name is required" });
    }

    // Convert incoming array structure from FormData
    // 👉 Parse mainCategoryMeta stringified object
    if (typeof mainCategoryMeta === "string") {
      mainCategoryMeta = JSON.parse(mainCategoryMeta);
    }

    if (!Array.isArray(mainCategoryMeta)) {
      return res
        .status(400)
        .json({ error: "mainCategoryMeta must be an array" });
    }

    const parsedMeta = mainCategoryMeta.map((item, index) => {
      const file = req.files?.categoryImageVariant?.[index]; // ✅ index-based matching
      return {
        mainCategory: item.mainCategory,
        categoryImageVariant: file ? file.path.replace(/\\/g, "/") : null,
      };
    });

    // 🚫 Check if any image is missing
    if (parsedMeta.some((meta) => !meta.categoryImageVariant)) {
      return res
        .status(400)
        .json({ error: "Each main category must have an image." });
    }

    // 🧠 Check if category with same name & mainCategory already exists
    for (const meta of parsedMeta) {
      const exists = await Category.findOne({
        name,
        "mainCategoryMeta.mainCategory": meta.mainCategory,
      });

      if (exists) {
        return res.status(409).json({
          error: `Category "${name}" already exists for selected main category.`,
        });
      }
    }

    // 🧾 Save one category for each mainCategoryMeta
    const createdCategories = [];

    for (const meta of parsedMeta) {
      const category = new Category({
        name,
        mainCategoryMeta: [meta],
        status,
      });

      await category.save();
      createdCategories.push(category);
    }

    res.status(201).json({
      message: "Category added successfully for each selected main category.",
      categories: createdCategories,
    });
  } catch (err) {
    console.error("Error adding category:", err);
    res.status(500).json({ error: "Server error", details: err.message });
  }
};

export const editCategory = async (req, res) => {
  try {
    const { id } = req.params;
    let { name, status, mainCategoryMeta } = req.body;

    if (!id) return res.status(400).json({ error: "Category ID is required" });

    const category = await Category.findById(id);
    if (!category) return res.status(404).json({ error: "Category not found" });

    // Parse mainCategoryMeta (received as JSON string)
    if (typeof mainCategoryMeta === "string") {
      mainCategoryMeta = JSON.parse(mainCategoryMeta);
    }

    if (!Array.isArray(mainCategoryMeta)) {
      return res
        .status(400)
        .json({ error: "mainCategoryMeta must be an array" });
    }

    // Replace old images if new ones are uploaded
    const parsedMeta = mainCategoryMeta.map((item, index) => {
      const file = req.files?.categoryImageVariant?.[index];
      const oldMeta = category.mainCategoryMeta.find(
        (meta) => meta.mainCategory.toString() === item.mainCategory
      );

      // Delete old image if a new one is uploaded
      if (file && oldMeta?.categoryImageVariant) {
        const oldPath = path.resolve(oldMeta.categoryImageVariant);
        fs.unlink(oldPath, (err) => {
          if (err) console.warn("Failed to delete old image:", err.message);
        });
      }

      return {
        mainCategory: item.mainCategory,
        categoryImageVariant: file
          ? file.path.replace(/\\/g, "/")
          : oldMeta?.categoryImageVariant || null,
      };
    });

    // Validate that no meta is missing image
    if (parsedMeta.some((meta) => !meta.categoryImageVariant)) {
      return res
        .status(400)
        .json({ error: "Each main category must have an image." });
    }

    // ✅ Update fields
    category.name = name || category.name;
    category.status = status !== undefined ? status : category.status;
    category.mainCategoryMeta = parsedMeta;

    await category.save();

    res.status(200).json({
      message: "Category updated successfully",
      category,
    });
  } catch (err) {
    console.error("Error editing category:", err);
    res.status(500).json({ error: "Server error", details: err.message });
  }
};

export const updateCategoryOrder = async (req, res) => {
  try {
    const { newOrder } = req.body;

    if (!Array.isArray(newOrder)) {
      return res
        .status(400)
        .json({
          error: "Invalid order format. Must be an array of {_id, orderIndex}.",
        });
    }

    const updatePromises = newOrder.map(async ({ _id, orderIndex }) => {
      if (!_id || typeof orderIndex !== "number") {
        console.warn(`Skipping invalid item:`, { _id, orderIndex });
        return;
      }

      const updated = await Category.findByIdAndUpdate(
        _id,
        { orderIndex },
        { new: true }
      );

      if (!updated) {
        console.warn(`Category not found for ID: ${_id}`);
      }
    });

    await Promise.all(updatePromises);

    // Return updated categories sorted by orderIndex
    const categories = await Category.find().sort({ orderIndex: 1 }).lean();

    res
      .status(200)
      .json({ message: "Category order updated successfully", categories });
  } catch (err) {
    console.error("Order update error:", err);
    res.status(500).json({ error: "Server error" });
  }
};

export const getCategories = async (req, res) => {
  try {
    const rawCategories = await Category.find()
      .populate("mainCategoryMeta.mainCategory", "name")
      .sort({ orderIndex: 1 })
      .lean();

    const groupedMap = new Map();

    for (const cat of rawCategories) {
      const existing = groupedMap.get(cat.name);

      if (existing) {
        existing.mainCategoryMeta.push(...cat.mainCategoryMeta);
      } else {
        groupedMap.set(cat.name, {
          _id: cat._id,
          name: cat.name,
          status: cat.status,
          createdAt: cat.createdAt,
          orderIndex: cat.orderIndex,
          mainCategoryMeta: [...cat.mainCategoryMeta],
        });
      }
    }

    const groupedCategories = Array.from(groupedMap.values());

    res.status(200).json({ categories: groupedCategories });
  } catch (err) {
    console.error("Error fetching grouped categories:", err);
    res.status(500).json({ error: "Server error", details: err.message });
  }
};

export const deleteCategory = async (req, res) => {
  try {
    // Prefer req.params for RESTful DELETE /category/:id
    const id = req.params.id || req.query.id;

    if (!id) {
      return res.status(400).json({ error: "Category ID is required" });
    }

    const category = await Category.findById(id);

    if (!category) {
      return res.status(404).json({ error: "Category not found" });
    }

    // Delete image from filesystem if exists
    if (category.CategoryImage) {
      const imagePath = path.resolve(category.CategoryImage);
      fs.unlink(imagePath, (err) => {
        if (err) {
          console.warn("Image deletion failed:", err.message);
        }
      });
    }

    await Category.findByIdAndDelete(id);

    res.status(200).json({ message: "Category deleted successfully" });
  } catch (err) {
    console.error("Error deleting category:", err);
    res.status(500).json({ error: "Server error" });
  }
};

export const addSubCategory = async (req, res) => {
  try {
    let { name, category, description, status, mainCategory } = req.body;

    // Parse category if needed
    if (typeof category === "string") {
      try {
        category = JSON.parse(category);
      } catch {
        return res.status(400).json({ error: "Invalid category format" });
      }
    }

    // Parse mainCategory if needed
    if (typeof mainCategory === "string") {
      try {
        mainCategory = JSON.parse(mainCategory);
      } catch {
        return res.status(400).json({ error: "Invalid mainCategory format" });
      }
    }

    if (
      !name ||
      !category ||
      !Array.isArray(mainCategory) ||
      !mainCategory.length
    ) {
      return res
        .status(400)
        .json({ error: "Missing required fields or invalid data" });
    }

    const parsedStatus = status === "true" || status === true;

    const newSubCategory = new SubCategories({
      name,
      mainCategory,
      category,
      description: description || "",
      status: parsedStatus,
    });

    await newSubCategory.save();

    res.status(200).json({
      message: "SubCategory added successfully",
      subCategory: newSubCategory,
    });
  } catch (err) {
    console.error("Error adding subcategory:", err);
    res.status(500).json({ error: "Server error" });
  }
};

// Edit SubCategory
export const editSubCategory = async (req, res) => {
  try {
    const { id } = req.params;
    const { name, category, status } = req.body; // category will now be an array (as stringified JSON or multiple values)

    const image = req.files?.SubCategoryImage?.[0]?.path?.replace(/\\/g, "/");

    const subCategory = await SubCategories.findById(id);
    if (!subCategory) {
      return res.status(404).json({ error: "SubCategory not found" });
    }

    // Remove old image if new one is uploaded
    if (image && subCategory.SubCategoryImage) {
      const oldPath = path.resolve(subCategory.SubCategoryImage);
      fs.unlink(oldPath, (err) => {
        if (err) console.warn("Failed to delete old image:", err.message);
      });
    }

    // Parse categories if sent as JSON string
    let parsedCategory = category;
    if (typeof category === "string") {
      try {
        parsedCategory = JSON.parse(category);
      } catch {
        parsedCategory = category.split(","); // fallback for comma-separated values
      }
    }

    subCategory.name = name || subCategory.name;
    subCategory.category = parsedCategory || subCategory.category;
    subCategory.status =
      status !== undefined
        ? status === "true" || status === true
        : subCategory.status;
    if (image) subCategory.SubCategoryImage = image;

    await subCategory.save();
    res
      .status(200)
      .json({ message: "SubCategory updated successfully", subCategory });
  } catch (err) {
    console.error("Error editing subcategory:", err);
    res.status(500).json({ error: "Server error" });
  }
};
// Delete SubCategory
export const deleteSubCategory = async (req, res) => {
  try {
    const { id } = req.params;
    const subCategory = await SubCategories.findByIdAndDelete(id);
    if (!subCategory) {
      return res.status(404).json({ error: "SubCategory not found" });
    }

    if (subCategory.image) {
      const filePath = path.resolve(subCategory.image);
      fs.unlink(filePath, (err) => {
        if (err) console.warn("Failed to delete image:", err.message);
      });
    }

    res.status(200).json({ message: "SubCategory deleted successfully" });
  } catch (err) {
    console.error("Error deleting subcategory:", err);
    res.status(500).json({ error: "Server error" });
  }
};
// Get All SubCategories
export const getAllSubCategories = async (req, res) => {
  try {
    const subcategories = await SubCategories.find()
      .populate("category")
      .lean();

    const allMainCategories = await MainCategories.find().lean();
    const mainCategoryMap = new Map(
      allMainCategories.map((mc) => [mc._id.toString(), mc])
    );

    const mergedMap = new Map();

    for (let sub of subcategories) {
      const key = `${sub.name}_${sub.category?.name}`; // ✅ Group by name + category name

      const mainCats = (sub.mainCategory || [])
        .map((id) => mainCategoryMap.get(id.toString()))
        .filter(Boolean);

      if (!mergedMap.has(key)) {
        mergedMap.set(key, {
          name: sub.name,
          category: sub.category,
          mainCategory: [...mainCats],
          status: sub.status,
          orderIndex: sub.orderIndex,
          createdAt: sub.createdAt,
          updatedAt: sub.updatedAt,
        });
      } else {
        const existing = mergedMap.get(key);
        const existingIds = new Set(
          existing.mainCategory.map((mc) => mc._id.toString())
        );

        for (let mc of mainCats) {
          if (!existingIds.has(mc._id.toString())) {
            existing.mainCategory.push(mc);
          }
        }
      }
    }

    const result = Array.from(mergedMap.values());

    res.status(200).json({ subcategories: result });
  } catch (err) {
    console.error("Failed to fetch subcategories:", err);
    res.status(500).json({ error: "Server error", details: err.message });
  }
};

export const updateSubCategoryOrder = async (req, res) => {
  try {
    const { newOrder } = req.body;

    if (!Array.isArray(newOrder)) {
      return res.status(400).json({ error: "Invalid data format" });
    }

    const updatePromises = newOrder.map(({ _id, orderIndex }) =>
      SubCategories.findByIdAndUpdate(_id, { orderIndex })
    );

    await Promise.all(updatePromises);

    res.status(200).json({ message: "Subcategory order updated successfully" });
  } catch (err) {
    console.error("Error updating order:", err);
    res.status(500).json({ error: "Server error" });
  }
};

//brand
export const addBrand = async (req, res) => {
  try {
    const { name, status } = req.body;

    // Fix: access uploaded image from req.files
    const brandImage = req.files?.brandImage?.[0]?.path.replace(/\\/g, "/");

    const brand = new Brand({
      name,
      status: status === "true" || status === true,
      brandImage,
    });

    await brand.save();
    res.status(200).json({ message: "Brand added", brand });
  } catch (err) {
    console.error("Error adding brand:", err);
    res.status(500).json({ error: "Server error" });
  }
};

export const updateBrand = async (req, res) => {
  try {
    const { id } = req.params;
    const { name, status } = req.body;
    const brandImage = req.files?.brandImage?.[0]?.path?.replace(/\\/g, "/");

    // ✅ Safely parse status to boolean
    let parsedStatus;
    if (typeof status === "string") {
      parsedStatus =
        status.toLowerCase() === "true" || status.toLowerCase() === "active";
    } else {
      parsedStatus = !!status;
    }

    const updated = await Brand.findByIdAndUpdate(
      id,
      {
        name,
        status: parsedStatus,
        ...(brandImage && { brandImage }),
      },
      { new: true }
    );

    if (!updated) {
      return res.status(404).json({ error: "Brand not found" });
    }

    res.status(200).json({ message: "Brand updated", brand: updated });
  } catch (err) {
    console.error("Update error:", err);
    res.status(500).json({ error: "Update failed", details: err.message });
  }
};

export const updateBrandOrder = async (req, res) => {
  try {
    const { newOrder } = req.body;

    if (!Array.isArray(newOrder)) {
      return res.status(400).json({ error: "Invalid order data" });
    }

    const updates = newOrder.map(({ _id, orderIndex }) =>
      Brand.findByIdAndUpdate(_id, { orderIndex })
    );

    await Promise.all(updates);

    res.status(200).json({ message: "Brand order updated successfully" });
  } catch (error) {
    console.error("Failed to update brand order:", error);
    res.status(500).json({ error: "Server error" });
  }
};

export const deleteBrand = async (req, res) => {
  try {
    // Validate ID format first
    if (!req.params.id || !mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid brand ID format",
      });
    }

    const brand = await Brand.findByIdAndDelete(req.params.id);

    if (!brand) {
      return res.status(404).json({
        success: false,
        message: "Brand not found",
      });
    }

    // Delete associated image file if it exists
    if (brand.image) {
      const filePath = path.join(__dirname, "..", "public", brand.image);
      if (fs.existsSync(filePath)) {
        fs.unlinkSync(filePath);
      }
    }

    res.status(200).json({
      success: true,
      message: "Brand deleted successfully",
      deletedBrand: {
        _id: brand._id,
        name: brand.name,
        status: brand.status,
        image: brand.image,
        // Include any other necessary fields
      },
    });
  } catch (err) {
    console.error("Delete error:", err);
    res.status(500).json({
      success: false,
      message: "Failed to delete brand",
      error: err.message,
    });
  }
};

export const getAllBrands = async (req, res) => {
  try {
    const brands = await Brand.find()
      .sort({ orderIndex: 1, createdAt: -1 }) // Prefer `orderIndex` if available
      .lean();

    res.status(200).json({
      success: true,
      count: brands.length,
      brands,
    });
  } catch (err) {
    console.error("Error fetching brands:", err);
    res.status(500).json({ success: false, error: "Failed to fetch brands" });
  }
};

//unit
export const addUnit = async (req, res) => {
  try {
    const { name, shortName, status } = req.body;

    const unit = new Unit({
      name,
      shortName,
      status: status === "true" || status === "active",
    });

    const saved = await unit.save();
    res.status(201).json({ success: true, unit: saved });
  } catch (err) {
    res
      .status(500)
      .json({
        success: false,
        message: "Failed to add unit",
        error: err.message,
      });
  }
};
// Get All Units
export const getUnits = async (req, res) => {
  try {
    const units = await Unit.find()
      .sort({ orderIndex: 1, createdAt: -1 }) // Prioritize orderIndex if used
      .lean();

    res.status(200).json({
      success: true,
      count: units.length,
      units,
    });
  } catch (err) {
    console.error("Error fetching units:", err);
    res.status(500).json({
      success: false,
      message: "Failed to fetch units",
      error: err.message,
    });
  }
};
// Update Unit
export const updateUnit = async (req, res) => {
  try {
    const { id } = req.params;
    const { name, shortName, status } = req.body;

    const updated = await Unit.findByIdAndUpdate(
      id,
      {
        name,
        shortName,
        status: status === "true" || status === "active",
      },
      { new: true }
    );

    if (!updated) return res.status(404).json({ message: "Unit not found" });

    res.status(200).json({ success: true, unit: updated });
  } catch (err) {
    res
      .status(500)
      .json({
        success: false,
        message: "Failed to update unit",
        error: err.message,
      });
  }
};
// Delete Unit
export const deleteUnit = async (req, res) => {
  try {
    const { id } = req.params;

    const deleted = await Unit.findByIdAndDelete(id);

    if (!deleted) return res.status(404).json({ message: "Unit not found" });

    res
      .status(200)
      .json({ success: true, message: "Unit deleted successfully" });
  } catch (err) {
    res
      .status(500)
      .json({
        success: false,
        message: "Failed to delete unit",
        error: err.message,
      });
  }
};

export const updateUnitOrder = async (req, res) => {
  try {
    const { newOrder } = req.body;

    if (!Array.isArray(newOrder)) {
      return res
        .status(400)
        .json({ success: false, message: "Invalid input format" });
    }

    const bulkOps = newOrder.map((item) => ({
      updateOne: {
        filter: { _id: item._id },
        update: { orderIndex: item.orderIndex },
      },
    }));

    await Unit.bulkWrite(bulkOps);

    res
      .status(200)
      .json({ success: true, message: "Unit order updated successfully" });
  } catch (err) {
    console.error("Error updating unit order:", err);
    res.status(500).json({ success: false, message: "Server error" });
  }
};

//varient
export const getVariant = async (req, res) => {
  try {
    const { search, status } = req.query;
    const query = {};

    if (search) {
      query.$or = [
        { name: { $regex: search, $options: "i" } },
        { values: { $regex: search, $options: "i" } },
      ];
    }

    if (status && status !== "all") {
      query.status = status;
    }

    const variants = await Variant.find(query).sort({ createdAt: -1 });
    res.json(variants);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

export const addVariant = async (req, res) => {
  try {
    const { name, values, status } = req.body;

    const variant = new Variant({
      name,
      values: values.split(",").map((v) => v.trim()),
      status: status ? "active" : "inactive",
    });

    const newVariant = await variant.save();
    res.status(201).json(newVariant);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
};

export const editVariant = async (req, res) => {
  try {
    const { name, values, status } = req.body;

    const variant = await Variant.findById(req.params.id);
    if (!variant) return res.status(404).json({ message: "Variant not found" });

    variant.name = name;
    variant.values = values.split(",").map((v) => v.trim());
    variant.status = status ? "active" : "inactive";

    const updatedVariant = await variant.save();
    res.json(updatedVariant);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
};

export const deleteVariant = async (req, res) => {
  try {
    const { id } = req.params;

    // Validate MongoDB ObjectId
    if (!id || id.length !== 24) {
      return res.status(400).json({ message: "Invalid variant ID format" });
    }

    const variant = await Variant.findById(id);
    if (!variant) {
      return res.status(404).json({ message: "Variant not found" });
    }

    await Variant.deleteOne({ _id: id }); // or variant.remove()

    res.json({
      success: true,
      message: "Variant deleted successfully",
      deletedVariant: variant,
    });
  } catch (err) {
    console.error("Delete Variant Error:", err);
    res.status(500).json({ message: "Internal server error" });
  }
};

export const getAllProductsForAdmin = async (req, res) => {
  try {
    const { page = 1, limit = 10, search = "" } = req.query;

    const query = {
      productName: { $regex: search, $options: "i" },
    };

    const totalProducts = await Product.countDocuments(query);
    const totalPages = Math.ceil(totalProducts / limit);

    const products = await Product.find(query)
      .populate("mainCategory", "name mainCategoryImage status")
      .populate("category", "name")
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(Number(limit));

    res.status(200).json({
      product: products,
      totalPages,
      currentPage: Number(page),
      totalProducts,
    });
  } catch (error) {
    res
      .status(500)
      .json({ message: "Failed to fetch products", error: error.message });
  }
};

export const handleFeatureToggle = async (req, res) => {
  try {
    const { isFeatured } = req.body;
    const updated = await Product.findByIdAndUpdate(
      req.params.id,
      { isFeatured },
      { new: true }
    );
    res.json(updated);
  } catch (error) {
    res.status(500).json({ error: "Server Error" });
  }
};

// banner
export const createBanner = async (req, res) => {
  try {
    const { title, page, position, orderIndex } = req.body;

    // Ensure file exists
    const bannerImage = req?.files?.bannerImage?.[0]?.path;

    // Validate required fields
    if (!title || !page || !position || !orderIndex || !bannerImage) {
      return res.status(400).json({
        message: "All fields (title,page, position, orderIndex, bannerImage) are required",
      });
    }

    // Create new banner
    const newBanner = new Banner({
      title,
      page,
      position,
      bannerImage,
      orderIndex,
    });

    // Save to DB
    await newBanner.save();

    // Success response
    res.status(201).json({ message: "Banner created successfully", banner: newBanner });

  } catch (err) {
    console.error("Error creating banner:", err);
    res.status(500).json({ message: "Server error", error: err.message });
  }
};

export const updateBannerOrder = async (req, res) => {
  try {
    const { newOrder } = req.body;

    if (!Array.isArray(newOrder) || newOrder.length === 0) {
      return res.status(400).json({ message: "Invalid order data" });
    }

    const bulkOps = newOrder.map(({ _id, orderIndex }) => ({
      updateOne: {
        filter: { _id },
        update: { orderIndex },
      },
    }));

    await Banner.bulkWrite(bulkOps);

    res.status(200).json({ message: "Banner order updated successfully" });
  } catch (error) {
    console.error("Error updating banner order:", error);
    res
      .status(500)
      .json({ message: "Server error while updating banner order" });
  }
};

export const getAllBanners = async (req, res) => {
  try {
    const banners = await Banner.find().sort({ orderIndex: 1 });
    res.json(banners);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

export const updateBanner = async (req, res) => {
  try {
    const { title, link, page, position, orderIndex, isActive } = req.body;

    const updateData = {
      title,
      link,
      page,
      position,
      orderIndex,
      isActive,
    };

    // ✅ सही जगह से file लो (क्योंकि .fields use कर रहे हो)
    const bannerImage = req.files?.bannerImage?.[0]?.path;
    if (bannerImage) {
      updateData.bannerImage = bannerImage;
    }

    const banner = await Banner.findByIdAndUpdate(req.params.id, updateData, {
      new: true,
    });

    if (!banner) return res.status(404).json({ message: "Banner not found" });

    res.json(banner);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};


export const deleteBanner = async (req, res) => {
  try {
    const banner = await Banner.findByIdAndDelete(req.params.id);
    if (!banner) return res.status(404).json({ message: "Banner not found" });
    res.json({ message: "Banner deleted successfully" });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// featuredProducts
export const featuredProducts = async (req, res) => {
  try {
    // Step 1: Fetch featured products WITH population (no .lean())
    const featured = await Product.find({ isFeatured: true })
      .populate("mainCategory", "name mainCategoryImage status")
      .populate("category", "name")
      .sort({ createdAt: -1 });

    // Step 2: Initialize mainCategory grouping
    const mainCategoryMap = new Map();

    for (const product of featured) {
      const mainCategory = product.mainCategory;
      const category = product.category;

      if (!mainCategory || !mainCategory._id || !category || !category._id)
        continue;

      const mainCatId = mainCategory._id.toString();
      const catId = category._id.toString();

      // ✅ Setup mainCategory group
      if (!mainCategoryMap.has(mainCatId)) {
        mainCategoryMap.set(mainCatId, {
          _id: mainCategory._id,
          name: mainCategory.name,
          mainCategoryImage: mainCategory.mainCategoryImage,
          status: mainCategory.status,
          categories: new Map(),
        });
      }

      const mainCatGroup = mainCategoryMap.get(mainCatId);

      // ✅ Setup category group under mainCategory
      if (!mainCatGroup.categories.has(catId)) {
        mainCatGroup.categories.set(catId, {
          _id: category._id,
          name: category.name,
          products: [],
        });
      }

      // ✅ Convert Mongoose doc to plain object for safe mutation
      const clonedProduct = product.toObject();
      clonedProduct.mainCategory = mainCategory;
      clonedProduct.category = category;

      // ✅ Push into category's product list
      mainCatGroup.categories.get(catId).products.push(clonedProduct);
    }

    // Step 3: Convert maps to arrays for JSON response
    const grouped = Array.from(mainCategoryMap.values()).map((main) => ({
      ...main,
      categories: Array.from(main.categories.values()),
    }));

    // Step 4: Respond
    res.status(200).json({ groupedFeaturedProducts: grouped });
  } catch (error) {
    console.error("❌ Error grouping featured products:", error.message);
    res.status(500).json({ message: "Server error" });
  }
};

export const getBestSellingProducts = async (req, res) => {
  try {
    const limit = parseInt(req.query.limit) || 10;

    const products = await Product.find({ status: "active" })
      .sort({ totalSold: -1 })
      .limit(limit)
      .select(
        "productName mainCategory isHotSelling totalSold productImages pricing.sellingPrice brand category subCategory"
      )
      .lean();

    res.status(200).json({
      success: true,
      message: "Top selling products fetched successfully",
      products,
    });
  } catch (err) {
    console.error("Error fetching best-selling products:", err);
    res.status(500).json({
      success: false,
      message: "Failed to fetch best-selling products",
      error: err.message,
    });
  }
};

export const markHotSellingProduct = async (req, res) => {
  try {
    const { productId } = req.params;
    const { isHotSelling } = req.body;

    if (typeof isHotSelling !== "boolean") {
      return res
        .status(400)
        .json({ success: false, message: "isHotSelling must be a boolean" });
    }

    const result = await Product.updateOne(
      { _id: productId },
      { $set: { isHotSelling } }
    );

    if (result.modifiedCount === 0) {
      return res
        .status(404)
        .json({
          success: false,
          message: "Product not found or already updated",
        });
    }

    res.status(200).json({
      success: true,
      message: `Product marked as ${isHotSelling ? "Hot Selling" : "Not Hot Selling"
        }`,
    });
  } catch (error) {
    console.error("Error updating hot selling flag:", error);
    res
      .status(500)
      .json({ success: false, message: "Server Error", error: error.message });
  }
};

// Blogs

export const createBlog = async (req, res) => {
  try {
    const { title, category, tags, description, status } = req.body;

    let missingFields = [];

    if (!title) missingFields.push("title");
    if (!category) missingFields.push("category");
    if (!description) missingFields.push("description");
    if (status === undefined || status === null || status === "")
      missingFields.push("status");
    if (!req.files?.blogImage?.[0]) missingFields.push("blogImage");

    if (missingFields.length > 0) {
      return res.status(404).json({
        success: false,
        message: "Required fields are missing",
        missingFields, // 👈 list of missing fields
      });
    }

    const tagArray =
      typeof tags === "string" ? tags.split(",").map((t) => t.trim()) : [];

    const blogImage = req.files.blogImage[0].path.replace(/\\/g, "/");

    const newBlog = new Blog({
      title,
      category,
      tags: tagArray,
      description,
      status: status === "true" || status === true,
      blogImage,
      likes: [],
      comments: [],
      shares: 0,
      postTime: new Date(),
    });

    await newBlog.save();

    res.status(201).json({
      success: true,
      message: "Blog created successfully",
      blog: newBlog,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

export const updateBlog = async (req, res) => {
  try {
    const { title, category, tags, description, status } = req.body;
    let missingFields = [];
    if (!title) missingFields.push("title");
    if (!category) missingFields.push("category");
    if (!description) missingFields.push("description");
    if (status === undefined || status === null || status === "")
      missingFields.push("status");
    if (missingFields.length > 0) {
      return res.status(400).json({
        success: false,
        message: "Required fields are missing",
        missingFields,
      });
    }
    const tagArray =
      typeof tags === "string" ? tags.split(",").map((t) => t.trim()) : [];
    const updateData = {
      title,
      category,
      tags: tagArray,
      description,
      status: status === "true" || status === true,
    };

    if (req.file || req.files?.blogImage?.[0]) {
      const filePath = req.file?.path || req.files.blogImage[0].path;
      updateData.blogImage = filePath.replace(/\\/g, "/");
    }

    const updatedBlog = await Blog.findByIdAndUpdate(req.params.id, updateData, {
      new: true,
    });

    if (!updatedBlog) {
      return res
        .status(404)
        .json({ success: false, message: "Blog not found" });
    }

    res.status(200).json({
      success: true,
      message: "Blog updated successfully",
      blog: updatedBlog,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// export const updateBlog = async (req, res) => {
//   try {
//     const { title, category, tags, description, status } = req.body;

//     const tagArray =
//       typeof tags === "string" ? tags.split(",").map((t) => t.trim()) : [];

//     const updateData = {
//       title,
//       category,
//       tags: tagArray,
//       description,
//       status: status === "true" || status === true,
//     };

//     if (req.file || req.files?.blogImage?.[0]) {
//       const filePath = req.file?.path || req.files.blogImage[0].path;
//       updateData.blogImage = filePath.replace(/\\/g, "/");
//     }

//     const updatedBlog = await Blog.findByIdAndUpdate(
//       req.params.id,
//       updateData,
//       { new: true }
//     );

//     if (!updatedBlog) {
//       return res
//         .status(404)
//         .json({ success: false, message: "Blog not found" });
//     }

//     res.status(200).json({
//       success: true,
//       message: "Blog updated successfully",
//       blog: updatedBlog,
//     });
//   } catch (error) {
//     res.status(500).json({ success: false, message: error.message });
//   }
// };

export const getAllBlogs = async (req, res) => {
  try {
    const blogs = await Blog.find().sort({ createdAt: -1 });
    res.status(200).json({ success: true, blogs });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const getSingleBlog = async (req, res) => {
  try {
    const blog = await Blog.findById(req.params.id)
      .populate("likes", "name profilePicture")
      .populate("comments.user", "name profilePicture"); // ✅ ab image bhi aayegi

    if (!blog) return res.status(404).json({ success: false, message: "Blog not found" });

    const relatedBlogs = await Blog.find({
      _id: { $ne: blog._id },
      $or: [{ category: blog.category }, { tags: { $in: blog.tags } }],
    })
      .limit(4)
      .sort({ createdAt: -1 })
      .select("title blogImage createdAt");

    res.status(200).json({ success: true, blog, relatedBlogs });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};


export const deleteBlog = async (req, res) => {
  try {
    const deletedBlog = await Blog.findByIdAndDelete(req.params.id);
    if (!deletedBlog) {
      return res
        .status(404)
        .json({ success: false, message: "Blog not found" });
    }

    res
      .status(200)
      .json({ success: true, message: "Blog deleted successfully" });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// Reel
export const createReel = async (req, res) => {
  try {
    const { title, description, video } = req.body;

    // Get uploaded file paths if available
    const thumbnail = req.files?.thumbnail?.[0]?.path;
    const videoFile = req.files?.video?.[0]?.path;

    // Use uploaded video file OR fallback to provided video URL
    const videoUrl = videoFile || video;

    // Validate required fields
    if (!title || !description || !thumbnail || !videoUrl) {
      return res.status(400).json({
        message: "Title, description, thumbnail, and video are required."
      });
    }

    const newReel = new Reel({
      title,
      description,
      thumbnail,
      video: videoUrl,
      uploadedBy: req.adminId || req.user?.id || null
    });

    await newReel.save();

    return res.status(201).json({
      message: "Reel created successfully.",
      reel: newReel
    });

  } catch (error) {
    console.error("Error creating reel:", error);
    return res.status(500).json({
      message: "Internal server error while creating reel."
    });
  }
};

export const updateReel = async (req, res) => {
  try {
    const { id } = req.params;
    const { title, description, video } = req.body; // video can be URL

    // Validate ID
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ message: "Invalid reel ID." });
    }

    // Get uploaded files
    const thumbnail = req.files?.thumbnail?.[0]?.path || null;
    const videoFile = req.files?.video?.[0]?.path || null;

    // Support both uploaded video or external video URL
    const videoUrl = videoFile || video;

    // Ensure at least one field is being updated
    if (!title && !description && !thumbnail && !videoUrl) {
      return res.status(400).json({
        message: "At least one field (title, description, thumbnail, or video) is required to update."
      });
    }

    // Find the reel
    const reel = await Reel.findById(id);
    if (!reel) {
      return res.status(404).json({ message: "Reel not found." });
    }

    // Optional: Trim empty strings
    if (title !== undefined && title.trim() === "") {
      return res.status(400).json({ message: "Title cannot be empty." });
    }

    if (description !== undefined && description.trim() === "") {
      return res.status(400).json({ message: "Description cannot be empty." });
    }

    // Apply updates
    if (title) reel.title = title.trim();
    if (description) reel.description = description.trim();
    if (thumbnail) reel.thumbnail = thumbnail;
    if (videoUrl) reel.video = videoUrl;

    await reel.save();

    return res.status(200).json({
      message: "Reel updated successfully.",
      reel
    });

  } catch (error) {
    console.error("Error updating reel:", error);
    return res.status(500).json({ message: "Internal server error while updating reel." });
  }
};

export const getAllReels = async (req, res) => {
  try {
    const reels = await Reel.find().sort({ createdAt: -1 });

    res.status(200).json({
      message: "Reels fetched successfully.",
      total: reels.length,
      reels
    });
  } catch (error) {
    console.error("Error fetching reels:", error);
    res.status(500).json({ message: "Internal server error." });
  }
};

export const getSingleReel = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ message: "Invalid reel id." });
    }

    const reel = await Reel.findById(id);

    if (!reel) {
      return res.status(404).json({ message: "Reel not found." });
    }

    res.status(200).json({
      message: "Reel fetched successfully.",
      reel
    });

  } catch (error) {
    console.error("Error fetching reel:", error);
    res.status(500).json({ message: "Internal server error." });
  }
};

export const deleteReel = async (req, res) => {
  try {
    const reelId = req.params.id;

    const deletedReel = await Reel.findByIdAndDelete(reelId);

    if (!deletedReel) {
      return res.status(404).json({ success: false, message: "Reel not found" });
    }

    res.status(200).json({ success: true, message: "Reel deleted successfully" });
  } catch (error) {
    console.error("Delete reel error:", error);
    res.status(500).json({ success: false, message: "Server error" });
  }
};

export const getUsersByRole = async (req, res) => {
  try {
    const { role, search = "", page = 1, limit = 10 } = req.query;

    if (!role) {
      return res.status(400).json({ error: "Role is required" });
    }

    const validRoles = ["admin", "vendor", "doctor", "user"];
    if (!validRoles.includes(role)) {
      return res.status(400).json({ error: "Invalid role provided" });
    }

    const query = {
      role,
      $or: [
        { name: { $regex: search, $options: "i" } },
        { email: { $regex: search, $options: "i" } },
      ],
    };

    const skip = (Number(page) - 1) * Number(limit);

    const [users, total] = await Promise.all([
      User.find(query).sort({ createdAt: -1 }).skip(skip).limit(Number(limit)),
      User.countDocuments(query),
    ]);

    res.status(200).json({
      users,
      total,
      page: Number(page),
      totalPages: Math.ceil(total / limit),
    });
  } catch (error) {
    console.error("Error fetching users by role:", error);
    res.status(500).json({ error: "Failed to fetch users" });
  }
};

export const privacyPolicy = async (req, res) => {
  try {
    let policy = await PrivacyPolicy.findOne();

    // If no policy exists, create a default one
    if (!policy) {
      const newPolicy = new PrivacyPolicy({
        content: `At Sunshine Mart, we are committed to protecting your privacy. This Privacy Policy explains how we collect, use, and safeguard your personal information when you visit our store or website.

1. Information We Collect
We may collect personal information such as your name, email address, phone number, and payment details when you make a purchase or sign up for our services.

2. How We Use Your Information
We use your information to process transactions, provide customer support, improve our services, and send promotional offers. We will not sell or rent your personal information to third parties.

3. Cookies and Tracking
Our website uses cookies to enhance your browsing experience. Cookies help us understand user behavior and improve our website functionality.

4. Data Security
We implement appropriate security measures to protect your personal information against unauthorized access, alteration, or disclosure.

5. Your Rights
You have the right to access, update, or delete your personal information. To exercise these rights, please contact us at contact@sunshinemart.com.

6. Changes to This Policy
We reserve the right to update this Privacy Policy at any time. Changes will be posted on this page with an updated revision date.

If you have any questions or concerns about our Privacy Policy, please reach out to us at contact@sunshinemart.com. add by adminp`,
      });

      await newPolicy.save();
      policy = newPolicy; // assign saved policy to use in response
    }

    res.json({
      content: policy.content,
      lastUpdated: policy.lastUpdated,
    });
  } catch (error) {
    console.error("Error fetching privacy policy:", error);
    res.status(500).json({ message: "Server error" });
  }
};

export const privacyPolicyUpdate = async (req, res) => {
  const { content } = req.body;
  if (!content || content.trim() === "") {
    return res
      .status(400)
      .json({ message: "Privacy policy content is required" });
  }

  try {
    let policy = await PrivacyPolicy.findOne();
    if (!policy) {
      policy = new PrivacyPolicy({ content });
    } else {
      policy.content = content;
      policy.lastUpdated = new Date();
    }
    await policy.save();

    res.json({
      message: "Privacy policy updated successfully",
      lastUpdated: policy.lastUpdated,
    });
  } catch (error) {
    console.error("Error updating privacy policy:", error);
    res.status(500).json({ message: "Server error" });
  }
};
// store


export const createStore = async (req, res) => {
  try {
    const {
      storeName,
      storeAddress,
      storeOwner,
      storeEmail,
      registrationNumber,
      userId,
      contactNumber,
      timings,
      consultationFee
    } = req.body;

    // ✅ Extract uploaded files
    const storeImages = req.files?.storeImages
      ? req.files.storeImages.map((f) => f.path)
      : [];
    const storeProfileImage = req.files?.storeProfileImage
      ? req.files.storeProfileImage[0].path
      : null;
    const documents = req.files?.documents
      ? req.files.documents.map((f) => f.path)
      : [];

    // 🔎 Required fields check
    const requiredFields = {
      storeName,
      storeAddress,
      storeOwner,
      storeEmail,
      registrationNumber,
      userId,
      contactNumber,
      storeImages,
      timings
    };

    const missingFields = Object.entries(requiredFields)
      .filter(([_, value]) => !value || (Array.isArray(value) && value.length === 0))
      .map(([key]) => key);

    if (missingFields.length > 0) {
      return res.status(400).json({
        success: false,
        message: `Missing required field(s): ${missingFields.join(", ")}`,
      });
    }

    // ✅ Validate timings format
    let storeTimings = {};
    try {
      const parsedTimings = typeof timings === "string" ? JSON.parse(timings) : timings;
      if (!parsedTimings.start || !parsedTimings.end) {
        throw new Error("Both start and end timings are required");
      }
      storeTimings = { start: parsedTimings.start, end: parsedTimings.end };
    } catch (err) {
      return res.status(400).json({
        success: false,
        message: "Invalid timings format. Send as JSON: { start: 'HH:mm', end: 'HH:mm' }",
      });
    }

    // 🔎 Unique field checks
   const existingStore = await AddStore.findOne({ userId });
if (existingStore) {
  return res.status(400).json({
    success: false,
    message: "User already has a store",
  });
}

    // ✅ Create new store
    const newStore = new AddStore({
      storeName,
      storeAddress,
      storeOwner,
      storeEmail,
      registrationNumber,
      userId,
      contactNumber,
      storeImages,
      storeProfileImage,
      documents,
      timings: storeTimings,
      consultationFee
    });

    await newStore.save();

    return res.status(201).json({
      success: true,
      message: "Store created successfully",
      data: newStore,
    });
  } catch (error) {
    console.error("Error creating store:", error);
    return res.status(500).json({
      success: false,
      message: "Internal server error",
      error: error.message,
    });
  }
};



export const updateStore = async (req, res) => {
  try {
    const { storeId } = req.params;

    // Validate ObjectId
    if (!mongoose.Types.ObjectId.isValid(storeId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid storeId format",
      });
    }

    const {
      storeName,
      storeAddress,
      storeOwner,
      storeEmail,
      registrationNumber,
      userId,
      contactNumber,
      timings,
      consultationFee,
    } = req.body;

    // Handle uploaded files
    const storeImages = req.files?.storeImages
      ? req.files.storeImages.map((f) => f.path)
      : [];
    const storeProfileImage = req.files?.storeProfileImage
      ? req.files.storeProfileImage[0].path
      : null;
    const documents = req.files?.documents
      ? req.files.documents.map((f) => f.path)
      : [];

    // Find store
    const existingStore = await AddStore.findById(storeId);
    if (!existingStore) {
      return res.status(404).json({
        success: false,
        message: "Store not found",
      });
    }

    // Track updates
    let isUpdated = false;

    if (storeName) { existingStore.storeName = storeName; isUpdated = true; }
    if (storeAddress) { existingStore.storeAddress = storeAddress; isUpdated = true; }
    if (storeOwner) { existingStore.storeOwner = storeOwner; isUpdated = true; }
    if (storeEmail) { existingStore.storeEmail = storeEmail; isUpdated = true; }
    if (registrationNumber) { existingStore.registrationNumber = registrationNumber; isUpdated = true; }
    if (userId) { existingStore.userId = userId; isUpdated = true; }
    if (contactNumber) { existingStore.contactNumber = contactNumber; isUpdated = true; }
    if (consultationFee) { existingStore.consultationFee = consultationFee; isUpdated = true; }

    if (timings) {
      const parsedTimings = typeof timings === "string" ? JSON.parse(timings) : timings;
      existingStore.timings = {
        ...existingStore.timings,
        ...parsedTimings
      };
      isUpdated = true;
    }

    if (storeImages.length > 0) {
      existingStore.storeImages = storeImages;
      isUpdated = true;
    }
    if (storeProfileImage) {
      existingStore.storeProfileImage = storeProfileImage;
      isUpdated = true;
    }
    if (documents.length > 0) {
      existingStore.documents = documents;
      isUpdated = true;
    }

    // Agar kuch update nahi hua → user ko fields list dikhao
    if (!isUpdated) {
      return res.status(400).json({
        success: false,
        message: "No update data provided",
        updatableFields: [
          "storeName",
          "storeAddress",
          "storeOwner",
          "storeEmail",
          "registrationNumber",
          "userId",
          "contactNumber",
          "timings",
          "consultationFee",
          "storeImages",
          "storeProfileImage",
          "documents"
        ]
      });
    }

    await existingStore.save();

    return res.status(200).json({
      success: true,
      message: "Store updated successfully",
      data: existingStore,
    });
  } catch (error) {
    console.error("Error updating store:", error);
    return res.status(500).json({
      success: false,
      message: "Internal server error",
      error: error.message,
    });
  }
};



export const deleteStore = async (req, res) => {
  try {
    const { id } = req.params;

    // Agar id invalid hai
    if (!id) {
      return res.status(400).json({ success: false, message: "Store ID is required" });
    }

    const deletedStore = await AddStore.findByIdAndDelete(id);

    if (!deletedStore) {
      return res.status(404).json({ success: false, message: "Store not found" });
    }

    res.status(200).json({
      success: true,
      message: "Store deleted successfully",
      deletedStore,
    });
  } catch (error) {
    console.error("Error deleting store:", error);
    res.status(500).json({ success: false, message: "Failed to delete store" });
  }
};

export const getAllStores = async (req, res) => {
  try {
    const stores = await AddStore.find();

    if (!stores || stores.length === 0) {
      return res.status(404).json({
        success: false,
        message: "No stores found.",
      });
    }

    res.status(200).json({
      success: true,
      count: stores.length,
      stores,
    });
  } catch (error) {
    console.error("Error fetching all stores:", error);
    res.status(500).json({
      success: false,
      message: "Failed to fetch stores.",
      error: error.message,
    });
  }
};

// Get Store Details API
export const getStoreDetails = async (req, res) => {
  try {
    const { id } = req.params;
    if (!id) {
      return res.status(400).json({
        success: false,
        message: "Store ID is required",
      });
    }
    const store = await AddStore.findById(id);
    if (!store) {
      return res.status(404).json({
        success: false,
        message: "Store not found",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Store details fetched successfully",
      data: store,
    });
  } catch (error) {
    console.error("Error fetching store details:", error);
    return res.status(500).json({
      success: false,
      message: "Internal server error",
      error: error.message,
    });
  }
};

export const getVendorStore = async (req, res) => {
  try {
    const vendorId = req.params.id; // get vendor id from URL params

    if (!vendorId) {
      return res
        .status(400)
        .json({ error: "Vendor ID is required in params." });
    }

    // Assuming AddStore model has a field `userId` that references vendor
    const store = await AddStore.findOne({ userId: vendorId });

    if (!store) {
      return res
        .status(404)
        .json({ error: "Store not found for this vendor." });
    }

    res.status(200).json({ store });
  } catch (error) {
    console.error("Error fetching vendor store:", error);
    res.status(500).json({ error: "Failed to fetch store details." });
  }
};

export const getProductsByStoreId = async (req, res) => {
  try {
    const storeId = req.params.storeId;
    if (!storeId) {
      return res.status(400).json({ error: "Store ID is required" });
    }
    const products = await Product.find({ storeId });
    res.status(200).json(products);
  } catch (error) {
    console.error("Error fetching products:", error);
    res.status(500).json({ error: "Failed to fetch products" });
  }
};

// Get all FAQs
export const getAllFaqs = async (req, res) => {
  try {
    const faqs = await Faq.find({ isActive: true });
    res.status(200).json({ faqs });
  } catch (error) {
    console.error("Error fetching FAQs:", error);
    res.status(500).json({ error: "Failed to fetch FAQs." });
  }
};

// Add a new FAQ
export const createFaq = async (req, res) => {
  try {
    const { question, answer } = req.body;
    if (!question || !answer) {
      return res
        .status(400)
        .json({ error: "question and answer are required." });
    }
    const faq = new Faq({ question, answer });
    await faq.save();
    res.status(201).json({ message: "FAQ created successfully", faq });
  } catch (error) {
    console.error("Error creating FAQ:", error);
    res.status(500).json({ error: "Failed to create FAQ." });
  }
};

// Delete FAQ
export const deleteFaq = async (req, res) => {
  try {
    const { id } = req.params;

    await Faq.findByIdAndDelete(id);

    res.status(200).json({ message: "FAQ deleted successfully" });
  } catch (error) {
    console.error("Error deleting FAQ:", error);
    res.status(500).json({ error: "Failed to delete FAQ." });
  }
};

// Get latest active Terms
export const getTerms = async (req, res) => {
  try {
    const terms = await Terms.findOne({ isActive: true }).sort({
      createdAt: -1,
    });

    if (!terms) {
      return res.status(404).json({ error: "Terms and Conditions not found." });
    }

    res.status(200).json({ terms });
  } catch (error) {
    console.error("Error fetching terms:", error);
    res.status(500).json({ error: "Failed to fetch Terms and Conditions." });
  }
};

// Add new Terms
export const createTerms = async (req, res) => {
  try {
    const { content, title } = req.body;

    if (!content) {
      return res.status(400).json({ error: "content is required." });
    }

    const terms = new Terms({ title, content });
    await terms.save();

    res
      .status(201)
      .json({ message: "Terms and Conditions created successfully", terms });
  } catch (error) {
    console.error("Error creating terms:", error);
    res.status(500).json({ error: "Failed to create Terms and Conditions." });
  }
};

// Delete Terms (by ID)
export const deleteTerms = async (req, res) => {
  try {
    const { id } = req.params;

    await Terms.findByIdAndDelete(id);

    res
      .status(200)
      .json({ message: "Terms and Conditions deleted successfully" });
  } catch (error) {
    console.error("Error deleting terms:", error);
    res.status(500).json({ error: "Failed to delete Terms and Conditions." });
  }
};

// redeem code
export const generateRedeem = async (req, res) => {
  try {
    const { discount, expiresInDays } = req.body;

    // Validation: discount required
    if (discount == null) {
      return res.status(400).json({
        success: false,
        message: "Discount is required",
        errorCode: 400
      });
    }

    // Generate random 8-character code
    const code = crypto.randomBytes(4).toString("hex").toUpperCase();

    const newCode = new RedeemCode({
      code,
      discount,
      isUsed: false,
      expiresAt: expiresInDays
        ? new Date(Date.now() + expiresInDays * 24 * 60 * 60 * 1000)
        : null
    });

    await newCode.save();

    // ✅ Success Response
    res.status(201).json({
      success: true,
      message: "Redeem code generated successfully",
      data: {
        code: newCode.code,
        discount: newCode.discount,
        isUsed: newCode.isUsed,
        createdAt: newCode.createdAt,
        expiresAt: newCode.expiresAt
      }
    });
  } catch (err) {
    console.error(err);

    // Duplicate code error (rare, but possible)
    if (err.code === 11000) {
      return res.status(409).json({
        success: false,
        message: "Code already exists, please try again",
        errorCode: 409
      });
    }

    // Server error
    res.status(500).json({
      success: false,
      message: "Server error",
      errorCode: 500
    });
  }
};

export const getAllRedeemCodes = async (req, res) => {
  try {
    const codes = await RedeemCode.find();
    res.json({ success: true, codes });
  } catch (err) {
    res.status(500).json({ success: false, message: "Server error" });
  }
}

// create coupon

export const createCoupon = async (req, res) => {
  try {
    const {
      code,
      title,
      description,
      discountType,
      discountValue,
      maxUsage,
      expiresAt,
      minPurchase,
      maxDiscountValue,
      perUserLimit,
      autoApply
    } = req.body;

    const existing = await Coupon.findOne({ code });
    if (existing) {
      return res.status(400).json({ message: "Coupon code already exists" });
    }

    const coupon = new Coupon({
      code,
      title,
      description,
      discountType,
      discountValue,
      maxUsage,
      expiresAt,
      minPurchase,
      maxDiscountValue,
      perUserLimit,
      autoApply,
        createdBy: req.Admin?.id || null, 

    });

    await coupon.save();

    res.status(201).json({
      success: true,
      message: "Coupon created successfully",
      coupon,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: "Server error", error: error.message });
  }
};

export const updateCoupon = async (req, res) => {
  try {
    const { id } = req.params;

    const coupon = await Coupon.findByIdAndUpdate(
      id,
      { $set: req.body },
      { new: true, runValidators: true }
    );

    if (!coupon) {
      return res.status(404).json({ success: false, message: "Coupon not found" });
    }

    res.status(200).json({
      success: true,
      message: "Coupon updated successfully",
      coupon,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Server error",
      error: error.message,
    });
  }
};

// Delete Coupon
export const deleteCoupon = async (req, res) => {
  try {
    const { id } = req.params;
    const coupon = await Coupon.findByIdAndDelete(id);

    if (!coupon) {
      return res.status(404).json({ success: false, message: "Coupon not found" });
    }

    res.status(200).json({
      success: true,
      message: "Coupon deleted successfully",
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Server error",
      error: error.message,
    });
  }
};

export const getCoupons = async (req, res) => {
  try {
    const coupons = await Coupon.find()
      .populate("createdBy", "name email") 
      .populate("usersUsed", "name email"); 

    res.status(200).json({
      success: true,
      count: coupons.length,
      coupons,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Server error",
      error: error.message,
    });
  }
};
// get single coupon


export const createGiftCard = async (req, res) => {
  try {
    const { code, initialAmount, expiryDate, userId } = req.body;

    if (!code || !initialAmount) {
      return res.status(400).json({
        success: false,
        message: "Code and initialAmount are required",
      });
    }

    const newCard = new GiftCard({
      code,
      initialAmount,
      balance: initialAmount,         
      expiryDate,
      issueDate: new Date(),          
      status: "Active",               
      userId: userId || null,
    });

    await newCard.save();

    res.status(201).json({
      success: true,
      message: "Gift card created successfully",
      card: newCard,
    });
  } catch (error) {
    console.error("Error creating gift card:", error);
    res.status(500).json({ success: false, message: error.message });
  }
};


export const getGiftCards = async (req, res) => {
  try {
    const cards = await GiftCard.find().populate("userId", "name email");
    res.json({ success: true, cards });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};


export const updateGiftCard = async (req, res) => {
  try {
    const { cardId } = req.params;
    const updates = req.body; 

    const updatedCard = await GiftCard.findByIdAndUpdate(cardId, updates, { new: true });

    if (!updatedCard) {
      return res.status(404).json({ success: false, message: "Gift card not found" });
    }

    res.json({ success: true, message: "Gift card updated", card: updatedCard });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};


export const deleteGiftCard = async (req, res) => {
  try {
    const { cardId } = req.params;

    const deletedCard = await GiftCard.findByIdAndDelete(cardId);

    if (!deletedCard) {
      return res.status(404).json({ success: false, message: "Gift card not found" });
    }

    res.json({ success: true, message: "Gift card deleted" });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

