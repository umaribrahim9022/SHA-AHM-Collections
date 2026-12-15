import prisma from "../config/db.js";
import bcrypt from 'bcrypt';
import { safeEqualStrings } from "../middleware/securityMiddleware.js";

const registerUserService = async (name, email, password, role = "Customer") => {
  try {
    const hashedPassword = await bcrypt.hash(password, 12);
    const customer = await prisma.customer.create({
      data: {
        name,
        email,
        password: hashedPassword,
        role: role === "Admin" ? "Customer" : (role || "Customer") // Enforce Customer role on register
      },
    });
    
    return customer;
  } catch (error) {
    console.error('Error in registerUserService:', error);
    throw error;
  }
};

const loginUserService = async (email, password) => {
  try {
    const customer = await prisma.customer.findUnique({
      where: { email },
    });
    
    if (!customer) {
      return null;
    }
    
    // Compare passwords
    const isPasswordValid = await bcrypt.compare(password, customer.password);
    
    if (!isPasswordValid) {
      return null;
    }
    
    return customer;
  } catch (error) {
    console.error('Error in loginUserService:', error);
    throw error;
  }
};

const verifyOtpService = async (email, otp) => {
  const record = await prisma.oTPVerification.findUnique({ where: { email } });

  if (!record) {
    return { success: false, status: 404, message: "No OTP found for this email. Please register first." };
  }

  const TEN_MINUTES = 10 * 60 * 1000;
  const isExpired = Date.now() - new Date(record.createdAt).getTime() > TEN_MINUTES;
  if (isExpired) {
    await prisma.oTPVerification.delete({ where: { email } });
    return { success: false, status: 400, message: "OTP has expired. Please register again to receive a new OTP." };
  }
  if (!safeEqualStrings(record.otp, String(otp).trim())) {
    return { success: false, status: 400, message: "Invalid OTP. Please try again." };
  }

  const updatedCustomer = await prisma.customer.update({
    where: { email },
    data: { isVerified: true, isActive: true },
    select: { id: true, name: true, email: true, role: true },
  });

  await prisma.oTPVerification.delete({ where: { email } });

  return {
    success: true,
    status: 200,
    message: "Email verified successfully!",
    user: updatedCustomer,
  };
};

export {
  registerUserService,
  loginUserService,
  verifyOtpService,
};