const prisma = require('../config/db');

const persistUpdate = async (docName, update) => {
  await prisma.document.upsert({
    where: { id: docName },
    update: { content: update },
    create: { id: docName, content: update, userId: 1 } 
  });
};

module.exports = { persistUpdate };