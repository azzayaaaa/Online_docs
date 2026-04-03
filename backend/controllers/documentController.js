const Y = require('yjs');
const puppeteer = require('puppeteer');
const prisma = require('../config/db');

function escapeHtml(text) {
    if (typeof text !== 'string') return '';
    return text.replace(/[&<>"']/g, m => ({
        '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    }[m]));
}

function extractNodeToHtml(node) {
    if (!node) return '';
    if (node instanceof Y.XmlText || node instanceof Y.Text) {
        return escapeHtml(node.toString());
    }
    if (node instanceof Y.XmlElement) {
        const tag = node.nodeName;
        const attrs = node.getAttributes();
        const tagMap = {
            'heading': `h${attrs.level || 1}`,
            'bulletList': 'ul',
            'orderedList': 'ol',
            'listItem': 'li',
            'codeBlock': 'pre',
            'code': 'code',
            'paragraph': 'p',
            'blockquote': 'blockquote',
            'hardBreak': 'br',
            'image': 'img',
            'table': 'table',
        };
        
        let childHtml = '';
        
        for (let i = 0; i < node.length; i++) {
            const child = node.getChild(i);
            childHtml += extractNodeToHtml(child);
        }
        
        const htmlTag = tagMap[tag];
        if (!htmlTag) {
            return childHtml;
        }
        
        return `<${htmlTag}>${childHtml}</${htmlTag}>`;
    }
    return '';
}

function extractXmlFragmentToHtml(xmlFragment) {
    if (!xmlFragment) return '';
    let html = '';
    try {
        for (let i = 0; i < xmlFragment.length; i++) {
            const child = xmlFragment.getChild(i);
            const extracted = extractNodeToHtml(child);
            if (extracted) html += extracted;
        }
    } catch (e) {
        console.error('Error extracting XML fragment:', e);
        // Fallback: try to get raw text
        try {
            html = xmlFragment.toString();
        } catch (e2) {
        }
    }
    return html;
}

// 1. PDF Экспортлох
exports.exportPDF = async (req, res) => {
    let browser = null;
    try {
        const { id } = req.params;
        const userId = parseInt(req.user.id);

        const doc = await prisma.document.findFirst({
            where: {
                id,
                OR: [{ ownerId: userId }, { shares: { some: { userId: userId } } }]
            }
        });

        if (!doc) return res.status(404).json({ success: false, error: 'Document not found' });

        let textContent = '';
        if (doc.content && doc.content.length > 0) {
            try {
                const buffer = Buffer.from(doc.content, 'base64');
                const ydoc = new Y.Doc();
                Y.applyUpdate(ydoc, new Uint8Array(buffer));

                // Try to extract from the 'content' field (TipTap Collaboration default)
                const contentFragment = ydoc.getXmlFragment('content');
                if (contentFragment && contentFragment.length > 0) {
                    textContent = extractXmlFragmentToHtml(contentFragment);
                }
                
                // Fallback: try other common fragment names
                if (!textContent) {
                    const fragments = ['default', 'prosemirror', 'doc'];
                    for (const key of fragments) {
                        const fragment = ydoc.getXmlFragment(key);
                        if (fragment && fragment.length > 0) {
                            textContent = extractXmlFragmentToHtml(fragment);
                            if (textContent) break;
                        }
                    }
                }
                
                ydoc.destroy();
            } catch (parseError) {
                console.error('Content parsing error:', parseError);
                textContent = '';
            }
        }

        browser = await puppeteer.launch({ args: ['--no-sandbox'], headless: 'new' });
        const page = await browser.newPage();
        const html = `
            <html>
                <head>
                    <meta charset="UTF-8">
                    <style>
                        body { font-family: sans-serif; margin: 40px; line-height: 1.6; color: #333; }
                        h1 { border-bottom: 2px solid #3b82f6; padding-bottom: 10px; }
                        p { margin-bottom: 10px; }
                        h1, h2, h3, h4, h5, h6 { margin-top: 1.5em; margin-bottom: 0.5em; }
                        ul, ol { margin: 1em 0; padding-left: 2em; }
                        li { margin: 0.5em 0; }
                        code { background: #f4f4f4; padding: 2px 6px; border-radius: 3px; font-family: monospace; }
                        pre { background: #f4f4f4; padding: 12px; border-radius: 6px; overflow-x: auto; }
                        table { border-collapse: collapse; width: 100%; margin: 1em 0; }
                        th, td { border: 1px solid #ddd; padding: 8px; text-align: left; }
                        th { background-color: #f2f2f2; font-weight: bold; }
                        blockquote { border-left: 4px solid #3b82f6; padding-left: 1em; margin: 1em 0; color: #666; }
                    </style>
                </head>
                <body>
                    <h1>${escapeHtml(doc.title || 'Untitled')}</h1>
                    <div>${textContent || '<p><em>No content yet. Start editing to add content to your document.</em></p>'}</div>
                </body>
            </html>`;

        await page.setContent(html, { waitUntil: 'networkidle0' });
        const pdf = await page.pdf({ format: 'A4', printBackground: true });

        res.setHeader('Content-Type', 'application/pdf');
        res.setHeader('Content-Disposition', `attachment; filename="${encodeURIComponent(doc.title || 'doc')}.pdf"`);
        res.send(pdf);
    } catch (error) {
        console.error('PDF export error:', error);
        res.status(500).json({ success: false, error: error.message });
    } finally {
        if (browser) await browser.close();
    }
};

exports.getDocuments = async (req, res) => {
  try {
    const userId = parseInt(req.user.id);
    const { folderId } = req.query; 

    let whereClause = {
      OR: [
        { ownerId: userId },
        { shares: { some: { userId: userId } } }
      ]
    };

    if (folderId) {
      whereClause.folderId = parseInt(folderId);
    }

    const documents = await prisma.document.findMany({
      where: whereClause,
      orderBy: { updatedAt: 'desc' }
    });

    return res.json({ success: true, documents });
  } catch (error) {
    return res.status(500).json({ success: false, error: error.message });
  }
};

// 3. Create new document
exports.createDocument = async (req, res) => {
  let emptyYdoc = null;
  try {
    const userId = parseInt(req.user.id);
    const { title, folderId } = req.body;

    const user = await prisma.user.findUnique({
      where: { id: userId }
    });

    if (!user) {
      return res.status(404).json({ success: false, error: 'User not found. Please log in again.' });
    }

    const cleanFolderId = folderId ? parseInt(folderId) : null;

    emptyYdoc = new Y.Doc();
    emptyYdoc.getXmlFragment('content');
    const initialContent = Buffer.from(Y.encodeStateAsUpdate(emptyYdoc)).toString('base64');
    const document = await prisma.document.create({
      data: {
        title: title || 'Untitled Document',
        ownerId: userId,
        folderId: cleanFolderId,
        content: initialContent
      }
    });

    console.log(`Document created: ${document.id} for user ${userId}`);
    return res.json({ success: true, document });
  } catch (error) {
    console.error('Error creating document:', error.message);
    return res.status(500).json({ success: false, error: error.message });
  } finally {
    if (emptyYdoc) emptyYdoc.destroy();
  }
};

// 4. ID-аар баримт авах
exports.getDocumentById = async (req, res) => {
    try {
        const { id } = req.params;
        const { shared } = req.query;
        
        if (shared === 'true') {
            const document = await prisma.document.findUnique({
                where: { id }
            });
        
            if (!document) return res.status(404).json({ success: false, error: "Document not found" });
            return res.json({ success: true, document });
        }
        
        const userId = parseInt(req.user.id);
        const document = await prisma.document.findFirst({
            where: {
                id,
                OR: [{ ownerId: userId }, { shares: { some: { userId: userId } } }]
            }
        });
        if (!document) return res.status(404).json({ success: false, error: "Document not found" });
        return res.json({ success: true, document });
    } catch (error) {
        return res.status(500).json({ success: false, error: error.message });
    }
};

// 5. Гарчиг шинэчлэх
exports.updateDocumentTitle = async (req, res) => {
    try {
        const { id } = req.params;
        const { title } = req.body;
        const updated = await prisma.document.update({
            where: { id },
            data: { title }
        });
        return res.json({ success: true, document: updated });
    } catch (error) {
        return res.status(500).json({ success: false, error: error.message });
    }
};

// 6. Агуулга шинэчлэх (Yjs Binary)
exports.updateDocumentContent = async (req, res) => {
    try {
        const { id } = req.params;
        const { content } = req.body;
        const updated = await prisma.document.update({
            where: { id },
            data: { content }
        });
        return res.json({ success: true, document: updated });
    } catch (error) {
        return res.status(500).json({ success: false, error: error.message });
    }
};

// 7. Хавтас руу зөөх
exports.moveToFolder = async (req, res) => {
    try {
        const { id } = req.params;
        const { folderId } = req.body;
        const updated = await prisma.document.update({
            where: { id },
            data: { folderId: folderId ? parseInt(folderId) : null }
        });
        return res.json({ success: true, document: updated });
    } catch (error) {
        return res.status(500).json({ success: false, error: error.message });
    }
};

// 8. Устгах
exports.deleteDocument = async (req, res) => {
    try {
        const { id } = req.params;
        await prisma.document.delete({ where: { id } });
        return res.json({ success: true, message: "Document deleted successfully" });
    } catch (error) {
        return res.status(500).json({ success: false, error: error.message });
    }
};

// 9. Share token-с баримт авах (Public document)
exports.getDocumentByShareToken = async (req, res) => {
    try {
        const { shareToken } = req.params;
        
        const document = await prisma.document.findUnique({
            where: { shareToken }
        });
        
        if (!document) {
            return res.status(404).json({ success: false, error: 'Document not found' });
        }
        
        if (!document.isPublic) {
            return res.status(403).json({ success: false, error: 'This document is not publicly shared' });
        }
        
        return res.json({ success: true, document });
    } catch (error) {
        return res.status(500).json({ success: false, error: error.message });
    }
};

// 10. Бүх баримтыг устгах
exports.deleteAllDocuments = async (req, res) => {
    try {
        const userId = parseInt(req.user.id);
        await prisma.document.deleteMany({ where: { ownerId: userId } });
        return res.json({ success: true, message: "All documents deleted" });
    } catch (error) {
        return res.status(500).json({ success: false, error: error.message });
    }
};