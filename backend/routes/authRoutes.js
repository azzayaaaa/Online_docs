const router = require('express').Router();
const passport = require('passport');
const jwt = require('jsonwebtoken');
const authController = require('../controllers/authController');
const authMiddleware = require('../middlewares/authMiddleware');

router.post('/register', authController.register);
router.post('/verify-otp', authController.verifyOTP);
router.post('/login', authController.login);
router.get('/me', authMiddleware, authController.getMe);
router.post('/forgot-password', authController.forgotPassword);
router.post('/reset-password', authController.resetPassword);

// Profile management routes
router.put('/update-profile', authMiddleware, authController.updateProfile);
router.put('/change-password', authMiddleware, authController.changePassword);
router.post('/send-email-verification', authMiddleware, authController.sendEmailVerification);
router.post('/verify-email-change', authMiddleware, authController.verifyEmailChange);
router.put('/update-notifications', authMiddleware, authController.updateNotifications);

router.get('/google', (req, res, next) => {
  const { state } = req.query;
  
  passport.authenticate('google', {
    scope: ['profile', 'email'],
    state: state,
    session: false
  })(req, res, next);
});

// Google Callback with proper error handling
const FRONTEND_URL = process.env.FRONTEND_URL || 'http://localhost:5173';

router.get('/google/callback', 
  passport.authenticate('google', { session: false }), 
  (req, res) => {
    try {
      const token = jwt.sign({ id: req.user.id }, process.env.JWT_SECRET, { expiresIn: '1d' });
      
      const user = { 
        id: req.user.id, 
        username: req.user.username, 
        email: req.user.email 
      };
      
      const encodedUser = encodeURIComponent(JSON.stringify(user));
      const needsPasswordSetup = req.user.needsPasswordSetup ? '&needsPasswordSetup=true' : '';
      
      // Log Google auth success
      if (req.user.needsPasswordSetup) {
        console.log(`✅ [201] Google registration successful - ${req.user.email}`);
      } else {
        console.log(`✅ [200] Google login successful - ${req.user.email}`);
      }
      
      res.redirect(`${FRONTEND_URL}/auth?token=${token}&user=${encodedUser}${needsPasswordSetup}`);
    } catch (err) {
      console.error(`❌ [500] Google callback error:`, err);
      res.redirect(`${FRONTEND_URL}/auth?error=${encodeURIComponent('Authentication failed')}`);
    }
  },
  // Custom failure handling
  (err, req, res, next) => {
    console.error(`❌ [401] Google auth error:`, err);
    const errorMessage = err.message || 'Authentication failed';
    res.redirect(`${FRONTEND_URL}/auth?error=${encodeURIComponent(errorMessage)}`);
  }
);

// Error handler for Google auth failures
router.get('/google/failure', (req, res) => {
  const error = req.query.error || 'Authentication failed';
  res.redirect(`${FRONTEND_URL}/auth?error=${encodeURIComponent(error)}`);
});

module.exports = router;