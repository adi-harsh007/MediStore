const express = require("express");
const rateLimit = require("express-rate-limit");
const prisma = require("../prismaClient");
const { authMiddleware, adminMiddleware } = require("../middleware/authMiddleware");

const router = express.Router();

const adminLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 100,
  message: { error: "Too many admin requests. Please try again later." },
  standardHeaders: true,
  legacyHeaders: false,
});

router.use(authMiddleware, adminMiddleware, adminLimiter);

const ALLOWED_PRODUCT_FIELDS = [
  "name",
  "category",
  "price",
  "originalPrice",
  "rating",
  "reviews",
  "icon",
  "color",
  "description",
  "dosage",
  "composition",
  "storageInstructions",
  "batchNumber",
  "expiryDate",
  "contraindications",
  "prescriptionRequired",
  "inStock",
  "stock",
  "isActive",
  "manufacturer",
];

const VALID_STATUSES = ["PENDING", "PROCESSING", "PAID", "SHIPPED", "DELIVERED", "CANCELLED"];
const VALID_RX_STATUSES = ["NOT_REQUIRED", "PENDING_REVIEW", "APPROVED", "REJECTED"];
const VALID_TIERS = ["EXPRESS", "STANDARD"];

function pickProductFields(body) {
  const data = {};
  for (const key of ALLOWED_PRODUCT_FIELDS) {
    if (body[key] !== undefined) {
      data[key] = body[key];
    }
  }
  return data;
}

// Add product
router.post("/products", async (req, res) => {
  try {
    const data = pickProductFields(req.body);
    if (!data.name || !data.category || !data.price || !data.manufacturer) {
      return res.status(400).json({ error: "Name, category, price, and manufacturer are required" });
    }
    const product = await prisma.product.create({ data });
    res.status(201).json(product);
  } catch (err) {
    console.error("Create product error:", err.message);
    res.status(500).json({ error: "Server error" });
  }
});

// Update product
router.put("/products/:id", async (req, res) => {
  try {
    const data = pickProductFields(req.body);
    const product = await prisma.product.update({
      where: { id: parseInt(req.params.id, 10) },
      data,
    });
    res.json(product);
  } catch (err) {
    console.error("Update product error:", err.message);
    res.status(500).json({ error: "Server error" });
  }
});

// Delete product (soft delete)
router.delete("/products/:id", async (req, res) => {
  try {
    await prisma.product.update({
      where: { id: parseInt(req.params.id, 10) },
      data: { isActive: false, inStock: false, stock: 0 },
    });
    res.status(204).send();
  } catch (err) {
    console.error("Delete product error:", err.message);
    res.status(500).json({ error: "Server error" });
  }
});

// View all orders
router.get("/orders", async (req, res) => {
  try {
    const orders = await prisma.order.findMany({
      include: {
        user: { select: { name: true, email: true, phone: true, address: true } },
        items: { include: { product: true } },
      },
      orderBy: { createdAt: "desc" },
    });
    res.json(orders);
  } catch (err) {
    console.error("Get orders error:", err.message);
    res.status(500).json({ error: "Server error" });
  }
});

// Update order status and/or pharmacist Rx verification
router.put("/orders/:id", async (req, res) => {
  try {
    const { status, rxStatus, rxReviewNote } = req.body;
    const data = {};

    if (status !== undefined) {
      if (!VALID_STATUSES.includes(status)) {
        return res.status(400).json({ error: `Invalid status. Must be one of: ${VALID_STATUSES.join(", ")}` });
      }
      data.status = status;
    }

    if (rxStatus !== undefined) {
      if (!VALID_RX_STATUSES.includes(rxStatus)) {
        return res.status(400).json({ error: `Invalid rxStatus. Must be one of: ${VALID_RX_STATUSES.join(", ")}` });
      }
      data.rxStatus = rxStatus;
    }

    if (rxReviewNote !== undefined) {
      data.rxReviewNote = rxReviewNote === null ? null : String(rxReviewNote).trim() || null;
    }

    if (Object.keys(data).length === 0) {
      return res.status(400).json({ error: "Provide status, rxStatus, or rxReviewNote to update." });
    }

    const order = await prisma.order.update({
      where: { id: req.params.id },
      data,
    });
    res.json(order);
  } catch (err) {
    console.error("Update order error:", err.message);
    res.status(500).json({ error: "Server error" });
  }
});

// --- Delivery Zone Management ---

router.get("/delivery-zones", async (req, res) => {
  try {
    const zones = await prisma.deliveryZone.findMany({
      orderBy: [{ tier: "asc" }, { prefix: "asc" }],
    });
    res.json(zones);
  } catch (err) {
    console.error("Get delivery zones error:", err.message);
    res.status(500).json({ error: "Server error" });
  }
});

router.post("/delivery-zones", async (req, res) => {
  try {
    const { prefix, city, tier = "EXPRESS", etaLabel, isServiceable = true } = req.body;
    const cleanPrefix = (prefix || "").trim();
    if (!/^[1-9][0-9]{2}([0-9]{3})?$/.test(cleanPrefix)) {
      return res.status(400).json({ error: "PIN prefix must be 3 or 6 digits (cannot start with 0)." });
    }
    if (!city || !city.trim() || !etaLabel || !etaLabel.trim()) {
      return res.status(400).json({ error: "City and ETA label are required." });
    }
    if (!VALID_TIERS.includes(tier)) {
      return res.status(400).json({ error: `Invalid tier. Must be one of: ${VALID_TIERS.join(", ")}` });
    }

    const zone = await prisma.deliveryZone.create({
      data: {
        prefix: cleanPrefix,
        city: city.trim(),
        tier,
        etaLabel: etaLabel.trim(),
        isServiceable: Boolean(isServiceable),
      },
    });
    res.status(201).json(zone);
  } catch (err) {
    if (err.code === "P2002") {
      return res.status(409).json({ error: "A delivery zone for that PIN/prefix already exists." });
    }
    console.error("Create delivery zone error:", err.message);
    res.status(500).json({ error: "Server error" });
  }
});

router.put("/delivery-zones/:id", async (req, res) => {
  try {
    const { prefix, city, tier, etaLabel, isServiceable } = req.body;
    const data = {};
    if (prefix !== undefined) {
      const cleanPrefix = String(prefix).trim();
      if (!/^[1-9][0-9]{2}([0-9]{3})?$/.test(cleanPrefix)) {
        return res.status(400).json({ error: "PIN prefix must be 3 or 6 digits (cannot start with 0)." });
      }
      data.prefix = cleanPrefix;
    }
    if (city !== undefined) data.city = String(city).trim();
    if (tier !== undefined) {
      if (!VALID_TIERS.includes(tier)) {
        return res.status(400).json({ error: `Invalid tier. Must be one of: ${VALID_TIERS.join(", ")}` });
      }
      data.tier = tier;
    }
    if (etaLabel !== undefined) data.etaLabel = String(etaLabel).trim();
    if (isServiceable !== undefined) data.isServiceable = Boolean(isServiceable);

    const zone = await prisma.deliveryZone.update({
      where: { id: req.params.id },
      data,
    });
    res.json(zone);
  } catch (err) {
    if (err.code === "P2002") {
      return res.status(409).json({ error: "A delivery zone for that PIN/prefix already exists." });
    }
    console.error("Update delivery zone error:", err.message);
    res.status(500).json({ error: "Server error" });
  }
});

router.delete("/delivery-zones/:id", async (req, res) => {
  try {
    await prisma.deliveryZone.delete({ where: { id: req.params.id } });
    res.status(204).send();
  } catch (err) {
    console.error("Delete delivery zone error:", err.message);
    res.status(500).json({ error: "Server error" });
  }
});

module.exports = router;
