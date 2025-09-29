import User from "../models/User.js";
import generateToken from "../utils/generateToken.js";
import Category from "../models/Category.js";
import bcrypt from "bcryptjs";
import generateOtp from "../utils/generateOtp.js";
import fs from "fs";
import path from "path";
import Appointment from "../models/Appointment.js";
import DocReview from "../models/DocReview.js";
import Cart from "../models/Cart.js";
import Order from "../models/Order.js";
import mongoose from "mongoose";
import Wishlist from "../models/Wishlist.js";
import Product from "../models/Product.js";
import AddStore from "../models/AddStore.js";
import Partner from "../models/Partner.js";
import UserLogin from "../models/UserLogin.js";
import MainCategories from "../models/MainCategories.js";
import SubCategories from "../models/SubCategories.js";
import Banner from "../models/Banner.js";
import Blog from "../models/Blog.js";
import Address from "../models/Address.js";
import PDFDocument from "pdfkit";
import Rating from "../models/Rating.js";
import { RedeemCode } from "../models/RedeemCode.js";
import { Coupon } from "../models/Coupon.js";
import GiftCard from "../models/GiftCard.js";
// === SAFE JSON PARSER ===

function safeParse(value, fallback) {
  try {
    return value ? JSON.parse(value) : fallback;
  } catch {
    return fallback;
  }
}

export const registerPartner = async (req, res) => {
  try {
    const { body, files } = req;
    // === COMMON VALIDATION ===
    if (
      !body.name ||
      !body.email ||
      !body.phone ||
      !body.password ||
      !body.roles
    ) {
      return res.status(400).json({
        success: false,
        message: "name, email, phone, password, and roles are required.",
      });
    }

    // === ROLES PARSE ===
    let roles;
    try {
      roles =
        typeof body.roles === "string" ? JSON.parse(body.roles) : body.roles;
      if (!Array.isArray(roles) || roles.length === 0) {
        return res
          .status(400)
          .json({ success: false, message: "Roles must be selected" });
      }
    } catch {
      return res
        .status(400)
        .json({ success: false, message: "Invalid roles format." });
    }

    // === PROFILE PICTURE VALIDATION ===
    if (!files?.profilePicture?.[0]) {
      return res
        .status(400)
        .json({ success: false, message: "Profile picture is required." });
    }

    // === HASH PASSWORD ===
    const hashedPassword = await bcrypt.hash(body.password, 10);

    // === CREATE PARTNER INSTANCE ===
    const user = new Partner({
      name: body.name,
      email: body.email,
      phone: body.phone,
      password: hashedPassword,
      gender: body.gender,
      profilePicture: files.profilePicture[0].filename,
      idProof: files?.idProof?.[0]?.filename || null,
      roles,
    });

    // === DOCTOR ROLE ===
    if (roles.includes("Doctor")) {
      user.doctor = {
        doctorProfessional: {
          docSpecialization: body.specialization,
          docYearsOfExpience: body.yearsOfExpience,
          docMedicalRegistraction: body.medicalRegistraction,
          docMedicalCouncil: body.medicalCouncil,
          docRegistractionYear: body.registractionYear,
          docDegree: body.degree,
        },
        doctorClinic: {
          clinicName: body.clinicName,
          clinicAddress: body.clinicAddress,
          consultationFee: Number(body.consultationFee) || 0,
          availableDays: safeParse(body.availableDays, []),
          videoConsultationFee: Number(body.videoConsultationFee) || 0,
          timings: safeParse(body.timings, {}),
          location: {
            doctorClinicLatitude: Number(body.doctorClinicLatitude) || 0,
            doctorClinicLongitude: Number(body.doctorClinicLongitude) || 0,
          },
        },
        doctorVerification: {
          docDegree: files?.docDegree?.[0]?.filename || null,
          docMedicalRegistractionProof:
            files?.docMedicalRegistractionProof?.[0]?.filename || null,
          docExperienceCertificate:
            files?.docExperienceCertificate?.[0]?.filename || null,
        },
        doctorServices: {
          services: safeParse(body.services, []),
        },
      };
    }

    // === VENDOR ROLE ===
    if (roles.includes("Vendor")) {
      user.vendor = {
        business: {
          storeType: body.storeType,
          gstNumber: body.gstNumber,
          registrationNumber: body.registrationNumber,
        },
        store: {
          storeName: body.storeName,
          storeAddress: body.storeAddress,
          website: body.website,
          categories: safeParse(body.categories, []),
          storeBanner: (files?.storeBanner || []).map((f) => f.filename),
          storeLogo: files?.storeLogo?.[0]?.filename || null,
          storeImages: (files?.storeImages || []).map((f) => f.filename),
          storeDescription: body.storeDescription,
          location: {
            latitude: Number(body.latitude) || 0,
            longitude: Number(body.longitude) || 0,
          },
        },
        vendorVerification: {
          registractionDocument: (files?.registractionDocument || []).map(
            (f) => f.filename
          ),
        },
      };
    }

    // === VETERINARY ROLE ===
    if (roles.includes("Veterinary")) {
      user.veterinary = {
        veterinaryProfessional: {
          vetRegistrationNumber: body.vetRegistrationNumber,
          registrationYear: Number(body.registrationYear) || 0,
          university: body.university,
          vetDegreeName: body.vetDegreeName,
          experience: Number(body.experience) || 0,
          vetMedicalCouncil: body.vetMedicalCouncil,
          vetSpecialization: body.vetSpecialization,
          gstNumber: body.vetGstNumber,
        },
        veterinaryClinic: {
          clinicName: body.vetClinicName,
          clinicAddress: body.vetClinicAddress,
          operatingHours: body.operatingHours || "",
          availableDays: safeParse(body.vetAvailableDays, []),
          vetConsultationFee: Number(body.consultationFee) || 0,
          vetVideoConsultationFee: Number(body.vetVideoConsultationFee) || 0,
          location: {
            latitude: Number(body.vetLatitude) || 0,
            longitude: Number(body.vetLongitude) || 0,
          },
        },
        veterinaryVerification: {
          vetDegree: files?.vetDegree?.[0]?.filename || null,
          vetRegistractionDocument: (files?.vetRegistractionDocument || []).map(
            (f) => f.filename
          ),
        },
      };
    }

    // === NULLIFY UNUSED ROLES ===
    if (!roles.includes("Doctor")) user.doctor = null;
    if (!roles.includes("Vendor")) user.vendor = null;
    if (!roles.includes("Veterinary")) user.veterinary = null;

    await user.save();
    res
      .status(201)
      .json({ success: true, message: "Registration successful", user });
  } catch (err) {
    console.error(err);
    res
      .status(500)
      .json({
        success: false,
        message: "Registration failed",
        error: err.message,
      });
  }
};

// ----------------- LOGIN (OTP Generate) -----------------
export const partnerLogin = async (req, res) => {
  try {
    const { phone } = req.body;
    if (!phone) {
      return res.status(400).json({ message: "phone number is required" });
    }

    const partner = await Partner.findOne({ phone });
    if (!partner) {
      return res.status(404).json({ message: "Partner not found" });
    }

    // generate OTP (4 digit)
    const otp = await generateOtp(4);
    partner.otp = otp;
    partner.otpExpiry = new Date(Date.now() + 5 * 60 * 1000); // 5 min expiry
    await partner.save();

    return res.status(200).json({
      success: true,
      message: "OTP sent successfully",
      otp, // ⚠️ Testing ke liye hi bhej rahe
    });
  } catch (err) {
    console.error("Partner Login Error:", err);
    return res.status(500).json({ success: false, message: "Login failed" });
  }
};

export const verifyPartnerOtp = async (req, res) => {
  const { phone, otp, latitude, longitude } = req.body;

  try {
    if (!phone || !otp) {
      return res
        .status(400)
        .json({ success: false, message: "phone and otp are required" });
    }

    if (!latitude || !longitude) {
      return res
        .status(400)
        .json({
          success: false,
          message: "latitude and longitude are required",
        });
    }

    const user = await Partner.findOne({ phone });
    if (!user) {
      return res
        .status(404)
        .json({ success: false, message: "User not found" });
    }

    if (user.otpExpiry && user.otpExpiry < Date.now()) {
      return res
        .status(400)
        .json({ success: false, message: "OTP expired. Please resend OTP." });
    }

    if (String(user.otp) !== String(otp)) {
      return res.status(400).json({ success: false, message: "Invalid OTP" });
    }

    user.otp = undefined;
    user.otpExpiry = undefined;

    if (!user.isVerified) {
      user.isVerified = true;
    }

    user.location = {
      type: "Point",
      coordinates: [longitude, latitude],
    };

    await user.save();

    const token = generateToken(user);

    return res.status(200).json({
      success: true,
      message: "Login successful",
      token,
      user,
    });
  } catch (error) {
    console.error("Error in verifyPartnerOtp:", error.message);
    return res
      .status(500)
      .json({ success: false, message: "Server error, please try again" });
  }
};

// export const verifyPartnerOtp = async (req, res) => {
//      const { phone, otp } = req.body;

//   try {
//     if (!phone || !otp) {
//       return res
//         .status(400)
//         .json({ success: false, message: "phone and otp are required" });
//     }

//     const user = await Partner.findOne({ phone });
//     if (!user) {
//       return res.status(404).json({ success: false, message: "User not found" });
//     }

//     // ✅ OTP expiry check
//     if (user.otpExpiry && user.otpExpiry < Date.now()) {
//       return res
//         .status(400)
//         .json({ success: false, message: "OTP expired. Please resend OTP." });
//     }

//     // ✅ OTP match check
//     if (String(user.otp) !== String(otp)) {
//       return res.status(400).json({ success: false, message: "Invalid OTP" });
//     }

//     // ✅ OTP verified → allow login
//     user.otp = undefined;
//     user.otpExpiry = undefined;

//     if (!user.isVerified) {
//       user.isVerified = true;
//     }

//     await user.save();

//     const token = generateToken(user);

//     return res.status(200).json({
//       success: true,
//       message: "Login successful",
//       token,
//       user,
//     });
//   } catch (error) {
//     console.error("Error in verifyPartnerOtp:", error.message);
//     return res
//       .status(500)
//       .json({ success: false, message: "Server error, please try again" });
//   }
// };

// ----------------- RESEND OTP -----------------
export const resendPartnerotp = async (req, res) => {
  const { phone } = req.body;
  try {
    const user = await Partner.findOne({ phone });
    if (!user) {
      return res
        .status(400)
        .json({ success: false, message: "User not found" });
    }

    const newOtp = await generateOtp(4);
    user.otp = newOtp;
    user.otpExpiry = new Date(Date.now() + 5 * 60 * 1000);
    await user.save();

    res.status(200).json({
      success: true,
      message: "OTP resent successfully",
      otp: user.otp, // ⚠️ Testing only
    });
  } catch (error) {
    console.log(error);
    res.status(500).json({ success: false, message: "Server error" });
  }
};
// userLogin.js

export const userLogin = async (req, res) => {
  const { phone, latitude, longitude } = req.body;
  if (!phone) {
    return res.status(400).json({ message: "Phone number is required" });
  }

  try {
    const otp = Math.floor(1000 + Math.random() * 9000).toString();
    let user = await UserLogin.findOne({ phone });

    if (!user) {
      user = new UserLogin({
        phone,
        otp,
        location:
          latitude && longitude
            ? { type: "Point", coordinates: [longitude, latitude] }
            : undefined,
      });
    } else {
      user.otp = otp;
      if (latitude && longitude) {
        user.location = {
          type: "Point",
          coordinates: [longitude, latitude], // ✅ fixed
        };
      }
    }

    await user.save();
    res.json({ message: "OTP sent successfully", otp });
  } catch (error) {
    console.error("Login error:", error.message);
    res.status(500).json({ message: "Server error" });
  }
};

export const verifyOtp = async (req, res) => {
  const { phone, otp, latitude, longitude } = req.body;

  if (!latitude || !longitude) {
    return res
      .status(400)
      .json({ message: "latitude and longitude are required" });
  }

  try {
    const userLogin = await UserLogin.findOne({ phone });

    if (!userLogin) {
      return res.status(404).json({ message: "User not found" });
    }

    if (!userLogin.otp || userLogin.otp !== otp) {
      return res.status(401).json({ message: "Invalid OTP" });
    }

    // ✅ update UserLogin
    userLogin.otp = null;
    userLogin.isVerified = true;
    userLogin.location = {
      type: "Point",
      coordinates: [longitude, latitude],
    };
    await userLogin.save();

    let user = await User.findOne({ phone });
    if (user) {
      user.isVerified = true;
      user.location = {
        type: "Point",
        coordinates: [longitude, latitude],
      };
      await user.save();
    }

    if (!user || !user.isVerified) {
      return res.status(200).json({
        message: "User not registered after OTP verification",
        userExist: false,
      });
    }

    const token = generateToken(user);

    return res.status(200).json({
      message: "Login successful",
      token,
      user,
      userExist: true,
    });
  } catch (error) {
    console.error("OTP verification error:", error.message);
    res.status(500).json({ message: "Server error" });
  }
};

export const resendOtp = async (req, res) => {
  try {
    const { phone } = req.body;

    if (!phone) {
      return res.status(400).json({ message: "Phone number is required" });
    }

    const user = await UserLogin.findOne({ phone });
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    // Generate a 4-digit OTP
    const newOtp = Math.floor(1000 + Math.random() * 9000).toString();

    // Update OTP and verification status
    user.otp = newOtp;
    user.isVerified = false;
    await user.save();

    // TODO: Send OTP via SMS gateway or email service
    // console.log("Generated OTP:", newOtp); // For development only

    res.json({ message: "OTP resent successfully", newOtp });
  } catch (error) {
    console.error("Resend OTP error:", error.message);
    res.status(500).json({ error: "Server error" });
  }
};

export const registerUser = async (req, res) => {
  const {
    name,
    userEmail,
    password,
    phone,
    role,
    education,
    experience,
    college,
    specialization,
    licenseNumber,
    clinicAddress,
    availableDays,
    timings,
    consultationFee,
  } = req.body;

  // ✅ Step 1: Validate required fields
  const requiredFields = {
    name,
    userEmail,
    password,
    phone,
    role,
  };

  const missingFields = Object.entries(requiredFields).filter(
    ([key, value]) => !value
  );

  if (missingFields.length > 0) {
    return res.status(400).json({
      success: false,
      message: `Required field(s) missing: ${missingFields
        .map(([key]) => key)
        .join(", ")}`,
    });
  }

  // ✅ Step 2: Validate doctor fields if role === 'doctor'
  if (role === "doctor") {
    const doctorRequiredFields = {
      education,
      experience,
      college,
      specialization,
      licenseNumber,
      clinicAddress,
      availableDays,
      timings,
      consultationFee,
    };

    const missingDoctorFields = Object.entries(doctorRequiredFields).filter(
      ([key, value]) => !value
    );

    if (missingDoctorFields.length > 0) {
      return res.status(400).json({
        success: false,
        message: `Required doctor field(s) missing: ${missingDoctorFields
          .map(([key]) => key)
          .join(", ")}`,
      });
    }
  }

  try {
    // ✅ Step 3: Check for existing verified user
    const existingUser = await User.findOne({ phone });

    if (existingUser && existingUser.isVerified) {
      return res.status(400).json({
        success: false,
        message: "User already exists and is verified.",
      });
    }

    // ✅ Step 4: File uploads (profile and documents)
    const profilePicture = req.files?.profilePicture
      ? req.files.profilePicture[0].path.replace(/\\/g, "/")
      : "";

    const documents =
      req.files?.documents?.map((file) => file.path.replace(/\\/g, "/")) || [];

    const hashedPassword = await bcrypt.hash(password, 10);

    const doctorFields =
      role === "doctor"
        ? {
            education,
            experience,
            college,
            specialization,
            licenseNumber,
            clinicAddress,
            availableDays,
            timings,
            consultationFee,
            documents,
          }
        : {};

    let user;

    if (existingUser) {
      existingUser.name = name;
      existingUser.userEmail = userEmail;
      existingUser.password = hashedPassword;
      existingUser.isVerified = true;
      existingUser.role = role || "user";
      existingUser.profilePicture = profilePicture;
      Object.assign(existingUser, doctorFields);
      user = await existingUser.save();
    } else {
      user = await User.create({
        name,
        userEmail,
        phone,
        password: hashedPassword,
        role: role || "user",
        isVerified: true,
        profilePicture,
        ...doctorFields,
      });
    }

    return res.status(200).json({
      success: true,
      message: "User registered successfully",
      user,
    });
  } catch (error) {
    console.error("Register Error:", error);
    return res.status(500).json({
      success: false,
      message: "Server error during registration",
    });
  }
};

export const getUserById = async (req, res) => {
  const userId = req.user?.id;
  const role = req.user?.role;

  if (!userId) {
    return res.status(400).json({ message: "User ID is missing" });
  }

  let user;
  if (role === "user") {
    user = await User.findById(userId).select("-password");
  } else {
    user = await Partner.findById(userId).select("-password");
  }

  if (!user) {
    return res.status(404).json({ message: "User/Partner not found" });
  }

  res.status(200).json({ message: "Fetched successfully", user });
};

export const updateUser = async (req, res) => {
  try {
    const userId = req.user?.id;
    const role = req.user?.role;

    if (!userId) {
      return res.status(400).json({ message: "User ID is missing" });
    }

    const { name, userEmail, phone } = req.body;
    const profilePicture = req.files?.profilePicture
      ? req.files.profilePicture[0].path.replace(/\\/g, "/")
      : "";

    let user;
    if (role === "user") {
      user = await User.findById(userId);
    } else {
      user = await Partner.findById(userId);
    }

    if (!user) {
      return res.status(404).json({ message: "User/Partner not found" });
    }

    user.name = name || user.name;
    if (role === "user") {
      user.userEmail = userEmail || user.userEmail;
    } else {
      user.email = userEmail || user.email;
    }
    user.phone = phone || user.phone;
    user.profilePicture = profilePicture || user.profilePicture;

    await user.save();

    res.status(200).json({ message: "Profile updated successfully", user });
  } catch (error) {
    console.error("Error updating user:", error);
    res.status(500).json({ message: "Server error" });
  }
};

export const updateDoc = async (req, res) => {
  try {
    const userId = req.user.id;

    const {
      name,
      email,
      phone,
      gender,
      role,
      education,
      experience,
      college,
      specialization,
      licenseNumber,
      clinicName,
      clinicAddress,
      consultationFee,
      videoConsultationFee,
      availableDays,
      timings,
    } = req.body;

    const profilePicture = req.files?.profilePicture
      ? req.files.profilePicture[0].path.replace(/\\/g, "/")
      : null;

    const documents = req.files?.documents
      ? req.files.documents.map((file) => file.path.replace(/\\/g, "/"))
      : [];

    const partner = await Partner.findById(userId);
    if (!partner) return res.status(404).json({ message: "Partner not found" });

    partner.name = name || partner.name;
    partner.email = email || partner.email;
    partner.phone = phone || partner.phone;
    partner.gender = gender || partner.gender;
    partner.role = role || partner.role;

    if (profilePicture) partner.profilePicture = profilePicture;

    if (partner.roles.includes("Doctor")) {
      const prof = partner.doctor.doctorProfessional;
      const clinic = partner.doctor.doctorClinic;
      const verification = partner.doctor.doctorVerification;

      prof.docDegree = education || prof.docDegree;
      prof.docYearsOfExpience = experience || prof.docYearsOfExpience;
      prof.docSpecialization = specialization || prof.docSpecialization;
      prof.docCollege = college || prof.docCollege;
      prof.docLicenseNumber = licenseNumber || prof.docLicenseNumber;

      clinic.clinicName = clinicName || clinic.clinicName;
      clinic.clinicAddress = clinicAddress || clinic.clinicAddress;
      clinic.consultationFee = consultationFee || clinic.consultationFee;
      clinic.videoConsultationFee =
        videoConsultationFee || clinic.videoConsultationFee;

      if (availableDays) {
        clinic.availableDays = availableDays
          .split(",")
          .map((day) => day.trim());
      }

      if (timings) {
        clinic.timings =
          typeof timings === "string" ? JSON.parse(timings) : timings;
      }

      if (documents.length > 0) {
        verification.additionalDocuments = Array.from(
          new Set([...verification.additionalDocuments, ...documents])
        );
      }
    }

    await partner.save();

    res
      .status(200)
      .json({ message: "Doctor profile updated successfully", partner });
  } catch (error) {
    console.error("Error updating partner:", error);
    res.status(500).json({ message: "Server error" });
  }
};

export const deleteDocument = async (req, res) => {
  try {
    const userId = req.user.id;
    const { filePath } = req.body;

    if (!filePath) {
      return res.status(400).json({ message: "File path is required" });
    }

    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    const updatedDocs = user.documents.filter((doc) => doc !== filePath);

    if (updatedDocs.length === user.documents.length) {
      return res
        .status(404)
        .json({ message: "Document not found in user's profile" });
    }

    user.documents = updatedDocs;
    await user.save();

    // Delete file from uploads folder
    const fullPath = path.join(process.cwd(), filePath);
    fs.unlink(fullPath, (err) => {
      if (err) {
        console.error("Error deleting file:", err);
        // Still return success, as file might already be deleted
      }
    });

    res.status(200).json({
      message: "Document deleted successfully",
      documents: user.documents,
    });
  } catch (error) {
    console.error("Error deleting document:", error);
    res.status(500).json({ message: "Server error" });
  }
};

export const getAllDoctors = async (req, res) => {
  try {
    const userId = req?.user?.id;
    let wishlist = [];

    // If user is logged in, try to get their wishlist
    if (userId) {
      const user = await User.findById(userId).select("wishlist");
      if (user) {
        wishlist = user.wishlist.map((id) => id.toString());
      }
    }

    // ✅ Fix: roles array + proper case "Doctor"
    const doctors = await Partner.find({ roles: "Doctor" }).lean();

    if (!doctors || doctors.length === 0) {
      return res.status(404).json({
        success: false,
        message: "No doctors found",
      });
    }

    const doctorsWithWishlistStatus = doctors.map((doctor) => ({
      ...doctor,
      isWishlisted: wishlist.includes(doctor._id.toString()),
    }));

    res.status(200).json({
      success: true,
      message: "Doctors fetched successfully",
      doctors: doctorsWithWishlistStatus,
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({
      success: false,
      message: "Server error",
    });
  }
};

export const getFilteredDoctors = async (req, res) => {
  try {
    const {
      gender,
      specialization,
      minExperience,
      maxFee,
      day,
      location,
      minRating,
    } = req.query;

    const userId = req?.user?.id;
    let wishlist = [];

    if (userId) {
      const user = await User.findById(userId).select("wishlist");
      if (user) {
        wishlist = user.wishlist.map((id) => id.toString());
      }
    }

    let query = { role: "doctor" };

    if (gender) query.gender = gender;
    if (specialization) query.specialization = specialization;
    if (minExperience) query.experience = { $gte: parseInt(minExperience) };
    if (maxFee) query.consultationFee = { $lte: parseInt(maxFee) };
    if (day) query.availableDays = day;
    if (location) query.clinicAddress = { $regex: location, $options: "i" };

    // Fetch doctors
    const doctors = await User.find(query).lean();

    // Optionally filter by minRating
    const doctorIds = doctors.map((d) => d._id);
    const reviews = await DocReview.aggregate([
      { $match: { doctor: { $in: doctorIds } } },
      {
        $group: {
          _id: "$doctor",
          avgRating: { $avg: "$rating" },
          totalReviews: { $sum: 1 },
        },
      },
    ]);

    const ratingMap = {};
    reviews.forEach((r) => {
      ratingMap[r._id.toString()] = {
        averageRating: parseFloat(r.avgRating.toFixed(1)),
        totalReviews: r.totalReviews,
      };
    });

    const filteredDoctors = doctors
      .filter((doc) => {
        const stats = ratingMap[doc._id.toString()] || { averageRating: 0 };
        return !minRating || stats.averageRating >= parseFloat(minRating);
      })
      .map((doc) => {
        const stats = ratingMap[doc._id.toString()] || {};
        return {
          ...doc,
          ...stats,
          isWishlisted: wishlist.includes(doc._id.toString()),
        };
      });

    res.status(200).json({
      success: true,
      message: "Filtered doctors fetched successfully",
      doctors: filteredDoctors,
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, message: "Server error" });
  }
};

export const getDoctorDetails = async (req, res) => {
  const { doctorId } = req.query;

  if (!doctorId) {
    return res.status(400).json({
      success: false,
      message: "doctorId query parameter is required",
    });
  }

  try {
    const doctor = await Partner.findById(doctorId).lean();

    if (!doctor || !doctor.roles.includes("Doctor")) {
      return res.status(404).json({
        success: false,
        message: "Doctor not found",
      });
    }

    const reviews = await DocReview.find({ doctor: doctorId })
      .populate("user", "name profilePicture")
      .sort({ createdAt: -1 });

    const totalReviews = reviews.length;
    const averageRating =
      totalReviews > 0
        ? (
            reviews.reduce((sum, r) => sum + r.rating, 0) / totalReviews
          ).toFixed(1)
        : 0;

    return res.status(200).json({
      success: true,
      message: "Doctor details fetched successfully",
      doctor,
      reviews,
      totalReviews,
      averageRating,
    });
  } catch (error) {
    console.error("Error fetching doctor details:", error);
    return res.status(500).json({
      success: false,
      message: "Server error",
    });
  }
};

export const createAppointment = async (req, res) => {
  try {
    const userId = req.user.id;

    const {
      doctorId,
      patientName,
      patientPhone,
      patientGender,
      patientAge,
      appointmentDate,
      appointmentTime,
      serviceType,
      appointmentMode,
    } = req.body;

    // ✅ Required fields check
    const missingFields = [];
    if (!doctorId) missingFields.push("doctorId");
    if (!patientName) missingFields.push("patientName");
    if (!patientPhone) missingFields.push("patientPhone");
    if (!appointmentDate) missingFields.push("appointmentDate");
    if (!appointmentTime) missingFields.push("appointmentTime");
    if (!serviceType) missingFields.push("serviceType");
    if (!appointmentMode) missingFields.push("appointmentMode");

    if (missingFields.length > 0) {
      return res.status(400).json({
        message: "Required fields are missing.",
        missingFields,
      });
    }

    // ✅ Validate user role
    const user = await User.findById(userId);
    if (user.role !== "user") {
      return res
        .status(403)
        .json({ message: "Only users can book appointments." });
    }

    // ✅ Prevent doctor booking own appointment
    if (userId === doctorId) {
      return res
        .status(403)
        .json({ message: "Doctors cannot book appointments with themselves." });
    }

    // ✅ Fetch doctor details to save in appointment
    const doctor = await Partner.findById(doctorId);
    if (!doctor || !doctor.roles.includes("Doctor")) {
      return res.status(404).json({ message: "Doctor not found." });
    }

    const appointment = new Appointment({
      userId,
      doctorId,
      patientName,
      patientPhone,
      patientGender: patientGender || null,
      patientAge: patientAge || null,
      appointmentDate,
      appointmentTime,
      serviceType,
      appointmentMode,
      status: "pending", // default
    });

    await appointment.save();

    res.status(201).json({
      message: "Appointment created successfully.",
      appointment,
    });
  } catch (error) {
    console.error("Error creating appointment:", error);
    res.status(500).json({ message: "Internal Server Error" });
  }
};
export const updateAppointmentStatus = async (req, res) => {
  try {
    const { appointmentId, status } = req.body;

    if (!appointmentId || !status) {
      return res
        .status(400)
        .json({ message: "appointmentId and status are required" });
    }

    // Allowed status values
    const allowedStatus = ["pending", "confirmed", "declined", "completed"];
    if (!allowedStatus.includes(status)) {
      return res.status(400).json({ message: "Invalid status value" });
    }

    const appointment = await Appointment.findByIdAndUpdate(
      appointmentId,
      { status },
      { new: true }
    );

    if (!appointment) {
      return res.status(404).json({ message: "Appointment not found" });
    }

    res.status(200).json({
      message: "Appointment status updated successfully",
      appointment,
    });
  } catch (error) {
    console.error("Error updating appointment status:", error);
    res.status(500).json({ message: "Internal Server Error" });
  }
};

export const getAppointmentsByUserId = async (req, res) => {
  try {
    const userId = req.user.id;

    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({ message: "User not found." });
    }

    const appointments = await Appointment.find({ userId });

    res.status(200).json({ appointments });
  } catch (error) {
    console.error("Error fetching appointments:", error);
    res.status(500).json({ message: "Internal Server Error" });
  }
};

export const getAppointmentsByDoctorId = async (req, res) => {
  try {
    const doctorId = req.user.id; // JWT se doctor ka ID

    // Partner model se dhundo
    const doctor = await Partner.findById(doctorId);
    if (!doctor) {
      return res.status(404).json({ message: "Doctor not found." });
    }

    // ✅ roles array me Doctor check karo
    if (!doctor.roles.includes("Doctor")) {
      return res
        .status(403)
        .json({ message: "Access denied. Only doctors can view this." });
    }

    // Doctor ki appointments fetch karo
    const appointments = await Appointment.find({ doctorId }).populate(
      "userId",
      "name email phone"
    );

    res.status(200).json({ appointments });
  } catch (error) {
    console.error("Error fetching doctor's appointments:", error);
    res.status(500).json({ message: "Internal Server Error" });
  }
};

export const addToWishlist = async (req, res) => {
  try {
    const userId = req.user.id;
    const { doctorId } = req.body;

    if (!doctorId) {
      return res.status(400).json({ message: "Doctor ID is required." });
    }

    if (userId === doctorId) {
      return res
        .status(400)
        .json({ message: "You cannot add yourself to wishlist." });
    }

    const user = await User.findById(userId);
    const doctor = await User.findById(doctorId);

    if (!doctor || doctor.role !== "doctor") {
      return res.status(404).json({ message: "Doctor not found." });
    }

    if (user.wishlist.includes(doctorId)) {
      return res
        .status(400)
        .json({ message: "Doctor is already in wishlist." });
    }

    user.wishlist.push(doctorId);
    await user.save();

    res
      .status(200)
      .json({ message: "Doctor added to wishlist.", wishlist: user.wishlist });
  } catch (error) {
    console.error("Error adding to wishlist:", error);
    res.status(500).json({ message: "Internal Server Error" });
  }
};

export const removeFromWishlist = async (req, res) => {
  try {
    const userId = req.user.id;
    const { doctorId } = req.body;

    if (!doctorId) {
      return res.status(400).json({ message: "Doctor ID is required." });
    }

    const user = await User.findById(userId);

    if (!user.wishlist.includes(doctorId)) {
      return res.status(404).json({ message: "Doctor not found in wishlist." });
    }

    user.wishlist = user.wishlist.filter(
      (id) => id.toString() !== doctorId.toString()
    );

    await user.save();

    res.status(200).json({
      message: "Doctor removed from wishlist.",
      wishlist: user.wishlist,
    });
  } catch (error) {
    console.error("Error removing from wishlist:", error);
    res.status(500).json({ message: "Internal Server Error" });
  }
};

export const addDoctorReview = async (req, res) => {
  try {
    const userId = req.user?.id; // JWT se user ID
    const { doctorId, rating, review } = req.body;

    // Required fields check
    if (!doctorId || rating == null || !review) {
      return res.status(400).json({
        success: false,
        message: "doctorId, rating and review are required fields",
      });
    }

    // Doctor existence check in Partner collection
    const doctor = await Partner.findOne({
      _id: doctorId,
      roles: { $in: ["Doctor"] },
    });
    if (!doctor) {
      return res.status(404).json({
        success: false,
        message: "Doctor not found",
      });
    }

    // Already reviewed check
    const alreadyReviewed = await DocReview.findOne({
      doctor: doctorId,
      user: userId,
    });
    if (alreadyReviewed) {
      return res.status(400).json({
        success: false,
        message: "Already reviewed this doctor",
      });
    }

    // Create new review
    const newReview = await DocReview.create({
      doctor: doctorId,
      user: userId,
      rating,
      review,
    });

    res.status(201).json({
      success: true,
      message: "Review added successfully",
      review: newReview,
    });
  } catch (error) {
    console.error("Error adding doctor review:", error);
    res.status(500).json({
      success: false,
      message: "Server error",
    });
  }
};

export const getDoctorReviews = async (req, res) => {
  const { doctorId } = req.query;

  try {
    const reviews = await DocReview.find({ doctor: doctorId }).populate(
      "user",
      "name profilePicture"
    );

    res.status(200).json({ success: true, reviews });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, message: "Server error" });
  }
};

export const getAllMainCategories = async (req, res) => {
  try {
    const mainCategories = await MainCategories.find()
      .sort({ orderIndex: 1 })
      .lean();

    // Bulk aggregate total product counts per category.id
    const counts = await Product.aggregate([
      { $group: { _id: "$category.id", count: { $sum: 1 } } },
    ]);
    const countMap = new Map(counts.map((c) => [c._id.toString(), c.count]));

    const enriched = await Promise.all(
      mainCategories.map(async (mainCat) => {
        const cats = await Category.find({
          "mainCategoryMeta.mainCategory": mainCat._id,
        })
          .sort({ orderIndex: 1 })
          .lean();

        const catsRaw = await Promise.all(
          cats.map(async (cat) => {
            const subs = await SubCategories.find({ category: cat._id })
              .sort({ orderIndex: 1 })
              .lean();

            const productCount = countMap.get(cat._id.toString()) || 0;

            return {
              ...cat,
              subcategories: subs,
              productCount,
            };
          })
        );

        return {
          ...mainCat,
          categories: catsRaw,
        };
      })
    );

    return res.status(200).json(enriched);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: err.message });
  }
};

export const getAllProducts = async (req, res) => {
  try {
    const {
      page = 1,
      limit = 10,
      search = "",
      category,
      brand,
      minPrice,
      maxPrice,
      mainCategory,
    } = req.query;

    const skip = (Number(page) - 1) * Number(limit);
    const match = { status: "active" }; // Only active products for public users

    // 🔍 Search filter
    if (search) {
      const regex = new RegExp(search, "i");
      match.$or = [
        { productName: regex },
        // { description: regex },
        { "brand.name": regex },
        { "category.name": regex },
        { "mainCategory.name": regex },
        { "subCategory.name": regex },
      ];
    }

    // 🔍 Category name filter
    if (category) {
      const categoryNames = String(category)
        .split(",")
        .map((name) => name.trim());
      match["category.name"] = { $in: categoryNames };
    }

    if (brand) {
      const brandNames = String(brand)
        .split(",")
        .map((name) => name.trim());
      match["brand.name"] = { $in: brandNames };
    }

    // 🔍 Main Category name filter
    if (mainCategory) {
      const mainCategoryNames = String(mainCategory)
        .split(",")
        .map((name) => name.trim());
      match["mainCategory.name"] = { $in: mainCategoryNames };
    }

    // 💰 Price filter
    if (minPrice || maxPrice) {
      match["pricing.sellingPrice"] = {};
      if (minPrice) match["pricing.sellingPrice"].$gte = Number(minPrice);
      if (maxPrice) match["pricing.sellingPrice"].$lte = Number(maxPrice);
    }

    const pipeline = [
      { $match: match },
      { $sort: { createdAt: -1 } },
      { $skip: skip },
      { $limit: Number(limit) },
    ];

    const countPipeline = [{ $match: match }, { $count: "total" }];

    const [products, countResult] = await Promise.all([
      Product.aggregate(pipeline),
      Product.aggregate(countPipeline),
    ]);

    const total = countResult[0]?.total || 0;

    res.status(200).json({
      success: true,
      products,
      total,
      page: Number(page),
      totalPages: Math.ceil(total / limit),
    });
  } catch (error) {
    console.error("Error in getAllProducts:", error);
    res.status(500).json({
      success: false,
      message: "Failed to fetch products",
      error: error.message,
    });
  }
};

export const getProductById = async (req, res) => {
  try {
    const { id } = req.query;

    if (!id || !mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ error: "Invalid product ID" });
    }

    // Step 2a: Fetch product
    const product = await Product.findById(id).lean(); // lean() for plain JS object

    if (!product) {
      return res.status(404).json({ error: "Product not found" });
    }

    // Step 2b: Fetch reviews from Rating collection
    const reviews = await Rating.find({ productId: id })
      .populate("userId", "name userEmail profilePicture gender") // populate user details
      .sort({ createdAt: -1 }); // latest first

    // Step 2c: Fetch related products
    const relatedProducts = await Product.find({
      _id: { $ne: new mongoose.Types.ObjectId(id) },
      status: "active",
      $or: [
        { "mainCategory.name": product.mainCategory?.name },
        { "category.name": product.category?.name },
        { "brand.name": product.brand?.name },
      ],
    })
      .limit(8)
      .select(
        "productName slug productImages pricing category brand averageRating numReviews"
      );

    // Step 2d: Return response with reviews
    res.status(200).json({
      product: { ...product, reviews }, // reviews included
      relatedProducts,
    });
  } catch (error) {
    console.error("Error fetching product by ID:", error);
    res.status(500).json({ error: "Failed to fetch product" });
  }
};

export const addToCart = async (req, res) => {
  try {
    const userId = req.user.id;
    const { productId, quantity } = req.body;

    if (!userId || !productId || !quantity) {
      return res
        .status(400)
        .json({ error: "userId, productId, and quantity are required" });
    }

    let cart = await Cart.findOne({ userId });

    if (!cart) {
      // Create a new cart
      cart = new Cart({
        userId,
        items: [{ productId, quantity }],
      });
    } else {
      // Check if the product already exists
      const itemIndex = cart.items.findIndex(
        (item) => item.productId.toString() === productId
      );

      if (itemIndex > -1) {
        // Product exists, replace quantity
        cart.items[itemIndex].quantity = quantity;
      } else {
        // Add new product
        cart.items.push({ productId, quantity });
      }
    }

    await cart.save();
    return res.status(200).json({ message: "Cart updated successfully", cart });
  } catch (error) {
    console.error("Error updating cart:", error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

export const moveToSaveForLater = async (req, res) => {
  try {
    const userId = req.user.id;
    const { productId } = req.body;

    if (!userId || !productId) {
      return res
        .status(400)
        .json({ error: "userId and productId are required" });
    }

    const cart = await Cart.findOne({ userId });
    if (!cart) return res.status(404).json({ error: "Cart not found" });

    // Remove product from cart
    const itemIndex = cart.items.findIndex(
      (item) => item.productId.toString() === productId
    );
    if (itemIndex === -1)
      return res.status(404).json({ error: "Product not found in cart" });

    // Remove from cart
    const [removedItem] = cart.items.splice(itemIndex, 1);

    // Avoid duplicates in saveForLater
    if (
      !cart.saveForLater.some((item) => item.productId.toString() === productId)
    ) {
      cart.saveForLater.push({ productId });
    }

    await cart.save();

    res.status(200).json({ message: "Product moved to save for later", cart });
  } catch (err) {
    console.error("Error moving product:", err);
    res.status(500).json({ error: "Server error" });
  }
};

export const moveToCart = async (req, res) => {
  try {
    const userId = req.user.id;
    const { productId, quantity = 1 } = req.body;

    const cart = await Cart.findOne({ userId });
    if (!cart) return res.status(404).json({ error: "Cart not found" });

    const saveIndex = cart.saveForLater.findIndex(
      (item) => item.productId.toString() === productId
    );
    if (saveIndex === -1)
      return res
        .status(404)
        .json({ error: "Product not found in saved items" });

    // Remove from saveForLater
    cart.saveForLater.splice(saveIndex, 1);

    // Add back to cart
    const itemIndex = cart.items.findIndex(
      (item) => item.productId.toString() === productId
    );
    if (itemIndex > -1) {
      cart.items[itemIndex].quantity = quantity;
    } else {
      cart.items.push({ productId, quantity });
    }

    await cart.save();
    res.status(200).json({ message: "Product moved back to cart", cart });
  } catch (err) {
    console.error("Error moving back to cart:", err);
    res.status(500).json({ error: "Server error" });
  }
};

export const getSavedForLater = async (req, res) => {
  try {
    const userId = req.user.id;

    if (!userId) {
      return res.status(400).json({ error: "User ID is required" });
    }

    const cart = await Cart.findOne({ userId }).populate(
      "saveForLater.productId"
    );

    if (!cart || cart.saveForLater.length === 0) {
      return res
        .status(200)
        .json({ message: "No saved items found", items: [] });
    }

    res.status(200).json({
      message: "Saved for later items fetched successfully",
      items: cart.saveForLater,
    });
  } catch (error) {
    console.error("Error fetching saved items:", error);
    res.status(500).json({ error: "Server error" });
  }
};

export const deleteFromSaveForLater = async (req, res) => {
  try {
    const userId = req.user.id;
    const { productId } = req.body;

    if (!userId || !productId) {
      return res
        .status(400)
        .json({ error: "userId and productId are required" });
    }

    const cart = await Cart.findOne({ userId });
    if (!cart) {
      return res.status(404).json({ error: "Cart not found" });
    }

    const originalLength = cart.saveForLater.length;

    cart.saveForLater = cart.saveForLater.filter(
      (item) => item.productId.toString() !== productId
    );

    if (cart.saveForLater.length === originalLength) {
      return res
        .status(404)
        .json({ error: "Product not found in saved items" });
    }

    await cart.save();
    res
      .status(200)
      .json({ message: "Product removed from Save for Later", cart });
  } catch (err) {
    console.error("Error removing product from save later:", err);
    res.status(500).json({ error: "Server error" });
  }
};

export const getUserCart = async (req, res) => {
  try {
    const userId = req.user.id;

    const cart = await Cart.findOne({ userId })
      .populate("items.productId")
      .exec();

    if (!cart) {
      return res.status(404).json({ message: "Cart not found" });
    }

    res.status(200).json(cart);
  } catch (error) {
    console.error("Error fetching cart:", error);
    res.status(500).json({ message: "Internal server error" });
  }
};

// Remove item from cart
export const removeFromCart = async (req, res) => {
  try {
    const userId = req.user.id;
    const { productId } = req.body;

    if (!userId || !productId) {
      return res
        .status(400)
        .json({ error: "userId and productId are required" });
    }

    const cart = await Cart.findOne({ userId });

    if (!cart) {
      return res.status(404).json({ message: "Cart not found" });
    }

    // Filter out the item to remove
    cart.items = cart.items.filter(
      (item) => item.productId.toString() !== productId
    );

    await cart.save();

    return res
      .status(200)
      .json({ message: "Item removed from cart successfully", cart });
  } catch (error) {
    console.error("Error removing item from cart:", error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

// GET: Fetch all categories

export const getCategories = async (req, res) => {
  try {
    const rawCategories = await Category.find()
      .populate("mainCategoryMeta.mainCategory", "name")
      .sort({ orderIndex: 1 })
      .lean();

    const groupedMap = new Map();

    for (const cat of rawCategories) {
      // Count how many products belong to this category
      const productCount = await Product.countDocuments({
        "category.id": cat._id,
      });

      const existing = groupedMap.get(cat.name);

      const formattedCategory = {
        _id: cat._id,
        name: cat.name,
        status: cat.status,
        createdAt: cat.createdAt,
        orderIndex: cat.orderIndex,
        productCount, // ✅ Add this
        mainCategoryMeta: cat.mainCategoryMeta.map((meta) => ({
          mainCategory: meta.mainCategory, // populated name
          categoryImageVariant: meta.categoryImageVariant,
        })),
      };

      if (existing) {
        existing.mainCategoryMeta.push(...formattedCategory.mainCategoryMeta);
        existing.productCount += productCount; // if same name, aggregate count
      } else {
        groupedMap.set(cat.name, formattedCategory);
      }
    }

    const groupedCategories = Array.from(groupedMap.values());

    res.status(200).json({ categories: groupedCategories });
  } catch (err) {
    console.error("Error fetching grouped categories:", err);
    res.status(500).json({ error: "Server error", details: err.message });
  }
};

export const updateOrderStatus = async (req, res) => {
  try {
    const { status } = req.body;

    const allowedStatuses = [
      "Placed",
      "Dispatched",
      "OutForDelivery",
      "Delivered",
      "Completed",
      "Cancelled",
    ];

    if (!allowedStatuses.includes(status)) {
      return res.status(400).json({
        message: `Invalid status. Allowed: ${allowedStatuses.join(", ")}`,
      });
    }

    const order = await Order.findById(req.params.id);

    if (!order) return res.status(404).json({ message: "Order not found" });

    // Restrictions
    if (status === "Cancelled" && order.orderStatus === "Dispatched") {
      return res
        .status(400)
        .json({ message: "Cannot cancel order after dispatch" });
    }

    if (status === "Completed" && order.orderStatus !== "Delivered") {
      return res.status(400).json({
        message: "Order must be Delivered before marking Completed",
      });
    }

    order.orderStatus = status;

    await order.save();

    res.json({
      success: true,
      message: `Order ${status}`,
      order,
    });
  } catch (err) {
    res.status(500).json({ message: "Server Error", err: err.message });
  }
};

export const getUserOrdersByStatus = async (req, res) => {
  try {
    const userId = req.user.id;
    const { status } = req.query;

    // Match only valid statuses defined in the schema
    const validStatuses = [
      "Placed",
      "Dispatched",
      "Completed",
      "Cancelled",
      "Returned",
    ];

    const filter = { userId };

    if (status) {
      if (!validStatuses.includes(status)) {
        return res
          .status(400)
          .json({
            success: false,
            message:
              "[Placed, Dispatched, Completed, Cancelled,Returned] Invalid order status",
          });
      }
      filter.orderStatus = status;
    }

    // Fetch orders
    const orders = await Order.find(filter).sort({ createdAt: -1 }).lean();

    // Enrich product data
    for (const order of orders) {
      for (const item of order.products) {
        const product = await Product.findById(item.productId).lean();
        if (product) {
          item.productName = product.productName;
          item.image = product.productImages?.[0] || null;
          item.productType = product.productType;
          item.brand = product.brand?.name || "";
          item.category = product.category?.name || "";
          item.subCategory = product.subCategory?.name || "";
        }
      }
    }

    res.status(200).json({ success: true, orders });
  } catch (err) {
    console.error("Error fetching user orders:", err);
    res.status(500).json({ success: false, message: "Server Error" });
  }
};

export const getUserOrderDetails = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res
        .status(400)
        .json({ success: false, message: "Invalid order ID" });
    }

    const order = await Order.findById(id)
      .populate("user", "name email")
      .populate("products.product");

    if (!order) {
      return res
        .status(404)
        .json({ success: false, message: "Order not found" });
    }

    const orderDetails = {
      orderId: order._id,
      user: order.user,
      status: order.status,
      paymentMode: order.paymentMode,
      createdAt: order.createdAt,
      products: order.products.map((item) => ({
        productId: item.product._id,
        name: item.product.name,
        price: item.product.price,
        quantity: item.quantity,
        images: item.product.images,
        description: item.product.description,
      })),
    };

    res.status(200).json({ success: true, order: orderDetails });
  } catch (err) {
    console.error("Error:", err);
    res.status(500).json({ success: false, message: "Server Error" });
  }
};

export const getOrderDetailsById = async (req, res) => {
  try {
    const { orderId } = req.query;

    if (!mongoose.Types.ObjectId.isValid(orderId)) {
      return res.status(400).json({ success: false, message: "Invalid order ID" });
    }

    const order = await Order.findById(orderId)
      .populate("userId", "name email phone")
      .populate(
        "products.productId",
        "productName productImages description brand category subCategory"
      )
      .lean();

    if (!order) {
      return res.status(404).json({ success: false, message: "Order not found" });
    }

    const orderDetails = {
      orderId: order._id,
      status: order.orderStatus,
      paymentMode: order.paymentMode,
      totalAmount: order.totalAmount,
      discountAmount: order.discountAmount || 0,
      finalAmount: order.finalAmount,
      couponCode: order.couponCode || null,
      giftCardCode: order.giftCardCode || null,
      giftCardAmount: order.giftCardAmount || 0,
      createdAt: order.createdAt,
      updatedAt: order.updatedAt,
      user: order.userId,
      address: order.address,
      products: order.products.map((item) => {
        const product = item.productId || {};
        return {
          productId: product._id,
          name: product.productName,
          description: product.description || "",
          brand: product.brand?.name || "",
          images: product.productImages || [],
          quantity: item.quantity,
          price: item.price,
          discount: item.discount || 0,
          finalPrice: item.finalPrice || item.price,
          category: product.category?.name || "",
          subCategory: product.subCategory?.name || "",
          isFeatured: product.isFeatured || false,
        };
      }),
    };

    res.status(200).json({ success: true, order: orderDetails });
  } catch (err) {
    console.error("Error fetching order:", err);
    res.status(500).json({ success: false, message: "Server error" });
  }
};


// store

// ✅ Create Store
export const getProductsByStore = async (req, res) => {
  try {
    const { storeId } = req.params;
    const { page = 1, limit = 10 } = req.query;

    if (!storeId) {
      return res.status(400).json({ message: "Store ID is required" });
    }

    const pageNumber = parseInt(page, 10) || 1;
    const limitNumber = parseInt(limit, 10) || 10;
    const skip = (pageNumber - 1) * limitNumber;

    // ✅ total count for pagination
    const totalProducts = await Product.countDocuments({ storeId });

    // ✅ fetch products with pagination + populate
    const products = await Product.find({ storeId })
      .skip(skip)
      .limit(limitNumber)
      .populate("userId", "name userEmail")
      .populate("vendorId", "name email")
      .populate(
        "storeId",
        "storeName storeAddress storeOwner storeEmail registrationNumber contactNumber storeProfileImage storeImages consultationFee isVerified createdAt updatedAt"
      )
      .populate("mainCategory", "name")
      .populate("category", "name")
      .populate("subCategory", "name")
      .populate("brand", "name")
      .populate("unit", "name");

    if (!products || products.length === 0) {
      return res
        .status(404)
        .json({ message: "No products found for this store" });
    }

    res.status(200).json({
      message: "Products fetched successfully",
      count: totalProducts,
      currentPage: pageNumber,
      totalPages: Math.ceil(totalProducts / limitNumber),
      limit: limitNumber,
      products,
    });
  } catch (error) {
    res.status(500).json({
      message: "Error fetching products",
      error: error.message,
    });
  }
};

export const getAllStores = async (req, res) => {
  try {
    const {
      search,
      minPrice,
      maxPrice,
      category,
      breed,
      gender,
      userLat,
      userLng,
      page = 1,
      limit = 10,
    } = req.query;

    let storeMatch = {};
    let productMatch = {};

    // 🔎 Store level filters
    if (search) {
      storeMatch.$or = [
        { storeName: { $regex: search, $options: "i" } },
        { storeOwner: { $regex: search, $options: "i" } },
        { storeAddress: { $regex: search, $options: "i" } },
      ];
    }

    // 🛒 Product level filters
    if (category) productMatch["category.name"] = category;
    if (breed) productMatch.breedType = breed;
    if (gender) productMatch.gender = gender; // add gender field in your product schema
    if (minPrice || maxPrice) {
      productMatch["pricing.sellingPrice"] = {};
      if (minPrice)
        productMatch["pricing.sellingPrice"].$gte = Number(minPrice);
      if (maxPrice)
        productMatch["pricing.sellingPrice"].$lte = Number(maxPrice);
    }

    const stores = await AddStore.aggregate([
      { $match: storeMatch },

      // join with products
      {
        $lookup: {
          from: "products",
          localField: "_id",
          foreignField: "storeId",
          as: "products",
        },
      },

      // product filter apply
      {
        $addFields: {
          products: {
            $filter: {
              input: "$products",
              as: "p",
              cond: {
                $and: [
                  category ? { $eq: ["$$p.category.name", category] } : {},
                  breed ? { $eq: ["$$p.breedType", breed] } : {},
                  gender ? { $eq: ["$$p.gender", gender] } : {},
                  minPrice
                    ? { $gte: ["$$p.pricing.sellingPrice", Number(minPrice)] }
                    : {},
                  maxPrice
                    ? { $lte: ["$$p.pricing.sellingPrice", Number(maxPrice)] }
                    : {},
                ],
              },
            },
          },
        },
      },

      // category wise product count
      {
        $addFields: {
          categories: {
            $map: {
              input: { $setUnion: ["$products.category.name"] },
              as: "cat",
              in: {
                name: "$$cat",
                productCount: {
                  $size: {
                    $filter: {
                      input: "$products",
                      cond: { $eq: ["$$this.category.name", "$$cat"] },
                    },
                  },
                },
              },
            },
          },
        },
      },

      // averageRating & numReviews calculate
      {
        $addFields: {
          averageRating: {
            $cond: [
              { $gt: [{ $size: "$reviews" }, 0] },
              { $avg: "$reviews.rating" },
              0,
            ],
          },
          numReviews: { $size: "$reviews" },
        },
      },

      // distance calculation if user coordinates provided
      ...(userLat && userLng
        ? [
            {
              $addFields: {
                distance: {
                  $let: {
                    vars: {
                      lat1: { $toRadians: Number(userLat) },
                      lng1: { $toRadians: Number(userLng) },
                      lat2: {
                        $toRadians: {
                          $arrayElemAt: ["$location.coordinates", 1],
                        },
                      },
                      lng2: {
                        $toRadians: {
                          $arrayElemAt: ["$location.coordinates", 0],
                        },
                      },
                    },
                    in: {
                      $multiply: [
                        6371, // Earth's radius in km
                        {
                          $acos: {
                            $min: [
                              1,
                              {
                                $add: [
                                  {
                                    $multiply: [
                                      { $sin: "$$lat1" },
                                      { $sin: "$$lat2" },
                                    ],
                                  },
                                  {
                                    $multiply: [
                                      { $cos: "$$lat1" },
                                      { $cos: "$$lat2" },
                                      {
                                        $cos: {
                                          $subtract: ["$$lng2", "$$lng1"],
                                        },
                                      },
                                    ],
                                  },
                                ],
                              },
                            ],
                          },
                        },
                      ],
                    },
                  },
                },
              },
            },
          ]
        : []),

      // hide raw products
      { $project: { products: 0, reviews: 0 } },

      // pagination
      { $skip: (Number(page) - 1) * Number(limit) },
      { $limit: Number(limit) },
    ]);

    const totalStores = await AddStore.countDocuments(storeMatch);

    res.status(200).json({
      totalStores,
      currentPage: Number(page),
      totalPages: Math.ceil(totalStores / limit),
      stores,
    });
  } catch (error) {
    console.error("Error fetching all stores:", error);
    res.status(500).json({ error: "Failed to fetch stores." });
  }
};

export const getStoreDetails = async (req, res) => {
  try {
    const { storeId } = req.params;

    const store = await AddStore.findById(storeId)
      .populate("vendorId", "name email phone")
      .populate("reviews.userId", "name email profilePicture")
      .populate("wishlist", "name email");

    if (!store) {
      return res.status(404).json({ message: "Store not found" });
    }

    const products = await Product.find({ storeId })
      .populate("userId", "name email")
      .populate("vendorId", "name email")
      .populate("mainCategory.id", "name")
      .populate("category.id", "name")
      .populate("subCategory.id", "name")
      .populate("brand.id", "name")
      .populate("unit.id", "name");

    return res.json({
      storeDetails: {
        _id: store._id,
        storeName: store.storeName,
        storeAddress: store.storeAddress,
        storeOwner: store.storeOwner,
        storeEmail: store.storeEmail,
        registrationNumber: store.registrationNumber,
        vendorId: store.vendorId,
        isVerified: store.isVerified,
        contactNumber: store.contactNumber,
        storeProfileImage: store.storeProfileImage,
        storeImages: store.storeImages,
        documents: store.documents,
        timings: store.timings,
        consultationFee: store.consultationFee,
        reviews: store.reviews,
        averageRating: store.averageRating,
        numReviews: store.numReviews,
        location: store.location,
        wishlist: store.wishlist,
        createdAt: store.createdAt,
        updatedAt: store.updatedAt,
      },
      totalProducts: products.length,
      products: products,
    });
  } catch (error) {
    console.error("Error fetching full store details:", error);
    res.status(500).json({ message: "Server error", error: error.message });
  }
};

export const getProductsByStoreId = async (req, res) => {
  try {
    const { storeId } = req.query;

    if (!storeId) {
      return res.status(400).json({ error: "Store ID is required" });
    }

    // Validate ObjectId
    if (!mongoose.Types.ObjectId.isValid(storeId)) {
      return res.status(400).json({ error: "Invalid Store ID format" });
    }

    const objectId = new mongoose.Types.ObjectId(storeId);

    // Fetch products
    const products = await Product.find({ storeId: objectId });

    // Fetch store details
    const store = await AddStore.findById(objectId);

    if (!store) {
      return res.status(404).json({ error: "Store not found" });
    }

    res.status(200).json({
      store,
      products,
    });
  } catch (error) {
    console.error("Error fetching store and products:", error);
    res.status(500).json({ error: "Failed to fetch store or products" });
  }
};

// wishlist
export const getWishlist = async (req, res) => {
  try {
    const wishlist = await Wishlist.findOne({ userId: req.user.id }).populate(
      "products"
    );
    if (!wishlist)
      return res.status(404).json({ message: "Wishlist not found" });
    res.json(wishlist);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

export const addProductWishlist = async (req, res) => {
  console.log(req.user);

  const userId = req.user.id;
  const { productId } = req.body;
  if (!productId)
    return res.status(400).json({ message: "Product ID is required" });

  try {
    let wishlist = await Wishlist.findOne({ userId: userId });
    if (!wishlist) {
      wishlist = new Wishlist({ userId: userId, products: [productId] });
    } else if (!wishlist.products.includes(productId)) {
      wishlist.products.push(productId);
    } else {
      return res.status(400).json({ message: "Product already in wishlist" });
    }
    await wishlist.save();
    res.json(wishlist);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

export const removeProductFromWishlist = async (req, res) => {
  const { productId } = req.body;
  if (!productId)
    return res.status(400).json({ message: "Product ID is required" });

  try {
    const wishlist = await Wishlist.findOne({ userId: req.user.id });
    if (!wishlist)
      return res.status(404).json({ message: "Wishlist not found" });

    wishlist.products = wishlist.products.filter(
      (pid) => pid.toString() !== productId
    );
    await wishlist.save();
    res.json(wishlist);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};
// feature product
export const featuredProducts = async (req, res) => {
  try {
    const featuredProducts = await Product.find({ isFeatured: true });
    res.status(200).json({ featuredProduct: featuredProducts });
  } catch (error) {
    console.error("Error fetching featured products:", error.message);
    res.status(500).json({ message: "Server error" });
  }
};

export const hotSellingProducts = async (req, res) => {
  try {
    const fetchHotSelling = await Product.find({ isHotSelling: true });
    res.status(200).json({ hotSelling: fetchHotSelling });
  } catch (error) {
    console.error("error while fetching hot selling products:", error.message);
    res.status(500).json({ message: "Server error" });
  }
};

// Nearby products
export const nearbyProducts = async (req, res) => {
  try {
    const { userId } = req.params; // 👈 yaha change

    if (!userId) {
      return res.status(400).json({ message: "userId is required" });
    }

    const user = await User.findById(userId);
    if (!user || !user.location || !user.location.coordinates.length) {
      return res.status(404).json({ message: "User location not found" });
    }

    const [lng, lat] = user.location.coordinates;

    const products = await Product.find({
      location: {
        $near: {
          $geometry: { type: "Point", coordinates: [lng, lat] },
          $maxDistance: 5000,
        },
      },
    });

    res.status(200).json({
      nearbyProducts: products,
      totalCount: products.length,
    });
  } catch (error) {
    console.error("Error while fetching nearby products:", error.message);
    res.status(500).json({ message: "Server error" });
  }
};

function haversineDistance(lat1, lon1, lat2, lon2) {
  const R = 6371; // Radius of earth in KM
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) ** 2;
  return R * (2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)));
}

export const nearbyStores = async (req, res) => {
  try {
    const { userId, partnerId } = req.params;
    let lat, lng;

    if (!userId && !partnerId) {
      return res
        .status(400)
        .json({ success: false, message: "userId or partnerId is required" });
    }

    // 🔹 If User
    if (userId) {
      const user = await User.findById(userId);
      if (!user || !user.location || !user.location.coordinates?.length) {
        return res
          .status(404)
          .json({ success: false, message: "User location not found" });
      }
      [lng, lat] = user.location.coordinates;
    }

    // 🔹 If Partner
    if (partnerId) {
      const partner = await Partner.findById(partnerId);
      if (!partner) {
        return res
          .status(404)
          .json({ success: false, message: "Partner not found" });
      }

      // ✅ Priority: Partner main location → vendor store → doctor clinic → vet clinic
      if (partner.location?.coordinates?.length) {
        [lng, lat] = partner.location.coordinates;
      } else if (
        partner.vendor?.store?.location?.latitude &&
        partner.vendor?.store?.location?.longitude
      ) {
        lat = partner.vendor.store.location.latitude;
        lng = partner.vendor.store.location.longitude;
      } else if (
        partner.doctor?.doctorClinic?.location?.doctorClinicLatitude &&
        partner.doctor?.doctorClinic?.location?.doctorClinicLongitude
      ) {
        lat = partner.doctor.doctorClinic.location.doctorClinicLatitude;
        lng = partner.doctor.doctorClinic.location.doctorClinicLongitude;
      } else if (
        partner.veterinary?.veterinaryClinic?.location?.latitude &&
        partner.veterinary?.veterinaryClinic?.location?.longitude
      ) {
        lat = partner.veterinary.veterinaryClinic.location.latitude;
        lng = partner.veterinary.veterinaryClinic.location.longitude;
      } else {
        return res
          .status(404)
          .json({ success: false, message: "Partner location not found" });
      }
    }

    // 🔹 Find Stores within 5 KM
    const stores = await AddStore.find({
      location: {
        $near: {
          $geometry: { type: "Point", coordinates: [lng, lat] },
          $maxDistance: 5000,
        },
      },
    }).populate("reviews.userId", "name email");

    // 🔹 Add avg rating + distance
    const formattedStores = stores.map((store) => {
      let avgRating = 0;
      if (store.reviews?.length > 0) {
        const total = store.reviews.reduce(
          (sum, r) => sum + (r.rating || 0),
          0
        );
        avgRating = (total / store.reviews.length).toFixed(1);
      }

      const [storeLng, storeLat] = store.location.coordinates;
      const distance = haversineDistance(lat, lng, storeLat, storeLng);

      return {
        ...store.toObject(),
        averageRating: avgRating,
        totalReviews: store.reviews?.length || 0,
        distance: Number(distance.toFixed(2)),
      };
    });

    res.status(200).json({
      success: true,
      message: "Nearby stores fetched successfully",
      count: formattedStores.length,
      stores: formattedStores,
    });
  } catch (error) {
    console.error("Error while fetching nearby stores:", error.message);
    res.status(500).json({ success: false, message: "Server error" });
  }
};

// export const nearbyStores = async (req, res) => {
//   try {
//     const { userId } = req.params;

//     if (!userId) {
//       return res.status(400).json({ success: false, message: "userId is required" });
//     }

//     // 🔹 Get User Location
//     const user = await User.findById(userId);
//     if (!user || !user.location || !user.location.coordinates?.length) {
//       return res.status(404).json({ success: false, message: "User location not found" });
//     }

//     const [userLng, userLat] = user.location.coordinates; // GeoJSON format

//     // 🔹 Find Stores within 5 KM
//     const stores = await AddStore.find({
//       location: {
//         $near: {
//           $geometry: { type: "Point", coordinates: [userLng, userLat] },
//           $maxDistance: 5000, // 5 km
//         },
//       },
//     }).populate("reviews.userId", "name email");

//     // 🔹 Add avg rating + distance
//     const formattedStores = stores.map((store) => {
//       // ⭐ Calculate Average Rating
//       let avgRating = 0;
//       if (store.reviews?.length > 0) {
//         const total = store.reviews.reduce((sum, r) => sum + (r.rating || 0), 0);
//         avgRating = (total / store.reviews.length).toFixed(1);
//       }

//       // 📍 Calculate Distance (Haversine formula)
//       const [storeLng, storeLat] = store.location.coordinates;
//       const distance = haversineDistance(userLat, userLng, storeLat, storeLng);

//       return {
//         ...store.toObject(),
//         averageRating: avgRating,
//         totalReviews: store.reviews?.length || 0,
//         distance: Number(distance.toFixed(2)), // in KM
//       };
//     });

//     res.status(200).json({
//       success: true,
//       message: "Nearby stores fetched successfully",
//       count: formattedStores.length,
//       stores: formattedStores,
//     });
//   } catch (error) {
//     console.error("Error while fetching nearby stores:", error.message);
//     res.status(500).json({ success: false, message: "Server error" });
//   }
// };

export const getAllBanners = async (req, res) => {
  try {
    const banners = await Banner.find().sort({ orderIndex: 1 });
    res.json(banners);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

//blog
export const getBlogByID = async (req, res) => {
  try {
    const blog = await Blog.findById(req.params.id)
      .populate("likes", "name")
      .populate("comments.user", "name");

    if (!blog) {
      return res
        .status(404)
        .json({ success: false, message: "Blog not found" });
    }

    // Related blogs: only send title, blogImage, createdAt
    const relatedBlogs = await Blog.find({
      _id: { $ne: blog._id },
      $or: [{ category: blog.category }, { tags: { $in: blog.tags } }],
    })
      .limit(4)
      .sort({ createdAt: -1 })
      .select("title blogImage createdAt"); // 👈 Include only required fields

    res.status(200).json({
      success: true,
      blog,
      relatedBlogs,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const getLatestBlogs = async (req, res) => {
  try {
    const blogs = await Blog.find({ status: true })
      .sort({ createdAt: -1 })
      .limit(3)
      .select("title blogImage createdAt description category");

    const trimmedBlogs = blogs.map((blog) => ({
      _id: blog._id,
      title: blog.title,
      blogImage: blog.blogImage,
      category: blog.category,
      createdAt: blog.createdAt,
      shortDescription:
        blog.description
          ?.replace(/(<([^>]+)>)/gi, "") // remove HTML tags
          ?.slice(0, 150) + "...",
    }));

    res.status(200).json({
      success: true,
      blogs: trimmedBlogs,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

export const likeOnBlog = async (req, res) => {
  try {
    const { id: blogId } = req.params;
    const { userId } = req.body;

    // Validate blogId
    if (!mongoose.Types.ObjectId.isValid(blogId)) {
      return res
        .status(400)
        .json({ success: false, message: "Invalid Blog ID" });
    }

    // Validate userId
    if (!mongoose.Types.ObjectId.isValid(userId)) {
      return res
        .status(400)
        .json({ success: false, message: "Invalid userId" });
    }

    const blog = await Blog.findById(blogId);
    if (!blog) {
      return res
        .status(404)
        .json({ success: false, message: "Blog not found" });
    }

    // Check if user already liked
    const alreadyLiked = blog.likes.includes(userId);

    if (alreadyLiked) {
      // Unlike -> remove userId
      blog.likes = blog.likes.filter(
        (id) => id.toString() !== userId.toString()
      );
    } else {
      // Like -> push userId
      blog.likes.push(userId);
    }

    await blog.save();

    return res.status(200).json({
      success: true,
      message: alreadyLiked
        ? "Blog unliked successfully"
        : "Blog liked successfully",
      totalLikes: blog.likes.length,
      likes: blog.likes,
    });
  } catch (error) {
    console.error("Error in likeOnBlog:", error);
    return res.status(500).json({
      success: false,
      message: "Server error",
      error: error.message,
    });
  }
};

export const commentOnBlog = async (req, res) => {
  const { email, comment } = req.body;

  if (!email || !comment) {
    return res
      .status(400)
      .json({ success: false, message: "email and comment are required" });
  }

  try {
    const blog = await Blog.findById(req.params.id);
    if (!blog)
      return res
        .status(404)
        .json({ success: false, message: "Blog not found" });

    const user = await User.findOne({ userEmail: email });
    if (!user)
      return res
        .status(404)
        .json({ success: false, message: "User not found" });

    blog.comments.push({
      user: user._id,
      name: user.name,
      comment,
    });

    await blog.save();

    res
      .status(200)
      .json({ success: true, message: "Comment added successfully", blog });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// Add Address

export const addAddress = async (req, res) => {
  try {
    const {
      firstName,
      lastName,
      phone,
      pincode,
      country,
      address,
      city,
      state,
      landmark,
      email,
      addressType,
    } = req.body;

    // Step 1: Check if user is authenticated
    if (!req.user || !req.user.id) {
      return res.status(404).json({
        success: false,
        message: "User not found or unauthorized",
      });
    }

    // Step 2: Validate required fields and collect missing ones
    const requiredFields = {
      firstName,
      lastName,
      phone,
      pincode,
      country,
      address,
      city,
      state,
      email,
      addressType,
    };

    const missingFields = Object.entries(requiredFields)
      .filter(([key, value]) => !value || value.toString().trim() === "")
      .map(([key]) => key);

    if (missingFields.length > 0) {
      return res.status(400).json({
        success: false,
        message: "Required fields are missing",
        missingFields, // array of missing field names
      });
    }

    // Step 3: Create and save the address
    const newAddress = new Address({
      userId: req.user.id,
      firstName,
      lastName,
      phone,
      pincode,
      country,
      address,
      addressType,
      city,
      state,
      landmark,
      email,
    });

    await newAddress.save();

    res.status(201).json({
      success: true,
      message: "Address added successfully",
      data: newAddress,
    });
  } catch (err) {
    res.status(500).json({
      success: false,
      message: "Server error",
      error: err.message,
    });
  }
};

// Get all addresses for user
export const getUserAddresses = async (req, res) => {
  try {
    const addresses = await Address.find({ userId: req.user.id }).sort({
      isDefault: -1,
      createdAt: -1,
    });
    res.status(200).json({ success: true, address: addresses });
  } catch (err) {
    res
      .status(500)
      .json({ success: false, message: "Server error", error: err.message });
  }
};

export const updateAddress = async (req, res) => {
  try {
    const address = await Address.findOneAndUpdate(
      { _id: req.params.id, userId: req.user.id },
      req.body,
      { new: true }
    );

    if (!address) {
      return res
        .status(404)
        .json({ success: false, message: "Address not found" });
    }

    if (req.body.isDefault) {
      await Address.updateMany(
        { userId: req.user.id, _id: { $ne: address._id } },
        { isDefault: false }
      );
    }

    res
      .status(200)
      .json({ success: true, message: "Address updated", data: address });
  } catch (err) {
    res
      .status(500)
      .json({ success: false, message: "Server error", error: err.message });
  }
};

export const deleteAddress = async (req, res) => {
  try {
    const address = await Address.findOneAndDelete({
      _id: req.params.id,
      userId: req.user.id,
    });

    if (!address) {
      return res
        .status(404)
        .json({ success: false, message: "Address not found" });
    }

    res.status(200).json({ success: true, message: "Address deleted" });
  } catch (err) {
    res
      .status(500)
      .json({ success: false, message: "Server error", error: err.message });
  }
};

export const setDefaultAddress = async (req, res) => {
  try {
    const { id } = req.params;

    await Address.updateMany({ userId: req.user.id }, { isDefault: false });
    const updated = await Address.findOneAndUpdate(
      { _id: id, userId: req.user.id },
      { isDefault: true },
      { new: true }
    );

    if (!updated) {
      return res
        .status(404)
        .json({ success: false, message: "Address not found" });
    }

    res
      .status(200)
      .json({ success: true, message: "Default address set", data: updated });
  } catch (err) {
    res
      .status(500)
      .json({ success: false, message: "Server error", error: err.message });
  }
};




// Place Order API
export const placeOrder = async (req, res) => {
  try {
    const {
      address,
      paymentMode,
      products,
      couponCode,
      discountAmount = 0,    // coupon discount
      giftCardAmount = 0,    // gift card discount
      giftCardCode = null
    } = req.body;

    // Validate required fields
    if (!address || !paymentMode || !products || products.length === 0) {
      return res.status(400).json({
        success: false,
        message: "Missing required fields"
      });
    }

    // Validate payment mode
    if (!["Cash on Delivery", "Online", "UPI", "Card", "NetBanking"].includes(paymentMode)) {
      return res.status(400).json({
        success: false,
        message: "Invalid payment mode"
      });
    }

    let totalAmount = 0;
    const orderItems = [];

    // Process each product
    for (const item of products) {
      const { productId, quantity } = item;
      const product = await Product.findById(productId);
      if (!product) {
        return res.status(404).json({
          success: false,
          message: `Product not found: ${productId}`
        });
      }

      if (product.productType === "variable") {
        return res.status(400).json({
          success: false,
          message: "Variable products not supported"
        });
      }

      if (product.stock.quantity < quantity) {
        return res.status(400).json({
          success: false,
          message: `Insufficient stock for: ${product.productName}`
        });
      }

      const price = product.pricing?.sellingPrice || 0;
      const productDiscount = item.discount || 0;
      const finalPrice = price - productDiscount;

      totalAmount += price * quantity;

      orderItems.push({
        productId: product._id,
        productName: product.productName,
        quantity,
        price,
        discount: productDiscount,
        finalPrice,
        vendorId: product.userId,
      });

      // Update product stock
      await Product.updateOne(
        { _id: productId },
        { $inc: { "stock.quantity": -quantity, totalSold: quantity } }
      );
    }

    // Total discount = coupon + gift card
    const totalDiscount = discountAmount + giftCardAmount;
    const finalAmount = Math.max(0, totalAmount - totalDiscount);

    // Create and save order
    const newOrder = new Order({
      userId: req.user.id,
      products: orderItems,
      address,
      paymentMode,
      paymentStatus: paymentMode === "Cash on Delivery" ? "Pending" : "Paid",
      totalAmount,
      discountAmount: totalDiscount,
      finalAmount,
      couponCode: couponCode || null,
      giftCardAmount,
      giftCardCode: giftCardCode?.trim() || null, // remove extra spaces or tabs
    });

    await newOrder.save();

    // Send response
    res.status(201).json({
      success: true,
      message: "Order placed successfully",
      orderId: newOrder._id,
      order: newOrder,
    });

  } catch (error) {
    console.error("Order error:", error);
    res.status(500).json({
      success: false,
      message: "Checkout failed",
      error: error.message,
    });
  }
};



// export const placeOrder = async (req, res) => {
//   try {
//     const {
//       address,
//       paymentMode,
//       products,
//       couponCode,
//       discountAmount = 0,
//     } = req.body;

//     if (!address || !paymentMode || !products || products.length === 0) {
//       return res
//         .status(400)
//         .json({ success: false, message: "Missing required fields" });
//     }

//     if (
//       !["Cash on Delivery", "Online", "UPI", "Card", "NetBanking"].includes(
//         paymentMode
//       )
//     ) {
//       return res
//         .status(400)
//         .json({ success: false, message: "Invalid payment mode" });
//     }

//     let totalAmount = 0;
//     const orderItems = [];

//     for (const item of products) {
//       const { productId, quantity } = item;
//       const product = await Product.findById(productId);
//       if (!product)
//         return res
//           .status(404)
//           .json({ success: false, message: `Product not found: ${productId}` });

//       if (product.productType === "variable")
//         return res
//           .status(400)
//           .json({ success: false, message: "Variable products not supported" });
//       if (product.stock.quantity < quantity)
//         return res
//           .status(400)
//           .json({
//             success: false,
//             message: `Insufficient stock for: ${product.productName}`,
//           });

//       const price = product.pricing?.sellingPrice || 0;
//       const productDiscount = item.discount || 0; // optional per-product discount
//       const finalPrice = price - productDiscount;

//       totalAmount += price * quantity;

//       orderItems.push({
//         productId: product._id,
//         productName: product.productName,
//         quantity,
//         price,
//         discount: productDiscount,
//         finalPrice,
//         vendorId: product.userId,
//       });

//       // Update stock
//       await Product.updateOne(
//         { _id: productId },
//         { $inc: { "stock.quantity": -quantity, totalSold: quantity } }
//       );
//     }

//     const finalAmount = totalAmount - discountAmount;

//     const newOrder = new Order({
//       userId: req.user.id,
//       products: orderItems,
//       address,
//       paymentMode,
//       paymentStatus: paymentMode === "Cash on Delivery" ? "Pending" : "Paid",
//       totalAmount,
//       discountAmount,
//       finalAmount,
//       couponCode: couponCode || null,
//     });

//     await newOrder.save();

//     res.status(201).json({
//       success: true,
//       message: "Order placed successfully",
//       orderId: newOrder._id,
//       order: newOrder,
//     });
//   } catch (error) {
//     console.error("Order error:", error);
//     res
//       .status(500)
//       .json({
//         success: false,
//         message: "Checkout failed",
//         error: error.message,
//       });
//   }
// };


export const cancelOrder = async (req, res) => {
  try {
    const { orderId, reason } = req.body;

    const order = await Order.findById(orderId);
    if (!order) {
      return res
        .status(404)
        .json({ success: false, message: "Order not found" });
    }

    if (order.orderStatus === "Cancelled") {
      return res
        .status(400)
        .json({ success: false, message: "Already cancelled" });
    }

    if (
      order.orderStatus === "Delivered" ||
      order.orderStatus === "Completed" ||
      order.orderStatus === "OutForDelivery"
    ) {
      return res.status(400).json({
        success: false,
        message: `Order already ${order.orderStatus}, cannot be cancelled`,
      });
    }

    // ✅ Cancel allowed
    order.orderStatus = "Cancelled";
    order.cancellationReason = reason || "User cancelled";
    await order.save();

    res.json({ success: true, message: "Order cancelled successfully" });
  } catch (error) {
    console.error(error);
    res
      .status(500)
      .json({ success: false, message: "Server error", error: error.message });
  }
};

// Return Order API
export const requestReturn = async (req, res) => {
  try {
    const { orderId, reason } = req.body;

    // 1. Find order
    const order = await Order.findById(orderId);
    if (!order) {
      return res
        .status(404)
        .json({ success: false, message: "Order not found" });
    }

    // 2. Already cancelled?
    if (order.orderStatus === "Cancelled") {
      return res
        .status(400)
        .json({
          success: false,
          message: "Cancelled order cannot be returned",
        });
    }

    // 3. Already returned?
    if (order.orderStatus === "Returned") {
      return res
        .status(400)
        .json({ success: false, message: "Order already returned" });
    }

    // ✅ 4. Allow only Delivered or Completed
    if (
      order.orderStatus !== "Delivered" &&
      order.orderStatus !== "Completed"
    ) {
      return res.status(400).json({
        success: false,
        message: "Only delivered orders can be returned",
      });
    }

    // 5. Update order
    order.orderStatus = "Returned";
    order.returnReason = reason || "User returned the order";
    order.returnDate = new Date();

    await order.save();

    res.json({ success: true, message: "Order returned successfully", order });
  } catch (error) {
    console.error("Return order error:", error);
    res.status(500).json({ success: false, message: "Internal server error" });
  }
};

export const generateInvoice = async (req, res) => {
  const { orderId } = req.params;
  const order = await Order.findById(orderId).populate("products.productId");

  const doc = new PDFDocument();
  const filename = `invoice-${orderId}.pdf`;

  res.setHeader("Content-Disposition", `attachment; filename=${filename}`);
  res.setHeader("Content-Type", "application/pdf");

  doc.pipe(res);
  doc.fontSize(20).text("Invoice", { align: "center" });
  doc.moveDown();

  doc.fontSize(14).text(`Order ID: ${order._id}`);
  doc.text(`User ID: ${order.userId}`);
  doc.text(`Payment Mode: ${order.paymentMode}`);
  doc.text(`Status: ${order.status}`);
  doc.moveDown();

  doc.text("Products:");
  order.products.forEach((p) => {
    doc.text(`- ${p.productName} (${p.quantity} x ₹${p.price})`);
    if (p.variant) {
      doc.text(`   Variant: ${p.variant.attribute}: ${p.variant.value}`);
    }
  });

  doc.moveDown().text(`Total Amount: ₹${order.totalAmount}`);
  doc.end();
};

export const updateTracking = async (req, res) => {
  const { orderId, carrier, trackingNumber, status } = req.body;

  const order = await Order.findById(orderId);
  if (!order)
    return res.status(404).json({ success: false, message: "Order not found" });

  order.tracking = {
    carrier,
    trackingNumber,
    status,
    updatedAt: new Date(),
  };
  order.status = status === "Delivered" ? "Delivered" : order.status;
  await order.save();

  res.json({
    success: true,
    message: "Tracking updated",
    tracking: order.tracking,
  });
};

export const getOrderList = async (req, res) => {
  try {
    const { page = 1, limit = 10, status } = req.query;

    const filter = { userId: req.user.id }; // ✅ सिर्फ उस user के orders
    if (status) {
      filter.orderStatus = status; // e.g., ?status=Delivered
    }

    const skip = (page - 1) * limit;

    const orders = await Order.find(filter)
      .populate(
        "products.productId",
        "productName productImages pricing brand category subCategory"
      )
      .populate("userId", "name email phone") // user info
      .sort({ createdAt: -1 }) // latest orders first
      .skip(skip)
      .limit(parseInt(limit));

    const total = await Order.countDocuments(filter);

    res.json({
      success: true,
      total,
      page: Number(page),
      pages: Math.ceil(total / limit),
      orders,
    });
  } catch (err) {
    console.error("Error fetching orders:", err);
    res.status(500).json({
      success: false,
      message: "Failed to fetch orders",
      error: err.message,
    });
  }
};

export const getUserReturnOrders = async (req, res) => {
  try {
    const { userId } = req.params;

    // Find all returned orders for this user
    const returnOrders = await Order.find({
      userId,
      orderStatus: "Returned", // sirf returned wale orders
    })
      .populate(
        "products.productId",
        "productName productImages pricing.sellingPrice brand.name"
      )
      .sort({ createdAt: -1 }); // latest first

    if (!returnOrders.length) {
      return res.status(404).json({
        success: false,
        message: "No returned orders found for this user",
      });
    }

    res.status(200).json({
      success: true,
      count: returnOrders.length,
      returnOrders,
    });
  } catch (error) {
    console.error("Error fetching return orders:", error);
    res.status(500).json({
      success: false,
      message: "Server error",
    });
  }
};

// Rating

export const addRating = async (req, res) => {
  try {
    const { productId } = req.params;
    const { rating, comment } = req.body;
    const userId = req.user?.id;

    // ✅ Validation
    if (!rating) {
      return res.status(400).json({
        success: false,
        message: "Rating field is required",
      });
    }

    if (rating < 1 || rating > 5) {
      return res.status(400).json({
        success: false,
        message: "Rating must be between 1 and 5",
      });
    }

    if (!comment) {
      return res.status(400).json({
        success: false,
        message: "Comment field is required",
      });
    }

    // ✅ Check if product exists
    const product = await Product.findById(productId);
    if (!product) {
      return res.status(404).json({
        success: false,
        message: "Product not found",
      });
    }

    // ✅ Add or update rating
    const newRating = await Rating.findOneAndUpdate(
      { productId, userId },
      { rating, comment },
      { new: true, upsert: true, setDefaultsOnInsert: true }
    );

    // ✅ Recalculate average rating
    const ratings = await Rating.find({ productId });
    const avg =
      Math.round(
        (ratings.reduce((acc, r) => acc + r.rating, 0) / ratings.length) * 10
      ) / 10; // Rounded to 1 decimal

    // ✅ Update product summary fields
    await Product.findByIdAndUpdate(
      productId,
      {
        averageRating: avg,
        numReviews: ratings.length,
      },
      { new: true, runValidators: false }
    );

    // ✅ Optional: Populate user details for frontend
    const populatedRating = await newRating.populate("userId", "name email");

    // ✅ Response
    res.status(200).json({
      success: true,
      message: "Rating saved successfully",
      averageRating: avg,
      numReviews: ratings.length,
      rating: populatedRating,
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({
      success: false,
      message: err.message || "Internal Server Error",
    });
  }
};

// store rating

export const addStoreRating = async (req, res) => {
  try {
    const { storeId } = req.params;
    const { rating, comment } = req.body;
    const userId = req.user?.id;

    // ✅ Validation
    if (!rating) {
      return res.status(400).json({
        success: false,
        message: "Rating field is required",
      });
    }

    if (rating < 1 || rating > 5) {
      return res.status(400).json({
        success: false,
        message: "Rating must be between 1 and 5",
      });
    }

    if (!comment) {
      return res.status(400).json({
        success: false,
        message: "Comment field is required",
      });
    }

    // ✅ Check if store exists
    const store = await AddStore.findById(storeId);
    if (!store) {
      return res.status(404).json({
        success: false,
        message: "Store not found",
      });
    }

    // ✅ Check if user already rated this store
    const existingReview = store.reviews.find(
      (r) => r.userId.toString() === userId
    );

    if (existingReview) {
      // Update existing review
      existingReview.rating = rating;
      existingReview.comment = comment;
      existingReview.createdAt = Date.now();
    } else {
      // Add new review
      store.reviews.push({
        userId,
        rating,
        comment,
      });
    }

    // ✅ Recalculate average rating
    store.numReviews = store.reviews.length;
    store.averageRating =
      store.reviews.reduce((acc, r) => acc + r.rating, 0) /
      store.reviews.length;

    // ✅ Save updated store
    await store.save();

    res.status(200).json({
      success: true,
      message: "Store rating saved successfully",
      averageRating: store.averageRating,
      numReviews: store.numReviews,
      reviews: store.reviews,
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({
      success: false,
      message: err.message || "Internal Server Error",
    });
  }
};

export const getProductRatings = async (req, res) => {
  try {
    const { productId } = req.params;

    const ratings = await Rating.find({ productId }).populate(
      "userId",
      "name profileImage"
    );

    const avg =
      ratings.reduce((acc, r) => acc + r.rating, 0) / (ratings.length || 1);

    res.status(200).json({
      success: true,
      averageRating: Number(avg.toFixed(1)),
      numReviews: ratings.length,
      ratings,
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// redeem code

export const redeemCode = async (req, res) => {
  try {
    const { code } = req.body;

    if (!code) {
      return res.status(400).json({
        success: false,
        message: "Code is required",
        errorCode: 400,
        required: ["code"],
      });
    }

    const redeem = await RedeemCode.findOne({ code });

    if (!redeem) {
      return res.status(404).json({
        success: false,
        message: "Invalid code",
        errorCode: 404,
        required: ["code"],
      });
    }

    if (redeem.isUsed) {
      return res.status(400).json({
        success: false,
        message: "Code already used",
        errorCode: 400,
        required: ["code"],
      });
    }

    if (redeem.expiresAt && redeem.expiresAt < new Date()) {
      return res.status(400).json({
        success: false,
        message: "Code expired",
        errorCode: 400,
        required: ["code"],
      });
    }

    redeem.isUsed = true;
    await redeem.save();

    res.json({
      success: true,
      message: "Code redeemed successfully",
      data: {
        code: redeem.code,
        discount: redeem.discount,
        isUsed: redeem.isUsed,
        createdAt: redeem.createdAt,
        expiresAt: redeem.expiresAt,
      },
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({
      success: false,
      message: "Server error",
      errorCode: 500,
    });
  }
};

export const redeemCoupon = async (req, res) => {
  try {
    const { code, userId } = req.body;

    if (!code || !userId) {
      return res.status(400).json({
        success: false,
        message: "Required fields missing",
        required: ["code", "userId"],
      });
    }

    const coupon = await Coupon.findOne({ code });

    if (!coupon)
      return res
        .status(404)
        .json({
          success: false,
          message: "Invalid coupon code",
          required: ["code"],
        });
    if (!coupon.isActive)
      return res
        .status(400)
        .json({
          success: false,
          message: "Coupon is inactive",
          required: ["code"],
        });
    if (coupon.expiresAt < new Date())
      return res
        .status(400)
        .json({
          success: false,
          message: "Coupon expired",
          required: ["code"],
        });
    if (coupon.usersUsed.includes(userId))
      return res
        .status(400)
        .json({
          success: false,
          message: "Coupon already used by this user",
          required: ["userId"],
        });
    if (coupon.usedCount >= coupon.maxUsage)
      return res
        .status(400)
        .json({
          success: false,
          message: "Coupon usage limit reached",
          required: ["code"],
        });

    coupon.usedCount += 1;
    coupon.usersUsed.push(userId);
    await coupon.save();

    res.json({
      success: true,
      message: "Coupon redeemed successfully",
      data: {
        code: coupon.code,
        discountType: coupon.discountType,
        discountValue: coupon.discountValue,
      },
    });
  } catch (err) {
    console.error(err);
    res
      .status(500)
      .json({ success: false, message: "Server error", errorCode: 500 });
  }
};

// apply coupon

export const applyCoupon = async (req, res) => {
  try {
    const { couponCode, userId, cartTotal } = req.body;

    if (!couponCode || !userId || cartTotal == null) {
      return res
        .status(400)
        .json({
          success: false,
          message: "couponCode ,userId,cartTotal are  required",
        });
    }

    // Find coupon
    const coupon = await Coupon.findOne({ code: couponCode, status: true });
    if (!coupon) {
      return res
        .status(404)
        .json({ success: false, message: "Invalid coupon code" });
    }

    const now = new Date();

    // Check expiry
    if (coupon.expiresAt < now) {
      return res
        .status(400)
        .json({ success: false, message: "Coupon has expired" });
    }

    // Check min purchase
    if (cartTotal < coupon.minPurchase) {
      return res
        .status(400)
        .json({
          success: false,
          message: `Minimum purchase ₹${coupon.minPurchase} required`,
        });
    }

    // Check max usage
    if (coupon.usedCount >= coupon.maxUsage) {
      return res
        .status(400)
        .json({ success: false, message: "Coupon usage limit reached" });
    }

    // Check per user limit
    if (coupon.usersUsed.includes(userId) && coupon.perUserLimit <= 1) {
      return res
        .status(400)
        .json({ success: false, message: "You have already used this coupon" });
    }

    // Calculate discount
    let discountAmount = 0;
    if (coupon.discountType === "percentage") {
      discountAmount = (cartTotal * coupon.discountValue) / 100;
      if (
        coupon.maxDiscountValue > 0 &&
        discountAmount > coupon.maxDiscountValue
      ) {
        discountAmount = coupon.maxDiscountValue;
      }
    } else {
      discountAmount = coupon.discountValue;
    }

    const discountedTotal = cartTotal - discountAmount;

    // Update coupon usage
    if (!coupon.usersUsed.includes(userId)) {
      coupon.usersUsed.push(userId);
    }
    coupon.usedCount += 1;
    await coupon.save();

    return res.status(200).json({
      success: true,
      message: "Coupon applied successfully",
      discountAmount,
      discountedTotal,
    });
  } catch (error) {
    console.error("Apply coupon error:", error);
    return res.status(500).json({ success: false, message: "Server error" });
  }
};

// apply gift card


export const applyGiftCard = async (req, res) => {
  try {
    const { code, cartTotal } = req.body;

    if (!code || cartTotal == null) {
      return res.status(400).json({
        success: false,
        message: "Gift card code and cart total are required",
      });
    }

    const card = await GiftCard.findOne({ code });

    if (!card) {
      return res.status(400).json({ success: false, message: "Invalid gift card" });
    }

    if (card.status !== "Active") {
      return res.status(400).json({ success: false, message: "Gift card is not active" });
    }

    if (card.expiryDate && new Date(card.expiryDate) < new Date()) {
      return res.status(400).json({ success: false, message: "Gift card has expired" });
    }

    if (card.balance <= 0) {
      return res.status(400).json({ success: false, message: "No balance left in gift card" });
    }

    const discount = Math.min(cartTotal, card.balance);
    const finalTotal = cartTotal - discount;

    return res.json({
      success: true,
      message: "Gift card applied successfully",
      discount,
      finalTotal,
      remainingBalance: card.balance,
    });
  } catch (error) {
    console.error("Apply GiftCard Error:", error);
    return res.status(500).json({
      success: false,
      message: "Internal Server Error",
      error: error.message,
    });
  }
};

export const redeemGiftCard = async (req, res) => {
  try {
    const { code, cartTotal, userId } = req.body;

    if (!code || cartTotal == null) {
      return res.status(400).json({
        success: false,
        message: "Gift card code and cart total are required",
      });
    }

    const card = await GiftCard.findOne({ code });

    if (!card) {
      return res.status(400).json({ success: false, message: "Invalid gift card" });
    }

    if (card.status !== "Active") {
      return res.status(400).json({ success: false, message: "Gift card is not active" });
    }

    if (card.expiryDate && new Date(card.expiryDate) < new Date()) {
      return res.status(400).json({ success: false, message: "Gift card has expired" });
    }

    if (card.balance <= 0) {
      return res.status(400).json({ success: false, message: "No balance left in gift card" });
    }

    const discount = Math.min(cartTotal, card.balance);
    const finalTotal = cartTotal - discount;

    // 🔹 balance deduct
    card.balance -= discount;

    // 🔹 agar balance 0 ho gaya to status update
    if (card.balance === 0) {
      card.status = "Used";
    }

    // 🔹 optional: track kisne use kiya
    if (userId) {
      card.userId = userId;
    }

    await card.save();

    return res.json({
      success: true,
      message: "Gift card redeemed successfully",
      discount,
      finalTotal,
      remainingBalance: card.balance,
    });
  } catch (error) {
    console.error("Redeem GiftCard Error:", error);
    return res.status(500).json({
      success: false,
      message: "Internal Server Error",
      error: error.message,
    });
  }
};


