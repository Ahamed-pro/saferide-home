const { db, admin } = require('../config/db');


exports.sendMessage = async (req, res) => {
  try {
    const { name, email, subject, message } = req.body;
    if (!name || !email || !message) {
      return res.status(400).json({ message: 'Name, email, and message are required.' });
    }

    const userId = req.user?.id || null;

    await db.collection('contact_messages').add({
      user_id: userId,
      name: name.trim(),
      email: email.trim().toLowerCase(),
      subject: subject?.trim() || null,
      message: message.trim(),
      status: 'new',
      created_at: admin.firestore.FieldValue.serverTimestamp(),
    });

    res.status(201).json({ message: "Thanks — we've received your message and will get back to you soon." });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Could not send your message. Please try again.', error: err.message });
  }
};