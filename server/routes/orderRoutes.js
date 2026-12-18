const express = require("express");
const crypto = require("crypto");
const prisma = require("../prismaClient");
const { authMiddleware } = require("../middleware/authMiddleware");
const multer = require("multer");
const { CloudinaryStorage } = require("multer-storage-cloudinary");
const cloudinary = require("cloudinary").v2;

// Configure Cloudinary
cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

const storage = new CloudinaryStorage({
  cloudinary,
  params: {
    folder: "medistore-prescriptions",
    allowed_formats: ["jpg", "jpeg", "png", "pdf", "webp"],
    transformation: [{ width: 1200, crop: "limit" }],
  },
});
const upload = multer({ storage });

const router = express.Router();

const hasRazorpay = process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_ID !== "rzp_test_YourKeyId";

let razorpay = null;
if (hasRazorpay) {
  const Razorpay = require("razorpay");
  razorpay = new Razorpay({
    key_id: process.env.RAZORPAY_KEY_ID,
    key_secret: process.env.RAZORPAY_KEY_SECRET,
  });
}

// Upload prescription
router.post("/upload", authMiddleware, upload.single("prescription"), (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: "No file uploaded" });
    }
    res.json({ url: req.file.path });
  } catch (err) {
    console.error("Upload error:", err.message);
    res.status(500).json({ error: "Server error" });
  }
});

// Create an order
router.post("/", authMiddleware, async (req, res) => {
  try {
    const { items, prescriptionUrl, deliveryPincode, deliveryEta } = req.body;
    const userId = req.user.userId;

    if (!items || !Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ error: "Order must contain at least one item" });
    }

    for (const item of items) {
      if (
        !item.productId ||
        !item.quantity ||
        typeof item.quantity !== "number" ||
        item.quantity < 1 ||
        !Number.isInteger(item.quantity)
      ) {
        return res.status(400).json({ error: "Each item must have a valid productId and quantity (positive integer)" });
      }
    }

    const productIds = items.map((i) => i.productId);
    const products = await prisma.product.findMany({
      where: { id: { in: productIds } },
    });

    if (products.length !== productIds.length) {
      const foundIds = products.map((p) => p.id);
      const missing = productIds.filter((id) => !foundIds.includes(id));
      return res.status(400).json({ error: `Products not found: ${missing.join(", ")}` });
    }

    const rxRequired = products.some((p) => p.prescriptionRequired);
    if (rxRequired && !prescriptionUrl) {
      return res.status(400).json({
        error: "A valid prescription upload is required for Rx medications in your order.",
      });
    }

    const outOfStock = [];
    const itemMap = new Map(items.map((i) => [i.productId, i.quantity]));
    for (const p of products) {
      const requestedQty = itemMap.get(p.id);
      if (!p.inStock || p.stock < requestedQty) {
        outOfStock.push(p.name);
      }
    }
    if (outOfStock.length > 0) {
      return res.status(400).json({ error: `Insufficient stock for: ${outOfStock.join(", ")}` });
    }

    const priceMap = {};
    for (const p of products) {
      priceMap[p.id] = p.price;
    }

    let totalAmount = 0;
    const orderItems = items.map((item) => {
      const price = priceMap[item.productId];
      totalAmount += price * item.quantity;
      return {
        productId: item.productId,
        quantity: item.quantity,
        priceAtTime: price,
      };
    });

    totalAmount = Math.round(totalAmount * 100) / 100;

    const stockUpdates = items.map((item) =>
      prisma.product.update({
        where: { id: item.productId },
        data: { stock: { decrement: item.quantity } },
      })
    );
    await Promise.all(stockUpdates);

    const rxStatus = rxRequired || prescriptionUrl ? "PENDING_REVIEW" : "NOT_REQUIRED";
    const cleanPincode = typeof deliveryPincode === "string" && deliveryPincode.trim() ? deliveryPincode.trim() : null;
    const cleanEta = typeof deliveryEta === "string" && deliveryEta.trim() ? deliveryEta.trim() : null;

    if (razorpay) {
      const options = {
        amount: Math.round(totalAmount * 100),
        currency: "INR",
        receipt: `receipt_order_${Date.now()}`,
      };
      const razorpayOrder = await razorpay.orders.create(options);

      const order = await prisma.order.create({
        data: {
          userId,
          totalAmount,
          paymentId: razorpayOrder.id,
          prescriptionUrl: prescriptionUrl || null,
          rxStatus,
          deliveryPincode: cleanPincode,
          deliveryEta: cleanEta,
          items: { create: orderItems },
        },
      });

      return res.json({
        orderId: order.id,
        razorpayOrderId: razorpayOrder.id,
        razorpayKeyId: process.env.RAZORPAY_KEY_ID,
        amount: razorpayOrder.amount,
        currency: razorpayOrder.currency,
        useRazorpay: true,
      });
    } else {
      const order = await prisma.order.create({
        data: {
          userId,
          totalAmount,
          status: "PENDING",
          prescriptionUrl: prescriptionUrl || null,
          rxStatus,
          deliveryPincode: cleanPincode,
          deliveryEta: cleanEta,
          items: { create: orderItems },
        },
        include: { items: true },
      });

      return res.json({
        orderId: order.id,
        message: "Order placed successfully!",
        useRazorpay: false,
      });
    }
  } catch (err) {
    console.error("Create order error:", err.message);
    res.status(500).json({ error: "Server error" });
  }
});

// Replace prescription on an existing order (Rx rejection recovery)
router.put("/:id/prescription", authMiddleware, async (req, res) => {
  try {
    const { prescriptionUrl } = req.body;
    if (!prescriptionUrl || typeof prescriptionUrl !== "string") {
      return res.status(400).json({ error: "A valid replacement prescription URL is required." });
    }

    const order = await prisma.order.findUnique({ where: { id: req.params.id } });
    if (!order || order.userId !== req.user.userId) {
      return res.status(404).json({ error: "Order not found." });
    }
    if (order.status === "CANCELLED" || order.status === "DELIVERED") {
      return res.status(400).json({ error: "Cannot update prescription on a completed or cancelled order." });
    }

    const updated = await prisma.order.update({
      where: { id: order.id },
      data: {
        prescriptionUrl,
        rxStatus: "PENDING_REVIEW",
        rxReviewNote: null,
      },
      include: { items: { include: { product: true } } },
    });

    res.json(updated);
  } catch (err) {
    console.error("Replace prescription error:", err.message);
    res.status(500).json({ error: "Server error" });
  }
});

// Verify payment and update order (Razorpay callback)
router.post("/verify", authMiddleware, async (req, res) => {
  try {
    const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = req.body;

    if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature) {
      return res.status(400).json({ error: "Missing payment verification fields" });
    }

    const expectedSignature = crypto
      .createHmac("sha256", process.env.RAZORPAY_KEY_SECRET)
      .update(`${razorpay_order_id}|${razorpay_payment_id}`)
      .digest("hex");

    if (expectedSignature !== razorpay_signature) {
      console.error("Payment verification failed: signature mismatch");
      return res.status(400).json({ error: "Payment verification failed" });
    }

    await prisma.order.updateMany({
      where: {
        paymentId: razorpay_order_id,
        userId: req.user.userId,
      },
      data: { status: "PAID" },
    });

    res.json({ success: true });
  } catch (err) {
    console.error("Verify error:", err.message);
    res.status(500).json({ error: "Server error" });
  }
});

// Get user orders
router.get("/me", authMiddleware, async (req, res) => {
  try {
    const orders = await prisma.order.findMany({
      where: { userId: req.user.userId },
      include: { items: { include: { product: true } } },
      orderBy: { createdAt: "desc" },
    });
    res.json(orders);
  } catch (err) {
    console.error("Get orders error:", err.message);
    res.status(500).json({ error: "Server error" });
  }
});

module.exports = router;
