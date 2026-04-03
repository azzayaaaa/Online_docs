const prisma = require('../config/db');

exports.getVersions = async (req, res) => {
  try {
    const { documentId } = req.params;
    
    const versions = await prisma.version.findMany({
      where: { documentId },
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        createdAt: true,
        snapshot: true
      }
    });
    
    res.json({
      success: true,
      versions: versions.map(v => ({
        id: v.id,
        date: v.createdAt,
        preview: v.snapshot?.title || 'Untitled'
      }))
    });
  } catch (error) {
    console.error('Get versions error:', error);
    res.status(500).json({ success: false, error: error.message });
  }
};

exports.restoreVersion = async (req, res) => {
  try {
    const { documentId, versionId } = req.params;
    
    const version = await prisma.version.findUnique({
      where: { id: versionId },
      include: { document: true }
    });
    
    if (!version) {
      return res.status(404).json({ success: false, error: 'Version not found' });
    }
    
    const currentDocument = await prisma.document.findUnique({
      where: { id: documentId }
    });
    
    await prisma.version.create({
      data: {
        documentId,
        snapshot: currentDocument.content
      }
    });
    
    const updated = await prisma.document.update({
      where: { id: documentId },
      data: { content: version.snapshot }
    });
    
    res.json({
      success: true,
      message: 'Document restored successfully',
      document: updated
    });
  } catch (error) {
    console.error('Restore version error:', error);
    res.status(500).json({ success: false, error: error.message });
  }
};

exports.saveVersion = async (req, res) => {
  try {
    const { documentId } = req.params;
    const { snapshot } = req.body;
    
    const version = await prisma.version.create({
      data: {
        documentId,
        snapshot
      }
    });
    
    const versions = await prisma.version.findMany({
      where: { documentId },
      orderBy: { createdAt: 'desc' },
      skip: 50
    });
    
    if (versions.length > 0) {
      await prisma.version.deleteMany({
        where: {
          id: { in: versions.map(v => v.id) }
        }
      });
    }
    
    res.json({ success: true, version });
  } catch (error) {
    console.error('Save version error:', error);
    res.status(500).json({ success: false, error: error.message });
  }
};