const prisma = require('../config/db');
const crypto = require('crypto');

const generateShareToken = () => {
  return crypto.randomBytes(16).toString('hex');
};

exports.shareDocument = async (req, res) => {
  try {
    const { documentId } = req.params;
    const { email, permission } = req.body;
    
    const user = await prisma.user.findUnique({
      where: { email }
    });
    
    if (!user) {
      return res.status(404).json({ success: false, error: 'User not found' });
    }
    
    const existing = await prisma.share.findFirst({
      where: {
        documentId,
        userId: user.id
      }
    });
    
    if (existing) {
      return res.status(400).json({ success: false, error: 'Already shared with this user' });
    }
    
    const share = await prisma.share.create({
      data: {
        documentId,
        userId: user.id,
        permission
      }
    });
    
    res.json({ success: true, share });
  } catch (error) {
    console.error('Share document error:', error);
    res.status(500).json({ success: false, error: error.message });
  }
};

exports.generateShareLink = async (req, res) => {
  try {
    const { documentId } = req.params;
    const userId = parseInt(req.user.id);

    const document = await prisma.document.findUnique({
      where: { id: documentId }
    });

    if (!document) {
      return res.status(404).json({ success: false, error: 'Document not found' });
    }

    if (document.ownerId !== userId) {
      return res.status(403).json({ success: false, error: 'You can only share your own documents' });
    }

    let shareToken = document.shareToken;
    if (!shareToken) {
      shareToken = generateShareToken();
      await prisma.document.update({
        where: { id: documentId },
        data: { shareToken, isPublic: true }
      });
    }

    const shareLink = `${process.env.FRONTEND_URL || 'http://localhost:5173'}/share/${shareToken}`;
    res.json({ success: true, shareLink, shareToken });
  } catch (error) {
    console.error('Generate share link error:', error);
    res.status(500).json({ success: false, error: error.message });
  }
};

exports.revokeShareLink = async (req, res) => {
  try {
    const { documentId } = req.params;
    const userId = parseInt(req.user.id);

    const document = await prisma.document.findUnique({
      where: { id: documentId }
    });

    if (!document) {
      return res.status(404).json({ success: false, error: 'Document not found' });
    }

    if (document.ownerId !== userId) {
      return res.status(403).json({ success: false, error: 'You can only manage your own documents' });
    }

    await prisma.document.update({
      where: { id: documentId },
      data: { shareToken: null, isPublic: false }
    });

    res.json({ success: true, message: 'Share link revoked' });
  } catch (error) {
    console.error('Revoke share link error:', error);
    res.status(500).json({ success: false, error: error.message });
  }
};

exports.getSharedUsers = async (req, res) => {
  try {
    const { documentId } = req.params;
    const userId = req.user?.id;

    if (!documentId) {
      return res.status(400).json({ success: false, error: 'Document id is required' });
    }

    const document = await prisma.document.findUnique({ where: { id: documentId } });
    if (!document) {
      return res.status(404).json({ success: false, error: 'Document not found' });
    }

    // only owner or shared user can view shared users
    const isOwner = userId && document.ownerId === userId;
    const shareRecord = await prisma.share.findFirst({ where: { documentId, userId } });
    if (!isOwner && !shareRecord) {
      return res.status(403).json({ success: false, error: 'Forbidden to view shared users' });
    }

    const shares = await prisma.share.findMany({
      where: { documentId },
      include: {
        user: {
          select: {
            id: true,
            email: true,
            username: true,
            name: true
          }
        }
      }
    });

    res.json({ success: true, shares });
  } catch (error) {
    console.error('Get shared users error:', error?.message || error);
    res.status(500).json({ success: false, error: error.message || 'Internal server error' });
  }
};

exports.updateShare = async (req, res) => {
  try {
    const { shareId } = req.params;
    const { permission } = req.body;
    
    const share = await prisma.share.update({
      where: { id: shareId },
      data: { permission }
    });
    
    res.json({ success: true, share });
  } catch (error) {
    console.error('Update share error:', error);
    res.status(500).json({ success: false, error: error.message });
  }
};

exports.removeShare = async (req, res) => {
  try {
    const { shareId } = req.params;
    
    await prisma.share.delete({
      where: { id: shareId }
    });
    
    res.json({ success: true, message: 'Share removed' });
  } catch (error) {
    console.error('Remove share error:', error);
    res.status(500).json({ success: false, error: error.message });
  }
};