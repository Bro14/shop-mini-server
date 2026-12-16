import { Router } from "express";
import * as orderController from "../controllers/order.controller.js";
import { validate } from "../middlewares/validate.js";
import { requireAuth } from "../middlewares/auth.js";
import { orderSchema } from "../validators/order.schema.js";
import { idParamSchema } from "../validators/product.schema.js";

const router = Router();

router.use(requireAuth);

router.post("/", validate(orderSchema), orderController.create);
router.get("/my", orderController.getMine);
router.get("/:id", validate(idParamSchema, "params"), orderController.getById);

export default router;
