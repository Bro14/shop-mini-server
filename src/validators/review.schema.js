import { z } from "zod";

export const reviewSchema = z.object({
  rating: z.coerce.number().int().min(1, "Chọn từ 1 đến 5 sao").max(5, "Tối đa 5 sao"),
  comment: z.string().trim().max(1000, "Nhận xét tối đa 1000 ký tự").default(""),
});
