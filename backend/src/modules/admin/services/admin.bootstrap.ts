import bcrypt from "bcryptjs";
import { User } from "../../../models/user.model.js";

export async function bootstrapAdmin() {
  const name = process.env.ADMIN_NAME;
  const email = process.env.ADMIN_EMAIL?.toLowerCase().trim();
  const password = process.env.ADMIN_PASSWORD;

  if (!name || !email || !password) {
    throw new Error("Admin environment variables are missing");
  }

  if (password.length <8) {
    throw new Error("Admin password must be at least 8 characters");
  }

  const existingAdmin = await User.findOne({ role: "admin" });

  if (existingAdmin) {
    console.log("Admin already exists. Bootstrap skipped.");
    return;
  }

  const existingUser = await User.findOne({ email });

  if (existingUser) {
    throw new Error(
      "Admin email already belongs to a non-admin user"
    );
  }

  const hashedPassword = await bcrypt.hash(password, 8);

  await User.create({
    name,
    email,
    password: hashedPassword,
    role: "admin",
  });

  console.log("Initial admin account created successfully.");
}