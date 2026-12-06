/* =========================
   IMPORTS & CONFIG
========================= */
require("dotenv").config();
const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");
const bcrypt = require("bcryptjs");
const crypto = require("crypto");
const nodemailer = require("nodemailer");
const session = require("express-session");
const connectMongo = require("connect-mongo");
const MongoStore = connectMongo.MongoStore || connectMongo.default || connectMongo;

const rateLimit = require("express-rate-limit");
const UserData = require("./models/UserData");
const User = require("./models/User");

if (!process.env.SESSION_SECRET || !process.env.MONGO_URI) {
  console.error("Missing SESSION_SECRET or MONGO_URI in environment");
  process.exit(1);
}

const app = express();
const isProd = process.env.NODE_ENV === "production";
if (isProd) app.set("trust proxy", 1);

/* =========================
   MIDDLEWARE
========================= */
app.use(express.json({ limit: "1mb" }));

app.use(cors({
  origin: (process.env.FRONTEND_URL || "http://127.0.0.1:5500").split(","),
  credentials: true,
}));

app.use(session({
  secret: process.env.SESSION_SECRET,
  resave: false,
  saveUninitialized: false,
  store: MongoStore.create({ mongoUrl: process.env.MONGO_URI }),
  cookie: {
    httpOnly: true,
    secure: isProd,
    sameSite:"lax", // "none" is needed when frontend and backend are on different domains
    maxAge: 1000 * 60 * 60 * 24 * 7,
  },
}));

const authLimiter = rateLimit({ windowMs: 15 * 60 * 1000, max: 20 });
app.use(["/login", "/register", "/forgot-password", "/reset-password"], authLimiter);

/* =========================
   EMAIL CONFIG (Mailtrap sandbox: does not deliver real email)
========================= */
const transporter = nodemailer.createTransport({
  host: "sandbox.smtp.mailtrap.io",
  port: 2525,
  auth: { user: process.env.EMAIL_USER, pass: process.env.EMAIL_PASS },
});

const hashOtp = (otp) => crypto.createHash("sha256").update(otp).digest("hex");

/* =========================
   CONNECT MONGODB
========================= */
mongoose
  .connect(process.env.MONGO_URI)
  .then(() => console.log("MongoDB Connected ✅"))
  .catch((err) => console.log("MongoDB Error:", err));

/* =========================
   HEALTH CHECK
========================= */
app.get("/health", (req, res) => res.json({ status: "ok" }));

/* =========================
   REGISTER
========================= */
app.post("/register", async (req, res) => {
  try {
    const email = (req.body.email || "").trim().toLowerCase();
    const { name, password, field, role, experience } = req.body;

    if (!email || !password || password.length < 6) {
      return res.status(400).json({ message: "Valid email and a password of at least 6 characters are required" });
    }

    const existingUser = await User.findOne({ email });
    if (existingUser) return res.status(400).json({ message: "User already exists" });

    const hashedPassword = await bcrypt.hash(password, 10);
    await new User({ name, email, password: hashedPassword, field, role, experience }).save();

    res.json({ message: "Registered successfully" });
  } catch (error) {
    console.log(error);
    res.status(500).json({ message: "Server error" });
  }
});

/* =========================
   LOGIN (SESSION CREATED)
========================= */
app.post("/login", async (req, res) => {
  try {
    const email = (req.body.email || "").trim().toLowerCase();
    const { password } = req.body;

    const user = await User.findOne({ email });
    if (!user) return res.status(404).json({ message: "User not found" });

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) return res.status(400).json({ message: "Wrong password" });

    req.session.user = { name: user.name, email: user.email, role: user.role };
    res.json({ message: "Login successful" });
  } catch (error) {
    console.log(error);
    res.status(500).json({ message: "Server error" });
  }
});

/* =========================
   GET CURRENT USER
========================= */
app.get("/user", async (req, res) => {
  if (!req.session.user) return res.status(401).json({ message: "Not logged in" });
  try {
    const u = await User.findOne({ email: req.session.user.email });
    if (!u) return res.status(401).json({ message: "Not logged in" });
    res.json({
      name: u.name,
      email: u.email,
      role: u.role,
      field: u.field,
      experience: u.experience,
    });
  } catch (err) {
    console.log(err);
    res.status(500).json({ message: "Server error" });
  }
});

/* =========================
   LOGOUT
========================= */
app.get("/logout", (req, res) => {
  req.session.destroy(() => {
    res.clearCookie("connect.sid");
    res.json({ message: "Logged out" });
  });
});

/* =========================
   FORGOT PASSWORD (OTP)
========================= */
app.post("/forgot-password", async (req, res) => {
  try {
    const email = (req.body.email || "").trim().toLowerCase();

    const user = await User.findOne({ email });
    if (!user) return res.status(404).json({ message: "User not found" });

    const otp = crypto.randomInt(100000, 1000000).toString();
    user.otp = hashOtp(otp); // stored hashed, never in plain text
    user.otpExpiry = Date.now() + 5 * 60 * 1000;
    await user.save();

    await transporter.sendMail({
      from: '"Startora AI" <no-reply@startora.com>',
      to: email,
      subject: "OTP for Reset Password",
      html: `<p>Your OTP is <b>${otp}</b>. Valid for 5 minutes.</p>`,
    });

    res.json({ message: "OTP sent" });
  } catch (error) {
    console.log(error);
    res.status(500).json({ message: "Error sending OTP" });
  }
});

/* =========================
   RESET PASSWORD
========================= */
app.post("/reset-password", async (req, res) => {
  try {
    const email = (req.body.email || "").trim().toLowerCase();
    const { otp, newPassword } = req.body;

    const user = await User.findOne({ email });
    if (!user) return res.status(404).json({ message: "User not found" });

    if (!user.otp || user.otp !== hashOtp(String(otp)) || user.otpExpiry < Date.now()) {
      return res.status(400).json({ message: "Invalid OTP" });
    }

    user.password = await bcrypt.hash(newPassword, 10);
    user.otp = null;
    user.otpExpiry = null;
    await user.save();

    res.json({ message: "Password updated" });
  } catch (error) {
    console.log(error);
    res.status(500).json({ message: "Server error" });
  }
});

/* =========================
   DASHBOARD
========================= */
app.get("/dashboard", (req, res) => {
  res.json({ message: "Welcome to Dashboard 🚀" });
});

/* =========================
   AI: CHAT + QUIZ  (provider set by LLM_PROVIDER)
========================= */
function requireAuth(req, res, next) {
  if (!req.session.user) return res.status(401).json({ message: "Please log in" });
  next();
}

app.use("/api/ai", requireAuth, require("./routes/ai"));
app.use("/api/books", require("./routes/books"));

/* ===== PER-USER DATA (finance, learning progress, chat) ===== */
const ALLOWED_KEYS = ["finance", "learning", "chat"];

function requireLogin(req, res, next) {
  if (!req.session.user) return res.status(401).json({ message: "Not logged in" });
  if (!ALLOWED_KEYS.includes(req.params.key)) return res.status(400).json({ message: "Invalid key" });
  next();
}

app.get("/api/data/:key", requireLogin, async (req, res) => {
  try {
    const doc = await UserData.findOne({ email: req.session.user.email, key: req.params.key });
    res.json({ value: doc ? doc.value : null });
  } catch (err) {
    console.log(err);
    res.status(500).json({ message: "Server error" });
  }
});

app.put("/api/data/:key", requireLogin, async (req, res) => {
  try {
    await UserData.findOneAndUpdate(
      { email: req.session.user.email, key: req.params.key },
      { value: req.body.value },
      { upsert: true }
    );
    res.json({ ok: true });
  } catch (err) {
    console.log(err);
    res.status(500).json({ message: "Server error" });
  }
});

app.delete("/api/data/:key", requireLogin, async (req, res) => {
  try {
    await UserData.deleteOne({ email: req.session.user.email, key: req.params.key });
    res.json({ ok: true });
  } catch (err) {
    console.log(err);
    res.status(500).json({ message: "Server error" });
  }
});

/* (GET /users removed: it exposed every user's data publicly) */
const path = require("path");
const FRONTEND_DIR = path.join(__dirname, "..", "frontend");

app.use(express.static(FRONTEND_DIR));
app.get("/", (req, res) => res.sendFile(path.join(FRONTEND_DIR, "Home.html")));
/* =========================
   START SERVER
========================= */
const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`Server running on http://localhost:${PORT}`));