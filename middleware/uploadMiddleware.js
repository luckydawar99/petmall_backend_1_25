import multer from "multer";
import path from "path";
import fs from "fs";

// Disk storage - files will be saved directly in uploads folder
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const uploadDir = "uploads";
    if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir);
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    const uniqueName = `${Date.now()}-${file.originalname}`;
    cb(null, uniqueName);
  },
});

// File filter - allow only certain types
const fileFilter = (req, file, cb) => {
  const allowedTypes = /jpeg|jpg|png|webp|pdf|doc|docx/;
  const isValidExt = allowedTypes.test(path.extname(file.originalname).toLowerCase());
  const isValidMime = allowedTypes.test(file.mimetype);
  if (isValidExt && isValidMime) cb(null, true);
  else cb(new Error("Invalid file type"), false);
};

// Multer upload setup
const upload = multer({
  storage,
  fileFilter,
  limits: { fileSize: 20 * 1024 * 1024 }, // 20 MB limit
}).fields([
  { name: "mainCategoryImage", maxCount: 1 },
  { name: "CategoryImage", maxCount: 1 },
  { name: "SubCategoryImage", maxCount: 1 },
  { name: "brandImage", maxCount: 1 },
  { name: "productImages", maxCount: 10 },
  { name: "profilePicture", maxCount: 1 },
  { name: "storeLogo", maxCount: 1 },
  { name: "storeBanner", maxCount: 1 },
  { name: "storeImages", maxCount: 5 },
  { name: "storeProfileImage", maxCount: 1 },
  { name: "docDegree", maxCount: 1 },
  { name: "docMedicalRegistractionProof", maxCount: 1 },
  { name: "docExperienceCertificate", maxCount: 1 },
  { name: "vetDegree", maxCount: 1 },
  { name: "vetRegistractionDocument", maxCount: 1 },
  { name: "idProof", maxCount: 1 },
  { name: "documents", maxCount: 10 },
  { name: "registractionDocument", maxCount: 1 },
  { name: "categoryImageVariant", maxCount: 10 },
  { name: "bannerImage", maxCount: 10 },
  { name: "blogImage", maxCount: 10 },
  { name: "blogCommentImage", maxCount: 10 },
  { name: "thumbnail", maxCount: 10 },
]);

// Export only the upload middleware (no compression)
export const uploadFields = [upload];



// import multer from "multer";
// import path from "path";
// import fs from "fs";
// import sharp from "sharp";

// // Store in memory for compression

// const storage = multer.memoryStorage();

// const fileFilter = (req, file, cb) => {
//   const allowedTypes = /jpeg|jpg|png|webp|pdf|doc|docx/;
//   const isValidExt = allowedTypes.test(path.extname(file.originalname).toLowerCase());
//   const isValidMime = allowedTypes.test(file.mimetype);
//   if (isValidExt && isValidMime) cb(null, true);
//   else cb(new Error("Invalid file type"), false);
// };

// const upload = multer({
//   storage,
//   fileFilter,
//   limits: { fileSize: 20 * 1024 * 1024 }, 
// }).fields([
//   { name: "mainCategoryImage", maxCount: 1 },
//   { name: "CategoryImage", maxCount: 1 },
//   { name: "SubCategoryImage", maxCount: 1 },
//   { name: "brandImage", maxCount: 1 },
//   { name: "productImages", maxCount: 10 },
//   { name: "profilePicture", maxCount: 1 },
//   { name: "storeLogo", maxCount: 1 },
//   { name: "storeBanner", maxCount: 1 },
//   { name: "storeImages", maxCount: 5},
//   { name: "storeProfileImage", maxCount: 1 },
//   { name: "docDegree", maxCount: 1 },
//   { name: "docMedicalRegistractionProof", maxCount: 1 },
//   { name: "docExperienceCertificate", maxCount: 1 },
//   { name: "vetDegree", maxCount: 1 },
//   { name: "vetRegistractionDocument", maxCount: 1 },
//   { name: "idProof", maxCount: 1 },
//   { name: "documents", maxCount: 10 },
//   { name: "registractionDocument", maxCount: 1 },
//   { name: "categoryImageVariant", maxCount: 10 },
//   { name: "bannerImage", maxCount: 10 },
//   { name: "blogImage", maxCount: 10 },
//   { name: "blogCommentImage", maxCount: 10 },
//   { name: "thumbnail", maxCount: 10 },
// ]);


// // ⬇️ Sharp compression preserving visual quality and keeping size ~1MB

// const compressImages = async (req, res, next) => {
//   try {
//     const uploadDir = "uploads";
//     if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir);

//     for (const field in req.files) {
//       for (const file of req.files[field]) {
//         const ext = path.extname(file.originalname).toLowerCase();
//         const filename = `${Date.now()}-${file.originalname}`;
//         const outputPath = path.join(uploadDir, filename);

//         if (file.mimetype.startsWith("image/")) {
//           // Use quality-based compression to stay below ~1MB
//           const sharpInstance = sharp(file.buffer).withMetadata();

//           const metadata = await sharpInstance.metadata();
//           let quality = 80;

//           if (metadata.format === "jpeg" || metadata.format === "jpg") {
//             await sharpInstance
//               .jpeg({ quality, mozjpeg: true })
//               .toFile(outputPath);
//           } else if (metadata.format === "png") {
//             await sharpInstance
//               .png({ compressionLevel: 9 })
//               .toFile(outputPath);
//           } else {
//             await sharpInstance.toFile(outputPath); // fallback
//           }
//         } else {
//           // Save docs directly
//           fs.writeFileSync(outputPath, file.buffer);
//         }

//         // Replace buffer with path for DB usage
//         file.path = outputPath.replace(/\\/g, "/");
//       }
//     }

//     next();
//   } catch (err) {
//     console.error("Image compression error:", err);
//     res.status(500).json({ error: "Failed to compress image" });
//   }
// };

// export const uploadFields = [upload, compressImages];
