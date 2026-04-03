const express = require('express');
const router = express.Router();
const documentController = require('../controllers/documentController');
const versionController = require('../controllers/versionController');
const shareController = require('../controllers/shareController');
const authMiddleware = require('../middlewares/authMiddleware');

router.use(authMiddleware);

const safe = (method, path, controller, func) => {
  if (controller && typeof controller[func] === 'function') {
    router[method](path, controller[func]);
  } else {
    console.warn(`Warning: ${func} is not defined in controller.`);
  }
};

// DOCUMENT ROUTES
safe('delete', '/all', documentController, 'deleteAllDocuments');
safe('get', '/', documentController, 'getDocuments');
safe('post', '/', documentController, 'createDocument');
safe('get', '/:id/export/pdf', documentController, 'exportPDF');
safe('get', '/:id', documentController, 'getDocumentById');
safe('put', '/:id', documentController, 'updateDocumentTitle');
safe('put', '/:id/content', documentController, 'updateDocumentContent');
safe('put', '/:id/move', documentController, 'moveToFolder');
safe('delete', '/:id', documentController, 'deleteDocument');

// VERSION ROUTES
if (versionController) {
  safe('get', '/:documentId/versions', versionController, 'getVersions');
  safe('post', '/:documentId/versions/:versionId/restore', versionController, 'restoreVersion');
  safe('post', '/:documentId/versions', versionController, 'saveVersion');
}

// SHARE ROUTES
if (shareController) {
  safe('get', '/:documentId/shares', shareController, 'getSharedUsers');
  safe('post', '/:documentId/shares', shareController, 'shareDocument');
  safe('post', '/:documentId/share-link', shareController, 'generateShareLink');
  safe('delete', '/:documentId/share-link', shareController, 'revokeShareLink');
  safe('put', '/shares/:shareId', shareController, 'updateShare');
  safe('delete', '/shares/:shareId', shareController, 'removeShare');
}

module.exports = router;

module.exports = router;