const prisma = require('../config/db');

exports.getFolders = async (req, res) => {
  try {
    const userId = parseInt(req.user.id);
    const folders = await prisma.folder.findMany({
      where: { ownerId: userId },
      include: {
        _count: { select: { documents: true } }
      },
      orderBy: { createdAt: 'desc' }
    });
    res.json({ success: true, folders });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
};

exports.createFolder = async (req, res) => {
  try {
    const { name } = req.body;
    const userId = parseInt(req.user.id);
    const folder = await prisma.folder.create({
      data: {
        name: name || "New Folder",
        ownerId: userId
      }
    });
    res.json({ success: true, folder });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
};


exports.updateFolder = async (req, res) => {
  try {
    const { id } = req.params;
    const { name } = req.body;
    const folder = await prisma.folder.update({
      where: { id: parseInt(id) },
      data: { name: name || "Untitled Folder" }
    });
    res.json({ success: true, folder });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
};


exports.deleteFolder = async (req, res) => {
  try {
    const { id } = req.params;
    await prisma.folder.delete({
      where: { id: parseInt(id) }
    });
    res.json({ success: true, message: "Folder deleted successfully" });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
};