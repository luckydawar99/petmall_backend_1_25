import mongoose from "mongoose";

const giftCardSchema = new mongoose.Schema({
  code: { type: String, required: true, unique: true }, 
  initialAmount: { type: Number, required: true },      
  balance: { type: Number, required: true },           

  status: {
    type: String,
    enum: ["Active", "Used", "Expired", "Inactive"],   
    default: "Active",
  },

  issueDate: { type: Date, default: Date.now },         
  expiryDate: { type: Date },                            

  userId: { type: mongoose.Schema.Types.ObjectId, ref: "User" },

}, { timestamps: true });  

export default mongoose.model("GiftCard", giftCardSchema);
