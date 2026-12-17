import { Router } from "express";
import * as userController from "../controllers/user.controller.js";
import { requireAuth, requireRole } from "../middlewares/auth.js";
import { validate } from "../middlewares/validate.js";
import { idParamSchema } from "../validators/product.schema.js";
import { updateRoleSchema } from "../validators/user.schema.js";

const router = Router();

router.use(requireAuth, requireRole("admin"));

router.get("/", userController.getAll);
router.patch("/:id/role", validate(idParamSchema, "params"), validate(updateRoleSchema), userController.updateRole);
router.delete("/:id", validate(idParamSchema, "params"), userController.remove);

export default router;
