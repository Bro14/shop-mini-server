import * as Review from "../models/review.model.js";

export async function getByProduct(req, res) {
  const productId = req.valid.params.id;
  const userId = req.user?.id ?? null;
  res.json(await Review.findByProduct(productId, userId));
}

export async function upsert(req, res) {
  const productId = req.valid.params.id;
  const { rating, comment } = req.valid.body;
  const data = await Review.upsert({
    productId,
    userId: req.user.id,
    rating,
    comment,
  });
  res.status(201).json(data);
}
