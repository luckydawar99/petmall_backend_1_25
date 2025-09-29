import express from "express";
import {
  registerUser,
  verifyOtp,
  resendOtp,
  // loginUser,
  getUserById,
  updateUser,
  updateDoc,
  deleteDocument,
  getAllDoctors,
  getDoctorDetails,
  createAppointment,
  getAppointmentsByUserId,
  getAppointmentsByDoctorId,
  addToWishlist,
  removeFromWishlist,
  addDoctorReview,
  getDoctorReviews,
  getFilteredDoctors,
  getAllProducts,
  getProductById,
  addToCart,
  getUserCart,
  removeFromCart,
  getCategories,
  placeOrder,
  updateOrderStatus,
  getUserOrdersByStatus,
  getAllStores,
  getProductsByStoreId,
  getUserOrderDetails,
  getOrderDetailsById,
  getWishlist,
  addProductWishlist,
  removeProductFromWishlist,
  registerPartner,
  verifyPartnerOtp,
  resendPartnerotp,
  userLogin,
  moveToSaveForLater,
  moveToCart,
  deleteFromSaveForLater,
  getSavedForLater,
  getAllMainCategories,
  featuredProducts,
  getAllBanners,
  getBlogByID,
  getLatestBlogs,
  commentOnBlog,
  addAddress,
  getUserAddresses,
  updateAddress,
  deleteAddress,
  setDefaultAddress,
  cancelOrder,
  hotSellingProducts,
  likeOnBlog,
  partnerLogin,
  getOrderList,
  requestReturn,
  getUserReturnOrders,
  nearbyProducts,
  nearbyStores,
  getProductsByStore,
  addRating,
  getStoreDetails,
  addStoreRating,
  redeemCode,
  redeemCoupon,
  updateAppointmentStatus,
  applyCoupon,
  applyGiftCard,
  redeemGiftCard
} from "../controllers/userController.js";
import {
  getAllReels,getSingleBlog,getAllBlogs,
  getCoupons
}from "../controllers/adminController.js"
import authMiddleware from "../middleware/authMiddleware.js";
import optionalMiddleware from "../middleware/optionalMiddleware.js";
import { uploadFields } from "../middleware/uploadMiddleware.js";

const router = express.Router();

router.post("/registerPartner", uploadFields, registerPartner);
router.post("/partnerLogin", partnerLogin);
router.post("/verifyPartnerOtp", verifyPartnerOtp);
router.post("/resendPartnerOtp", resendPartnerotp);

router.post("/registerUser", uploadFields, registerUser);
router.post("/userLogin", userLogin);
router.post("/verifyOtp", verifyOtp);
router.post("/resendOtp", resendOtp);
// router.post("/loginUser", loginUser);
router.get("/getUserById", authMiddleware, getUserById);
router.post("/updateUser", uploadFields, authMiddleware, updateUser);
router.post("/updateDoc", uploadFields, authMiddleware, updateDoc);
router.delete("/deleteDocument", uploadFields, authMiddleware, deleteDocument);



router.get("/getAllDoctors", optionalMiddleware, getAllDoctors);
router.get("/getDoctorDetails", getDoctorDetails);
router.post("/createAppointment", authMiddleware, createAppointment);
router.get("/getAppointmentsByUserId", authMiddleware, getAppointmentsByUserId);
router.post("/updateAppointmentStatus", authMiddleware, updateAppointmentStatus);
router.get(
  "/getAppointmentsByDoctorId",
  authMiddleware,
  getAppointmentsByDoctorId
);

router.post("/addToWishlist", authMiddleware, addToWishlist);

router.post("/removeFromWishlist", authMiddleware, removeFromWishlist);

router.post("/addDoctorReview", authMiddleware, addDoctorReview);

router.get("/getDoctorReviews", authMiddleware, getDoctorReviews);

router.get("/getFilteredDoctors", optionalMiddleware, getFilteredDoctors);



router.get("/getAllProducts", getAllProducts);

router.get("/getProductById", getProductById);


router.get("/getCategories", getCategories);

router.get("/getAllMainCategories", getAllMainCategories);

router.get("/featuredProducts", featuredProducts)


router.get("/hotSellingProducts", hotSellingProducts)


router.post("/addToCart", authMiddleware, addToCart);

router.post("/moveToSaveForLater", authMiddleware, moveToSaveForLater);

router.post("/moveToCart", authMiddleware, moveToCart);

router.get("/getSavedForLater", authMiddleware, getSavedForLater);

router.delete("/deleteFromSaveForLater", authMiddleware, deleteFromSaveForLater);

router.get("/getUserCart", authMiddleware, getUserCart)

router.delete("/removeFromCart", authMiddleware, removeFromCart)


// order
router.post("/placeOrder", authMiddleware, placeOrder)

router.post("/updateOrderStatus/:id", authMiddleware, updateOrderStatus);

router.get("/getUserOrdersByStatus", authMiddleware, getUserOrdersByStatus)

router.get('/getUserOrderDetails/:id', authMiddleware, getUserOrderDetails)

router.get("/getAllStores", getAllStores)

router.get("/getProductsByStoreId", getProductsByStoreId)
router.get("/getStoreDetails/:storeId", getStoreDetails)
router.get("/getOrderDetailsById", getOrderDetailsById)
router.get("/orders/list", authMiddleware, getOrderList);   

// get nearby 
router.get("/nearbyProducts/:userId", authMiddleware, nearbyProducts);
router.get("/nearbyStores/user/:userId", nearbyStores);
router.get("/nearbyStores/partner/:partnerId", nearbyStores);



router.get("/getProductsByStore/:storeId", getProductsByStore);

router.get("/getWishlist", authMiddleware, getWishlist)

router.post("/addProductWishlist", authMiddleware, addProductWishlist)

router.delete("/removeProductFromWishlist", authMiddleware, removeProductFromWishlist)

// blog
router.get('/getSingleBlog/:id', getSingleBlog);

router.get('/getAllBlogs', getAllBlogs);

router.post('/likeOnBlog/:id', likeOnBlog);

router.get("/getLatestBlogs", getLatestBlogs)

router.get("/getBlogByID/:id", getBlogByID)

router.post('/commentOnBlog/:id', authMiddleware, commentOnBlog);

// banner
router.get("/getAllBanners", getAllBanners)


// Reel
router.get("/getAllReels", getAllReels)

// address

router.post("/addAddress", authMiddleware, addAddress);

router.get("/getUserAddresses", authMiddleware, getUserAddresses);

router.put("/updateAddress/:id", authMiddleware, updateAddress);

router.delete("/deleteAddress/:id", authMiddleware, deleteAddress);

router.patch("/setDefaultAddress/:id", authMiddleware, setDefaultAddress);

//order
router.post("/placeOrder", authMiddleware, placeOrder);

router.post("/cancelOrder", authMiddleware, cancelOrder);

router.post("/requestReturn", authMiddleware, requestReturn);   
router.get("/getUserReturnOrders/:userId", authMiddleware, getUserReturnOrders);   

// rating
router.post("/addRating/:productId", authMiddleware, addRating);
router.post("/addStoreRating/:storeId", authMiddleware, addStoreRating);

// redeem code 
router.post("/redeemCode",redeemCode)
router.post("/redeemCoupon",redeemCoupon)

// apply coupon 

router.post("/applyCoupon", applyCoupon);
router.post("/getCoupons", getCoupons);

// apply gift

router.post("/applyGiftCard",applyGiftCard)
router.post("/redeemGiftCard",redeemGiftCard)

export default router;
