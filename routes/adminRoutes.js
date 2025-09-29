// routes/categoryRoutes.js
import express from "express";
import {
    addBrand, addCategory, addSubCategory, addUnit, addVariant, approvePartner,
    blockOrUnblockPartner, createBanner, createBlog, createFaq, createMainCategory,
    createTerms, deleteBanner, deleteBlog, deleteBrand, deleteCategory, deleteFaq,
    deleteMainCategory, deleteSubCategory, deleteTerms, deleteUnit, deleteVariant,
    editCategory, editSubCategory, editVariant, featuredProducts, getAllBanners,
    getAllBlogs, getAllBrands, getAllFaqs, getAllMainCategories, getAllPartners,
    getAllProductsForAdmin, getAllSubCategories, getBestSellingProducts, getCategories,
    getPartnerDetails, getProductsByStoreId, getRejectedPartners, getSingleBlog, getTerms,
    getUnits, getUsersByRole, getVariant, getVendorStore, handleFeatureToggle, loginAdmin,
    markHotSellingProduct, privacyPolicy, privacyPolicyUpdate, registerAdmin, rejectPartner,
    updateBanner, updateBannerOrder, updateBlog, updateBrand, updateBrandOrder,
    updateCategoryOrder, updateMainCategory, updateMainCategoryOrder,
    updateSubCategoryOrder, updateUnit, updateUnitOrder, createReel, updateReel
    , getAllReels, getSingleReel, deleteReel, createStore,getAllStores,updateStore,deleteStore,getStoreDetails,
    generateRedeem,
    getAllRedeemCodes,
    createCoupon,
    getCoupons,
    updateCoupon,
    deleteCoupon,
    createGiftCard,
    getGiftCards,
    updateGiftCard,
    deleteGiftCard
} from "../controllers/adminController.js";
import authMiddleware from "../middleware/authMiddleware.js";
import { uploadFields } from "../middleware/uploadMiddleware.js";
// import { getAllMainCategories } from "../controllers/vendorController.js";
const router = express.Router();

router.post("/registerAdmin", registerAdmin)

router.post("/loginAdmin", loginAdmin)

router.get("/getAllPartners", getAllPartners)

router.get("/getRejectedPartners", getRejectedPartners)

router.post("/blockOrUnblockPartner/:id", blockOrUnblockPartner)

router.post("/approvePartner/:partnerId", approvePartner)

router.post("/rejectPartner/:partnerId", rejectPartner)

router.get("/getPartnerDetails/:partnerId", getPartnerDetails)

router.delete("/rejectPartner/:partnerId", rejectPartner)



//categories

router.post("/MainCategories", uploadFields, createMainCategory);

router.post("/updateMainCategories/:id", uploadFields, updateMainCategory);

router.post("/updateMainCategoryOrder", updateMainCategoryOrder);

router.get("/getAllMainCategories", getAllMainCategories);

router.delete('/MainCategories/:id', deleteMainCategory);

router.post("/addCategory", uploadFields, addCategory);

router.post('/updateCategoryOrder', updateCategoryOrder);

router.get("/getCategories", getCategories);


router.delete("/category/:id", deleteCategory);

router.post("/editCategory/:id", uploadFields, editCategory);

router.post('/updateSubCategoryOrder', updateSubCategoryOrder);


router.post("/addSubCategories", addSubCategory);

router.get("/getAllSubCategories", getAllSubCategories);

router.post("/editSubCategory/:id", uploadFields, editSubCategory);

router.delete("/deleteSubCategory/:id", deleteSubCategory);


//brand
router.get("/getBrands", getAllBrands);

router.post("/addBrands", uploadFields, addBrand);

router.post("/updateBrandOrder", updateBrandOrder);

router.put("/UpdateBrands/:id", uploadFields, updateBrand);

router.delete("/deleteBrands/:id", deleteBrand);


//unit
router.post('/addUnits', addUnit);

router.get('/getUnits', getUnits);

router.put('/updateUnits/:id', updateUnit);

router.delete('/deleteUnits/:id', deleteUnit);

router.get("/getUsersByRole", getUsersByRole)

router.post('/updateUnitOrder', updateUnitOrder);


// variant
router.get('/getVariant', getVariant);

router.post('/addVariant', addVariant);

router.post('/editVariant/:id', editVariant);

router.delete('/deleteVariant/:id', deleteVariant);


//BANNER
router.post('/createBanner', uploadFields, createBanner);  // Add banner
router.post('/updateBannerOrder', updateBannerOrder);  // Add banner
router.get('/getAllBanners', getAllBanners);                          // Get all banners
router.put('/updateBanner/:id', uploadFields, updateBanner); // Update
router.delete('/deleteBanner/:id', deleteBanner);                     // Delete


//Blogs
router.post('/createBlog', uploadFields, createBlog);
router.get('/getAllBlogs', getAllBlogs);
router.get('/getSingleBlog/:id', getSingleBlog);
router.put('/updateBlog/:id', uploadFields, updateBlog);
router.delete('/deleteBlog/:id', deleteBlog);

// Reel
router.post('/createReel', uploadFields, createReel);
router.get('/getAllReels', getAllReels);
router.put('/updateReel/:id', uploadFields, updateReel);
router.get('/getSingleReel/:id', getSingleReel);
router.delete('/deleteReel/:id', deleteReel);


router.get("/getAllProductsForAdmin", getAllProductsForAdmin)

router.get("/featuredProducts", featuredProducts)

router.get("/getBestSellingProducts", getBestSellingProducts)

router.patch("/markHotSellingProduct/:productId", markHotSellingProduct)


router.patch("/handleFeatureToggle/:id", handleFeatureToggle)

router.get("/privacyPolicy", privacyPolicy)

router.post("/privacyPolicyUpdate", privacyPolicyUpdate)

// store
router.get("/getVendorStoreById/:id", getVendorStore)
router.put("/updateStore/:storeId",uploadFields, updateStore)
router.delete("/deleteStore/:id", deleteStore)
router.get("/getStoreDetails/:id", getStoreDetails)
router.post("/createStore", uploadFields, createStore)
router.get("/getAllStores",getAllStores)

router.get("/getProductsByStoreId/:storeId", getProductsByStoreId)

// faq

router.get("/faqs", getAllFaqs);

router.post("/faqs", createFaq);

router.delete("/faqs/:id", deleteFaq);

router.get("/terms", getTerms);

router.post("/terms", createTerms);

router.delete("/terms/:id", deleteTerms);

// redeem code
router.post("/generateRedeem",generateRedeem)
router.get("/getAllRedeemCodes",getAllRedeemCodes)
// coupon
router.post("/createCoupon",createCoupon)
router.put("/updateCoupon/:id",updateCoupon)
router.delete("/deleteCoupon/:id", deleteCoupon);

router.get("/getCoupons",getCoupons)
// gift card
router.post("/createGiftCard",createGiftCard)
router.get("/getGiftCards", getGiftCards);
router.put("/updateGiftCard/:cardId", updateGiftCard);
router.delete("/deleteGiftCard/:cardId", deleteGiftCard);
export default router;
