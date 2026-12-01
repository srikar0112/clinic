const express = require('express');
const cors = require('cors');
const sqlite3 = require('sqlite3').verbose();
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(express.json()); // Parse JSON bodies
app.use(express.static(__dirname)); // Serve static files from current directory

// Initialize SQLite database
const dbPath = path.join(__dirname, 'bookings.db');
const db = new sqlite3.Database(dbPath, (err) => {
  if (err) {
    console.error('Error opening database', err.message);
  } else {
    console.log('Connected to the SQLite database.');

    // Create bookings table if it doesn't exist
    db.run(`
      CREATE TABLE IF NOT EXISTS bookings (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        phone TEXT NOT NULL,
        service TEXT NOT NULL,
        preferred_date TEXT NOT NULL,
        message TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
      )
    `, (createErr) => {
      if (createErr) {
        console.error('Error creating table:', createErr.message);
      }
    });
  }
});

// API endpoint to handle booking submissions
app.post('/api/book', (req, res) => {
  const { name, phone, service, date, msg } = req.body;

  // Basic validation
  if (!name || !phone || !service || !date) {
    return res.status(400).json({ error: 'Please provide all required fields.' });
  }

  const sql = `INSERT INTO bookings (name, phone, service, preferred_date, message) VALUES (?, ?, ?, ?, ?)`;
  const params = [name, phone, service, date, msg || ''];

  db.run(sql, params, function (err) {
    if (err) {
      console.error('Error inserting booking:', err.message);
      return res.status(500).json({ error: 'Failed to save booking.' });
    }

    console.log(`New booking saved with ID: ${this.lastID}`);
    res.status(201).json({
      success: true,
      message: 'Booking saved successfully.',
      bookingId: this.lastID
    });
  });
});

// Start the server
app.listen(PORT, () => {
  console.log(`Server is running on http://localhost:${PORT}`);
});
