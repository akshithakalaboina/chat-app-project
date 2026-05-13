import db from "../database/db.js";

export const saveMessage = (sender, receiver, text) => {
  return new Promise((resolve, reject) => {
    const query = `
      INSERT INTO messages (sender, receiver, text)
      VALUES (?, ?, ?)
    `;

    db.run(query, [sender, receiver, text], function (err) {
      if (err) reject(err);
      else resolve(this.lastID);
    });
  });
};

export const getMessages = (receiver) => {
  return new Promise((resolve, reject) => {
    const query = `
      SELECT * FROM messages
      WHERE receiver = ?
      ORDER BY id ASC
    `;

    db.all(query, [receiver], (err, rows) => {
      if (err) reject(err);
      else resolve(rows);
    });
  });
};