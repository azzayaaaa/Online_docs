const Y = require('yjs');
const syncProtocol = require('y-protocols/dist/sync.cjs');
const encoding = require('lib0/dist/encoding.cjs');
const decoding = require('lib0/dist/decoding.cjs');
const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();
const docs = new Map();

const setupWSConnection = async (conn, req) => {
  conn.binaryType = 'arraybuffer';
  
  const url = new URL(req.url, `http://${req.headers.host}`);
  const pathname = url.pathname.split('/').filter(Boolean).pop();
  
  const docName = pathname.startsWith('document-') 
    ? pathname.substring('document-'.length)
    : pathname;
  
  const rawUserId = url.searchParams.get('userId');

  const userId = parseInt(rawUserId) || 1; 

  console.log(`New WS connection attempt. Room: ${docName}, UserID: ${userId}`);

  if (!docName || docName === 'undefined') {
    conn.close(1008, "Invalid room name");
    return;
  }

  let docEntry = docs.get(docName);

  if (!docEntry) {
    const doc = new Y.Doc();
    docEntry = { 
      doc, 
      conns: new Set(), 
      _updateHandlerAttached: false,
      saveTimeout: null 
    };
    docs.set(docName, docEntry);

    try {
      const savedDoc = await prisma.document.findUnique({ where: { id: docName } });
      if (savedDoc && savedDoc.content !== null && savedDoc.content !== undefined && savedDoc.content !== '') {
        const uint8Content = new Uint8Array(Buffer.from(savedDoc.content, 'base64'));
        Y.applyUpdate(doc, uint8Content);
        console.log(`Document loaded from DB: ${docName}`);
      } else {
        doc.getXmlFragment('content');
        console.log(`New document initialized: ${docName}`);
      }
    } catch (err) {
      console.error("❌ DB Load Error:", err);
    }
  }

  if (!docEntry._updateHandlerAttached) {
    docEntry._updateHandlerAttached = true;

    docEntry.doc.on('update', (update, origin) => {
      docEntry.conns.forEach((c) => {
        if (c !== origin && c.readyState === 1) {
          const encoder = encoding.createEncoder();
          encoding.writeUint8(encoder, 0);
          syncProtocol.writeUpdate(encoder, update);
          c.send(encoding.toUint8Array(encoder));
        }
      });

      clearTimeout(docEntry.saveTimeout);
      docEntry.saveTimeout = setTimeout(async () => {
        const state = Y.encodeStateAsUpdate(docEntry.doc);
        const base64Content = Buffer.from(state).toString('base64');
        
        try {
          // Only update existing documents - if document doesn't exist yet, skip
          const existingDoc = await prisma.document.findUnique({
            where: { id: docName }
          });
          
          if (existingDoc) {
            await prisma.document.update({
              where: { id: docName },
              data: { content: base64Content }
            });
            console.log(`💾 Auto-save Success: ${docName}`);
          }
        } catch (err) {
          console.debug(`Could not save document ${docName}: ${err.message}`);
        }
      }, 1000);
    });
  }

  docEntry.conns.add(conn);

  const encoder = encoding.createEncoder();
  encoding.writeUint8(encoder, 0);
  syncProtocol.writeSyncStep1(encoder, docEntry.doc);
  conn.send(encoding.toUint8Array(encoder));

  conn.on('message', (message) => {
    try {
      const decoder = decoding.createDecoder(new Uint8Array(message));
      const messageType = decoding.readUint8(decoder);
      if (messageType === 0) {
        const replyEncoder = encoding.createEncoder();
        encoding.writeUint8(replyEncoder, 0);
        syncProtocol.readSyncMessage(decoder, replyEncoder, docEntry.doc, conn);
        if (encoding.length(replyEncoder) > 1) {
          conn.send(encoding.toUint8Array(replyEncoder));
        }
      }
    } catch (err) {
      console.error("❌ WS Message Error:", err);
    }
  });

  conn.on('close', async () => {
    if (docEntry.saveTimeout) {
      clearTimeout(docEntry.saveTimeout);
      const state = Y.encodeStateAsUpdate(docEntry.doc);
      try {
        // Check if document exists before trying to update
        const existingDoc = await prisma.document.findUnique({
          where: { id: docName }
        });
        
        if (existingDoc) {
          await prisma.document.update({
            where: { id: docName },
            data: { content: Buffer.from(state).toString('base64') }
          });
          console.log(`💾 Final Save on Close: ${docName}`);
        }
      } catch (e) { 
        console.debug(`⚠️ Could not save on close for ${docName}: ${e.message}`);
      }
    }
    docEntry.conns.delete(conn);
    if (docEntry.conns.size === 0) {
      docEntry.doc.destroy();
      docs.delete(docName);
    }
  });
};

module.exports = { setupWSConnection };