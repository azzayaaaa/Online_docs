const express = require('express');
const passport = require('passport');
const router = express.Router();
const userController = require('../controllers/userController');
const authMiddleware = require('../middlewares/authMiddleware');


router.get('/google', passport.authenticate('google', {
  scope: ['profile', 'email']
}));


router.get('/google/callback', 
  passport.authenticate('google', { session: false, failureRedirect: 'http://localhost:5173/login' }),
  (req, res) => {
    const token = req.user.token;

    res.redirect(`http://localhost:5173/login-success?token=${token}`);
  }
);

router.get('/me', authMiddleware, userController.getMe);

router.put('/profile', authMiddleware, userController.updateProfile);

router.put('/notifications', authMiddleware, userController.updateNotifications);

router.put('/avatar', authMiddleware, userController.updateAvatar);

router.put('/set-password', authMiddleware, userController.setGoogleUserPassword);

router.post('/send-delete-email', authMiddleware, userController.sendDeleteAccountEmail);

router.post('/verify-delete-account', authMiddleware, userController.verifyAndDeleteAccount);

router.delete('/account', authMiddleware, userController.deleteAccount);

module.exports = router;