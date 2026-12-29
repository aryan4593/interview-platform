import mongoose from "mongoose";


const sessionSchema = new mongoose.Schema(
  {
    problem: {
      type: String,
      required: true,
    },
    difficulty: {
      type: String,
      enum: ["easy", "medium", "hard"],
      required: true,
    },
    host: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    status: {
      type: String,
      enum: ["active", "completed"],
      default: "active",
    },
    participant: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
    callId: {
      type: String,
      default: "",
    },

    deleted: {
      type: Boolean,
      default: false,
    },

    deletedAt: {
      type: Date,
      default: null,
      expires: 60 * 60 * 24 * 2, // 2 days
    },
  },
  { timestamps: true }
);

sessionSchema.pre(/^find/, function () {
  this.where({ deleted: { $ne: true } });
});
const Session = mongoose.model("Session", sessionSchema);



export default Session;