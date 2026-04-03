const puppeteer = require('puppeteer');
const prisma = require('../config/db');

exports.exportToPDF = async (req, res) => {
  try {
    const { documentId } = req.params;
    
    const document = await prisma.document.findUnique({
      where: { id: documentId }
    });
    
    if (!document) {
      return res.status(404).json({ success: false, error: 'Document not found' });
    }
    
    const browser = await puppeteer.launch({
      args: ['--no-sandbox', '--disable-setuid-sandbox'],
      headless: 'new'
    });
    
    const page = await browser.newPage();
    
    const extractText = (node) => {
      if (node.type === 'text') return node.text;
      if (node.content) return node.content.map(extractText).join('');
      return '';
    };
    
    const contentHtml = document.content?.content?.map(extractText).join('') || '';
    
    const html = `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="UTF-8">
        <title>${document.title}</title>
        <style>
          body {
            font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
            margin: 40px;
            line-height: 1.6;
          }
          h1 { color: #333; margin-top: 0; }
          .content {
            max-width: 800px;
            margin: 0 auto;
          }
          p { margin: 1em 0; }
          ul, ol { margin: 1em 0; padding-left: 2em; }
          code {
            background: #f4f4f4;
            padding: 2px 4px;
            border-radius: 4px;
            font-family: monospace;
          }
          pre {
            background: #f4f4f4;
            padding: 1em;
            border-radius: 8px;
            overflow-x: auto;
          }
          table {
            border-collapse: collapse;
            width: 100%;
            margin: 1em 0;
          }
          th, td {
            border: 1px solid #ddd;
            padding: 8px;
            text-align: left;
          }
          th {
            background-color: #f2f2f2;
          }
        </style>
      </head>
      <body>
        <div class="content">
          <h1>${document.title}</h1>
          <div>${contentHtml || '<p>No content</p>'}</div>
        </div>
      </body>
      </html>
    `;
    
    await page.setContent(html);
    
    const pdf = await page.pdf({
      format: 'A4',
      printBackground: true,
      margin: { top: '20mm', bottom: '20mm', left: '20mm', right: '20mm' }
    });
    
    await browser.close();
    
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="${document.title.replace(/[^a-z0-9]/gi, '_')}.pdf"`);
    res.send(pdf);
    
  } catch (error) {
    console.error('PDF export error:', error);
    res.status(500).json({ success: false, error: error.message });
  }
};