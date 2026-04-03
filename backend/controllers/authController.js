const prisma = require('../config/db');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const nodemailer = require('nodemailer');

const transporter = nodemailer.createTransport({
  service: 'gmail',
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS,
  },
});

transporter.verify((error) => {
  if (error) {
    console.log("Mail server connection error:", error.message);
  } else {
    console.log("Mail server connected successfully!");
  }
});

exports.register = async (req, res) => {
  const { username, email, password } = req.body;
  try {
    const existingUser = await prisma.user.findUnique({ where: { email } });
    if (existingUser && existingUser.isVerified) {
      console.log(`❌ [400] Registration failed: Email already registered - ${email}`);
      return res.status(400).json({ error: "Энэ имэйл хаяг аль хэдийн бүртгэгдсэн байна" });
    }

    const otp = Math.floor(100000 + Math.random() * 900000).toString();
    const otpExpires = new Date(Date.now() + 10 * 60 * 1000);
    const hashedPassword = await bcrypt.hash(password, 10);

    await prisma.user.upsert({
      where: { email },
      update: { username, password: hashedPassword, otp, otpExpires },
      create: { username, email, password: hashedPassword, otp, otpExpires, isVerified: false }
    });

    await transporter.sendMail({
      from: `"Document Editor" <${process.env.EMAIL_USER}>`,
      to: email,
      subject: 'Баталгаажуулах код',
      html: `<h1>Таны код: ${otp}</h1>`
    });

    console.log(`✅ [201] New user registered successfully - ${email}`);
    res.status(201).json({ message: "OTP sent", email });
  } catch (err) {
    console.error(`❌ [500] Register Error for ${req.body.email}:`, err);
    res.status(500).json({ error: "Сервер дээр алдаа гарлаа" });
  }
};

exports.verifyOTP = async (req, res) => {
  const { email, otp } = req.body;
  try {
    const user = await prisma.user.findUnique({ where: { email } });
    if (!user || user.otp !== otp || user.otpExpires < new Date()) {
      console.log(`❌ [400] OTP verification failed: Invalid or expired OTP - ${email}`);
      return res.status(400).json({ error: "Код буруу эсвэл хугацаа дууссан" });
    }
    const updatedUser = await prisma.user.update({
      where: { email },
      data: { isVerified: true, otp: null, otpExpires: null }
    });
    const token = jwt.sign({ id: updatedUser.id }, process.env.JWT_SECRET, { expiresIn: '1d' });
    console.log(`✅ [200] Email verification successful - ${email}`);
    res.status(200).json({ 
      token, 
      user: { id: updatedUser.id, username: updatedUser.username, email: updatedUser.email } 
    });
  } catch (err) {
    console.error(`❌ [500] OTP verification error for ${req.body.email}:`, err);
    res.status(500).json({ error: "Server error" });
  }
};

exports.login = async (req, res) => {
  const { email, password } = req.body;
  try {
    const user = await prisma.user.findUnique({ where: { email } });
    
    if (!user) {
      console.log(`❌ [401] Login failed: User not found - ${email}`);
      return res.status(401).json({ error: "Нэвтрэх нэр эсвэл нууц үг буруу" });
    }

    if (!user.password || user.password.trim() === "") {
      console.log(`⚠️  [403] Login failed: Google user needs password setup - ${email}`);
      return res.status(403).json({ 
        error: "Энэ аккаунт Google-аар бүртгэгдсэн. Эхлээд нууц үг үүсгээнэ үү", 
        needsPasswordSetup: true,
        email: user.email 
      });
    }

    if (!(await bcrypt.compare(password, user.password))) {
      console.log(`❌ [401] Login failed: Wrong password - ${email}`);
      return res.status(401).json({ error: "Имэйл эсвэл нууц үг буруу" });
    }

    if (!user.isVerified) {
      console.log(`❌ [403] Login failed: Email not verified - ${email}`);
      return res.status(403).json({ error: "Та эхлээд имэйлээ баталгаажуулна уу", email: user.email });
    }

    const token = jwt.sign({ id: user.id }, process.env.JWT_SECRET, { expiresIn: '1d' });
    console.log(`✅ [200] Login successful - ${email}`);
    res.json({ 
      token, 
      user: { id: user.id, username: user.username, email: user.email, hasPassword: !!user.password } 
    });
  } catch (err) {
    console.error(`❌ [500] Login Error for ${req.body.email}:`, err);
    res.status(500).json({ error: "Server error" });
  }
};

exports.getMe = async (req, res) => {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.user.id },
      select: { id: true, username: true, email: true, isVerified: true }
    });
    if (!user) return res.status(404).json({ success: false, error: "Хэрэглэгч олдсонгүй" });
    res.json({ success: true, user });
  } catch (error) {
    res.status(500).json({ success: false, error: "Server error" });
  }
};

exports.forgotPassword = async (req, res) => {
  const { email } = req.body;
  try {
    const user = await prisma.user.findUnique({ where: { email } });
    if (!user) return res.status(200).json({ message: "Хэрэв имэйл бүртгэлтэй бол код очсон" });
    const otp = Math.floor(100000 + Math.random() * 900000).toString();
    const otpExpires = new Date(Date.now() + 10 * 60 * 1000);
    await prisma.user.update({
      where: { email },
      data: { otp, otpExpires }
    });
    await transporter.sendMail({
      from: process.env.EMAIL_USER,
      to: email,
      subject: 'Нууц үг сэргээх код',
      html: `<h1>Код: ${otp}</h1>`
    });
    res.json({ message: "OTP sent" });
  } catch (err) {
    res.status(500).json({ error: "Server error" });
  }
};

exports.resetPassword = async (req, res) => {
  const { email, otp, newPassword } = req.body;
  try {
    const user = await prisma.user.findUnique({ where: { email } });
    if (!user || user.otp !== otp || user.otpExpires < new Date()) {
      return res.status(400).json({ error: "Код буруу эсвэл хугацаа дууссан" });
    }
    const hashedPassword = await bcrypt.hash(newPassword, 10);
    await prisma.user.update({
      where: { email },
      data: { password: hashedPassword, otp: null, otpExpires: null }
    });
    res.json({ message: "Success" });
  } catch (err) {
    res.status(500).json({ error: "Server error" });
  }
};

exports.updateProfile = async (req, res) => {
  const { username } = req.body;
  const userId = req.user.id;
  
  try {
    const updatedUser = await prisma.user.update({
      where: { id: userId },
      data: { username },
      select: { id: true, username: true, email: true }
    });
    
    res.json({ success: true, user: updatedUser });
  } catch (error) {
    console.error('Update profile error:', error);
    res.status(500).json({ error: 'Failed to update profile' });
  }
};

exports.changePassword = async (req, res) => {
  const { oldPassword, newPassword } = req.body;
  const userId = req.user.id;
  
  try {
    const user = await prisma.user.findUnique({ where: { id: userId } });
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }
    
    const isValidPassword = await bcrypt.compare(oldPassword, user.password);
    if (!isValidPassword) {
      return res.status(400).json({ error: 'Current password is incorrect' });
    }
    
    const hashedPassword = await bcrypt.hash(newPassword, 10);
    await prisma.user.update({
      where: { id: userId },
      data: { password: hashedPassword }
    });
    
    res.json({ success: true, message: 'Password changed successfully' });
  } catch (error) {
    console.error('Change password error:', error);
    res.status(500).json({ error: 'Failed to change password' });
  }
};

exports.sendEmailVerification = async (req, res) => {
  const { newEmail } = req.body;
  const userId = req.user.id;
  
  try {
    // Check if email is already taken
    const existingUser = await prisma.user.findUnique({ where: { email: newEmail } });
    if (existingUser && existingUser.id !== userId) {
      return res.status(400).json({ error: 'Email is already in use' });
    }
    
    // Generate verification code
    const verificationCode = Math.floor(100000 + Math.random() * 900000).toString();
    const codeExpires = new Date(Date.now() + 10 * 60 * 1000);
    
    await prisma.user.update({
      where: { id: userId },
      data: { 
        emailVerificationCode: verificationCode,
        emailVerificationExpires: codeExpires,
        pendingEmail: newEmail
      }
    });
    
    // Send verification email
    await transporter.sendMail({
      from: `"Document Editor" <${process.env.EMAIL_USER}>`,
      subject: 'Email Change Verification',
      html: `
        <h1>Email Change Verification</h1>
        <p>Your verification code is: <strong>${verificationCode}</strong></p>
        <p>This code will expire in 10 minutes.</p>
      `
    });
    
    res.json({ success: true, message: 'Verification code sent' });
  } catch (error) {
    console.error('Send email verification error:', error);
    res.status(500).json({ error: 'Failed to send verification code' });
  }
};

exports.verifyEmailChange = async (req, res) => {
  const { newEmail, verificationCode } = req.body;
  const userId = req.user.id;
  
  try {
    const user = await prisma.user.findUnique({ where: { id: userId } });
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }
    
    if (user.emailVerificationCode !== verificationCode) {
      return res.status(400).json({ error: 'Invalid verification code' });
    }
    
    if (user.emailVerificationExpires < new Date()) {
      return res.status(400).json({ error: 'Verification code has expired' });
    }
    
    if (user.pendingEmail !== newEmail) {
      return res.status(400).json({ error: 'Email mismatch' });
    }
    
    // Update email and clear verification data
    await prisma.user.update({
      where: { id: userId },
      data: { 
        email: newEmail,
        emailVerificationCode: null,
        emailVerificationExpires: null,
        pendingEmail: null
      }
    });
    
    res.json({ success: true, message: 'Email updated successfully' });
  } catch (error) {
    console.error('Verify email change error:', error);
    res.status(500).json({ error: 'Failed to verify email change' });
  }
};

exports.updateNotifications = async (req, res) => {
  const { emailNotifications, pushNotifications } = req.body;
  const userId = req.user.id;
  
  try {
    await prisma.user.update({
      where: { id: userId },
      data: { 
        emailNotifications: emailNotifications || false,
        pushNotifications: pushNotifications || false
      }
    });
    
    res.json({ success: true, message: 'Notification preferences updated' });
  } catch (error) {
    console.error('Update notifications error:', error);
    res.status(500).json({ error: 'Failed to update notification preferences' });
  }
};