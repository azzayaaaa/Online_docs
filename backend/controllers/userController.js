const bcrypt = require('bcryptjs');
const prisma = require('../config/db');

exports.getMe = async (req, res) => {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.user.id },
    });

    if (!user) {
      return res.status(404).json({ error: "Хэрэглэгч олдсонгүй" });
    }

    res.json({
      id: user.id,
      username: user.username,
      email: user.email,
      avatar: user.avatar,
      hasPassword: !!user.password,
    });
  } catch (error) {
    console.error("Get profile error:", error);
    res.status(500).json({ error: "Серверийн алдаа гарлаа" });
  }
};

exports.updateProfile = async (req, res) => {
  try {
    const userId = req.user.id;
    const { username, email, currentPassword, newPassword } = req.body;

    let updateData = { username, email };

    if (newPassword && newPassword.trim() !== "") {
      const user = await prisma.user.findUnique({ where: { id: userId } });

      if (!user.password) {
        return res.status(400).json({ error: "Google аккаунтынхаа хувьд нууц үг өөрчлөх боломжгүй" });
      }

      if (!currentPassword) {
        return res.status(400).json({ error: "Одоогийн нууц үгээ оруулна уу" });
      }

      const isMatch = await bcrypt.compare(currentPassword, user.password);
      if (!isMatch) {
        return res.status(400).json({ error: "Одоогийн нууц үг буруу байна" });
      }

      const salt = await bcrypt.genSalt(10);
      updateData.password = await bcrypt.hash(newPassword, salt);
    }

    const updatedUser = await prisma.user.update({
      where: { id: userId },
      data: updateData,
      select: {
        id: true,
        username: true,
        email: true,
        avatar: true,
      }
    });

    res.json(updatedUser);
  } catch (error) {

    if (error.code === 'P2002') {
      return res.status(400).json({ error: "Энэ имейл хаяг аль хэдийн бүртгэгдсэн байна" });
    }
    console.error("Update profile error:", error);
    res.status(500).json({ error: "Профайл шинэчлэхэд алдаа гарлаа" });
  }
};

exports.updateNotifications = async (req, res) => {
  try {
    const userId = req.user.id;
    const { emailNotifications, shareNotifications, collaborationNotifications } = req.body;

    const updateData = {};
    
    if (typeof emailNotifications === 'boolean') {
      updateData.emailNotifications = emailNotifications;
    }
    if (typeof shareNotifications === 'boolean') {
      updateData.pushNotifications = shareNotifications; // Using pushNotifications field for share
    }

    const updatedUser = await prisma.user.update({
      where: { id: userId },
      data: updateData,
      select: {
        id: true,
        emailNotifications: true,
        pushNotifications: true,
      }
    });

    res.json({
      emailNotifications: updatedUser.emailNotifications,
      shareNotifications: updatedUser.pushNotifications,
      collaborationNotifications: updatedUser.pushNotifications,
    });
  } catch (error) {
    console.error("Update notifications error:", error);
    res.status(500).json({ error: "Мэдэгдлийн тохиргоо өөрчлөхөд алдаа гарлаа" });
  }
};

exports.deleteAccount = async (req, res) => {
  try {
    const userId = req.user.id;
    const { password } = req.body;

    if (!password) {
      return res.status(400).json({ error: "Нууц үг шаардлагатай" });
    }

    // Verify password
    const user = await prisma.user.findUnique({ where: { id: userId } });
    if (!user) {
      return res.status(404).json({ error: "Хэрэглэгч олдсонгүй" });
    }

    const isMatch = await bcrypt.compare(password, user.password || '');
    if (!isMatch) {
      return res.status(400).json({ error: "Нууц үг буруу байна" });
    }

    // Delete all related data first (documents, folders, shares)
    await prisma.document.deleteMany({ where: { ownerId: userId } });
    await prisma.folder.deleteMany({ where: { ownerId: userId } });
    await prisma.share.deleteMany({ where: { userId: userId } });

    // Delete user
    await prisma.user.delete({ where: { id: userId } });

    console.log(`User ${userId} account deleted successfully`);
    res.json({ message: "Аккаунт амжилттай устгагдлаа" });
  } catch (error) {
    console.error("Delete account error:", error);
    res.status(500).json({ error: "Аккаунт устгахэд алдаа гарлаа" });
  }
};

exports.updateAvatar = async (req, res) => {
  try {
    const userId = req.user.id;
    const { avatar } = req.body;

    if (!avatar) {
      return res.status(400).json({ error: "Зураг байхгүй байна" });
    }

    // Validate base64 image size (max 2MB)
    const sizeInBytes = Buffer.byteLength(avatar, 'base64');
    if (sizeInBytes > 2 * 1024 * 1024) {
      return res.status(400).json({ error: "Зураг хэмжээ 2MB-аас хэтэрсэн байна" });
    }

    const updatedUser = await prisma.user.update({
      where: { id: userId },
      data: { avatar },
      select: {
        id: true,
        username: true,
        email: true,
        avatar: true,
      }
    });

    res.json(updatedUser);
  } catch (error) {
    console.error("Update avatar error:", error);
    res.status(500).json({ error: "Аватар шинэчлэхэд алдаа гарлаа" });
  }
};

exports.setGoogleUserPassword = async (req, res) => {
  try {
    const userId = req.user.id;
    const { password } = req.body;

    if (!password || password.trim().length < 6) {
      return res.status(400).json({ error: "Нууц үг 6 орноос дээш байх ёстой" });
    }

    const user = await prisma.user.findUnique({ where: { id: userId } });

    if (!user) {
      return res.status(404).json({ error: "Хэрэглэгч олдсонгүй" });
    }

    // Check if user already has a password (not a Google user)
    if (user.password && user.password.trim() !== "") {
      return res.status(400).json({ error: "Та аль хэдийн нууц үгтэй байна" });
    }

    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    const updatedUser = await prisma.user.update({
      where: { id: userId },
      data: { password: hashedPassword },
      select: {
        id: true,
        username: true,
        email: true,
        hasPassword: true,
      }
    });

    res.json({ 
      message: "Нууц үг амжилттай үүсгэгдлээ",
      user: updatedUser 
    });
  } catch (error) {
    console.error("Set password error:", error);
    res.status(500).json({ error: "Нууц үг үүсгэхэд алдаа гарлаа" });
  }
};

exports.sendDeleteAccountEmail = async (req, res) => {
  try {
    const userId = req.user.id;
    const nodemailer = require('nodemailer');

    const user = await prisma.user.findUnique({ where: { id: userId } });
    if (!user) {
      return res.status(404).json({ error: "Хэрэглэгч олдсонгүй" });
    }

    // Generate 6-digit OTP
    const deleteOtp = Math.floor(100000 + Math.random() * 900000).toString();
    const otpExpiry = new Date(Date.now() + 10 * 60 * 1000); // 10 minutes

    // Store OTP in database
    await prisma.user.update({
      where: { id: userId },
      data: {
        otp: deleteOtp,
        otpExpires: otpExpiry,
      }
    });

    // Send OTP via email
    const transporter = nodemailer.createTransport({
      service: 'gmail',
      auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASS,
      }
    });

    await transporter.sendMail({
      from: process.env.EMAIL_USER,
      to: user.email,
      subject: "Аккаунт устгах баталгаажуулах код",
      html: `
        <h2>Аккаунт устгах баталгаажуулах код</h2>
        <p>Таны аккаунтыг устгахын тулд доорх код ашигла:</p>
        <h1 style="font-size: 32px; letter-spacing: 5px; color: #d32f2f;">${deleteOtp}</h1>
        <p>Энэ код 10 минутын хугацаатай хүчинтэй байна.</p>
        <p>Хэрэв та энэ үйл ажиллагаа авахгүй байсан бол энэ имэйлийг үл тоомсорло.</p>
      `
    });

    res.json({ message: "Баталгаажуулах код имэйл хаягруу илгээлээ" });
  } catch (error) {
    console.error("Send delete email error:", error);
    res.status(500).json({ error: "Имэйл илгээхэд алдаа гарлаа" });
  }
};

exports.verifyAndDeleteAccount = async (req, res) => {
  try {
    const userId = req.user.id;
    const { otp, password, newPassword } = req.body;

    if (!otp) {
      return res.status(400).json({ error: "OTP код шаардлагатай" });
    }

    // Find user and verify OTP
    const user = await prisma.user.findUnique({ where: { id: userId } });
    if (!user) {
      return res.status(404).json({ error: "Хэрэглэгч олдсонгүй" });
    }

    // Check OTP validity
    if (user.otp !== otp) {
      return res.status(400).json({ error: "OTP код буруу байна" });
    }

    // Check OTP expiry
    if (!user.otpExpires || new Date() > user.otpExpires) {
      return res.status(400).json({ error: "OTP кодын хугацаа дууссан байна" });
    }

    // If user has password (email/password auth), verify it
    if (user.password) {
      if (!password) {
        return res.status(400).json({ error: "Нууц үг шаардлагатай" });
      }

      const isMatch = await bcrypt.compare(password, user.password);
      if (!isMatch) {
        return res.status(400).json({ error: "Нууц үг буруу байна" });
      }
    } else if (newPassword) {
      // If no password and newPassword provided (Google auth user setting password)
      if (newPassword.length < 6) {
        return res.status(400).json({ error: "Нууц үг дор хаяж 6 оронтой байх ёстой" });
      }

      const salt = await bcrypt.genSalt(10);
      const hashedPassword = await bcrypt.hash(newPassword, salt);
      
      // Update user with new password before deletion
      // (This is optional, we can just allow deletion without it)
      // For now, we'll allow deletion even if they didn't set a password
    }
    // If no password and no newPassword, it's Google auth - OTP is sufficient

    // Delete all related data first (documents, folders, shares)
    await prisma.document.deleteMany({ where: { ownerId: userId } });
    await prisma.folder.deleteMany({ where: { ownerId: userId } });
    await prisma.share.deleteMany({ where: { userId: userId } });

    // Delete user
    await prisma.user.delete({ where: { id: userId } });

    console.log(`User ${userId} account deleted via email verification`);
    res.json({ message: "Аккаунт амжилттай устгагдлаа" });
  } catch (error) {
    console.error("Verify and delete account error:", error);
    res.status(500).json({ error: "Аккаунт устгахэд алдаа гарлаа" });
  }
};