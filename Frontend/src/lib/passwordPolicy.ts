import { z } from "zod";

export const strongPasswordSchema = z
  .string()
  .min(8, "Mật khẩu phải có ít nhất 8 ký tự")
  .regex(/\d/, "Mật khẩu phải có ít nhất 1 chữ số")
  .regex(/[^A-Za-z0-9\s]/, "Mật khẩu phải có ít nhất 1 ký tự đặc biệt");
