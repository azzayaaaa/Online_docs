const passport = require('passport');
const GoogleStrategy = require('passport-google-oauth20').Strategy;
const prisma = require('./db');

const PORT = process.env.PORT || 5000;
const BASE_URL = process.env.BASE_URL || `http://localhost:${PORT}`;

passport.use(new GoogleStrategy({
    clientID: process.env.GOOGLE_CLIENT_ID,
    clientSecret: process.env.GOOGLE_CLIENT_SECRET,
    callbackURL: `${BASE_URL}/api/auth/google/callback`,
    passReqToCallback: true
  },
  async (req, accessToken, refreshToken, profile, done) => {
    try {
      const email = profile.emails[0].value;
      const mode = req.query.state; 

      let user = await prisma.user.findUnique({ 
        where: { email: email } 
      });

      // REGISTER MODE: Check if email already exists
      if (mode === 'register' && user) {
        return done(null, false, { message: "Энэ имэйл хаяг аль хэдийн бүртгэгдсэн байна. Нэвтрээ гэхэ үү." });
      }

      // LOGIN MODE: User must exist
      if (mode === 'login' && !user) {
        return done(null, false, { message: "Бүртгэлгүй хэрэглэгч байна. Эхлээд бүртгүүлнэ үү." });
      }

      // CREATE NEW USER for register mode
      if (!user) {
        user = await prisma.user.create({
          data: {
            username: profile.displayName || email.split('@')[0],
            email: email,
            password: "",
            isVerified: true
          }
        });
      }

      // Flag to indicate if password needs to be set
      user.needsPasswordSetup = !user.password || user.password.trim() === "";
      return done(null, user);
    } catch (err) {
      return done(err, null);
    }
  }
));

module.exports = passport;