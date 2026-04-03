const jwt = require('jsonwebtoken');
const prisma = require('../config/db');

const authMiddleware = async (req, res, next) => {
  try {
    let token = null;
    const authHeader = req.headers.authorization;

    if (authHeader && authHeader.startsWith('Bearer ')) {
      token = authHeader.split(' ')[1];
    } 
    else if (req.query && req.query.token) {
      token = req.query.token;
    }

    if (!token) {
      return res.status(401).json({ error: "Нэвтрэх шаардлагатай", code: "NO_TOKEN" });
    }

    let decoded;
    try {
      decoded = jwt.verify(token, process.env.JWT_SECRET);
    } catch (jwtErr) {
      return res.status(403).json({ error: "Хүчингүй эсвэл дууссан токен", code: "INVALID_TOKEN" });
    }

    const user = await prisma.user.findUnique({
      where: { id: parseInt(decoded.id) },
      select: { id: true, email: true, username: true, isVerified: true }
    });

    if (!user) {
      return res.status(403).json({ error: "Хэрэглэгч олдсонгүй", code: "USER_NOT_FOUND" });
    }

    req.user = { 
      id: user.id, 
      email: user.email, 
      username: user.username,
      isVerified: user.isVerified
    };
    
    next();
  } catch (err) {
    console.error("Auth middleware error:", err.message);
    return res.status(500).json({ error: "Сервер дээр алдаа гарлаа", code: "SERVER_ERROR" });
  }
};

module.exports = authMiddleware;