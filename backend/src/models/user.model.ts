
import mongoose, { Schema, Document } from "mongoose";

export type UserRole = "fan" | "admin";

export interface IUser extends Document {
  name: string;
  email: string;
  password: string;
  role: UserRole;
}

const userSchema = new Schema<IUser>(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      minlength: 2,
      maxlength: 50
    },

    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true
    },

    password: {
      type: String,
      required: true,
      select: false
    },

    role: {
      type: String,
      enum: ["fan", "admin"],
      default: "fan"
    }
  },
  {
    timestamps: true
  }
);

export const User = mongoose.model<IUser>(
  "User",
  userSchema
);
