const express = require("express");
const dotenv = require("dotenv");
const { clerkMiddleware } = require("@clerk/express");
console.log("🚀 INDEX.JS IS RUNNING");
const result = dotenv.config();
console.log(result);
const cors = require("cors");
console.log("Loaded Stripe Key:", process.env.STRIPE_SECRET_KEY);

const connectDB = require("./Database/dbConnection");
const userRoutes = require("./Router/userRoutes");
const productRoutes = require("./Router/productRoutes");
const CartRoutes = require("./Router/CartRoutes");
const orderRouter = require("./Router/orderRoutes")
connectDB();



const app = express();

// Middleware
app.use(cors());

// Stripe Webhook needs the raw body buffer for signature verification
app.post(
  "/api/stripe/webhook",
  express.raw({ type: "application/json" }),
  require("./controllers/stripeWebhookController")
);

app.use(express.json());

// clockSkewInMs allows up to 60s of clock difference between frontend & backend
// This fixes the "token-not-active-yet" (nbf) JWT rejection
app.use(clerkMiddleware({ clockSkewInMs: 60000 }))


app.use((req, res, next) => {
  console.log(req.method, req.url);
  next();
});

// Routes
app.use("/api/users", userRoutes);
app.use("/api/products", productRoutes);
app.use("/api/cart", CartRoutes);
app.use("/api/orders", orderRouter)

app.use((err, req, res, next) => {
  if (err.name === "MulterError" || err.message === "Only image files are allowed") {
    return res.status(400).json({ success: false, message: err.message });
  }
  console.error("🔥 Clerk Error:", err);
  res.status(err.status || 401).json({ error: err.message });
});

app.get("/", (req, res) => {
  res.send("Backend running 🚀");
});



const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
  console.log(`🚀 Server started on port ${PORT}`);
});
