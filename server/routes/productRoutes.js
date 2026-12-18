const express = require("express");
const prisma = require("../prismaClient");
const { authMiddleware } = require("../middleware/authMiddleware");

const router = express.Router();

// Get all products (with pagination & multi-field clinical search)
router.get("/", async (req, res) => {
  try {
    const page = parseInt(req.query.page, 10) || 1;
    const limit = parseInt(req.query.limit, 10) || 12;
    const skip = (page - 1) * limit;

    const { search, category, rxFilter, inStockFilter, sort } = req.query;

    const where = { isActive: true };
    if (search && search.trim()) {
      const q = search.trim();
      where.OR = [
        { name: { contains: q, mode: "insensitive" } },
        { manufacturer: { contains: q, mode: "insensitive" } },
        { composition: { contains: q, mode: "insensitive" } },
        { category: { contains: q, mode: "insensitive" } },
      ];
    }
    if (category && category !== "All") {
      where.category = category;
    }
    if (rxFilter === "true") {
      where.prescriptionRequired = true;
    }
    if (inStockFilter === "true") {
      where.inStock = true;
    }

    const products = await prisma.product.findMany({
      where,
      include: {
        reviews: { select: { rating: true } },
      },
    });

    const formattedProducts = products.map((p) => {
      const reviewCount = p.reviews.length;
      const avgRating =
        reviewCount > 0 ? (p.reviews.reduce((acc, r) => acc + r.rating, 0) / reviewCount).toFixed(1) : 0;
      const { reviews, ...rest } = p;
      return { ...rest, rating: Number(avgRating), reviews: reviewCount };
    });

    if (sort === "price-asc") formattedProducts.sort((a, b) => a.price - b.price);
    else if (sort === "price-desc") formattedProducts.sort((a, b) => b.price - a.price);
    else if (sort === "rating") formattedProducts.sort((a, b) => b.rating - a.rating);
    else if (sort === "discount")
      formattedProducts.sort((a, b) => (1 - a.price / a.originalPrice - (1 - b.price / b.originalPrice)) * -1);

    const total = formattedProducts.length;
    const paginatedProducts = formattedProducts.slice(skip, skip + limit);

    res.json({
      products: paginatedProducts,
      total,
      page,
      totalPages: Math.ceil(total / limit),
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Server error" });
  }
});

// Get category counts (dynamic from DB)
router.get("/categories", async (req, res) => {
  try {
    const counts = await prisma.product.groupBy({
      by: ["category"],
      _count: { id: true },
      where: { isActive: true },
    });

    const categories = counts.map((c) => ({
      name: c.category,
      count: c._count.id,
    }));

    res.json({ categories });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Server error" });
  }
});

// Check delivery ETA & serviceability by 6-digit Indian PIN code
router.get("/delivery-eta/:pincode", async (req, res) => {
  try {
    const pincode = (req.params.pincode || "").trim();
    if (!/^[1-9][0-9]{5}$/.test(pincode)) {
      return res.status(400).json({
        error: "Enter a valid 6-digit Indian PIN code (cannot start with 0).",
      });
    }

    const prefix3 = pincode.slice(0, 3);
    const exactZone = await prisma.deliveryZone.findUnique({ where: { prefix: pincode } });
    const zone = exactZone || (await prisma.deliveryZone.findUnique({ where: { prefix: prefix3 } }));

    if (zone) {
      if (!zone.isServiceable) {
        return res.json({
          serviceable: false,
          pincode,
          city: zone.city,
          tier: zone.tier,
          etaLabel: "Currently unserviceable",
          message: `Delivery to ${zone.city} (${pincode}) is temporarily unavailable.`,
        });
      }
      return res.json({
        serviceable: true,
        pincode,
        city: zone.city,
        tier: zone.tier,
        etaLabel: zone.etaLabel,
        fallback: false,
      });
    }

    return res.json({
      serviceable: true,
      pincode,
      city: "Standard Service Area",
      tier: "STANDARD",
      etaLabel: "2–4 Business Days",
      fallback: true,
    });
  } catch (err) {
    console.error("Delivery ETA error:", err);
    res.status(500).json({ error: "Server error" });
  }
});

// Get single product
router.get("/:id", async (req, res) => {
  try {
    const product = await prisma.product.findUnique({
      where: { id: parseInt(req.params.id, 10) },
      include: {
        reviews: {
          include: { user: { select: { name: true } } },
          orderBy: { createdAt: "desc" },
        },
      },
    });
    if (!product) return res.status(404).json({ error: "Product not found" });

    const reviewCount = product.reviews.length;
    const avgRating =
      reviewCount > 0 ? (product.reviews.reduce((acc, r) => acc + r.rating, 0) / reviewCount).toFixed(1) : 0;

    const { reviews, ...rest } = product;

    res.json({
      ...rest,
      rating: Number(avgRating),
      reviews: reviewCount,
      reviewList: reviews,
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Server error" });
  }
});

// Post a review
router.post("/:id/reviews", authMiddleware, async (req, res) => {
  try {
    const productId = parseInt(req.params.id, 10);
    const { rating, comment } = req.body;
    const userId = req.user.userId;

    if (!rating || rating < 1 || rating > 5) {
      return res.status(400).json({ error: "Rating must be between 1 and 5" });
    }

    const orderItem = await prisma.orderItem.findFirst({
      where: {
        productId,
        order: { userId },
      },
    });

    if (!orderItem) {
      return res.status(403).json({ error: "You can only review products you have purchased." });
    }

    const existing = await prisma.review.findFirst({
      where: { productId, userId },
    });

    if (existing) {
      return res.status(400).json({ error: "You have already reviewed this product." });
    }

    const review = await prisma.review.create({
      data: {
        rating,
        comment: comment || "",
        userId,
        productId,
      },
      include: {
        user: { select: { name: true } },
      },
    });

    res.status(201).json(review);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Server error" });
  }
});

module.exports = router;
