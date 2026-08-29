const express = require('express');
const mysql = require('mysql2');
const cors = require('cors');

const app = express();
// Render will automatically provide a cloud port, or fallback to 3000 locally
const PORT = process.env.PORT || 3000; 

app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// 1. Configure Cloud Database credentials using environment variables for safety
const db = mysql.createConnection({
    host: process.env.DB_HOST,
    port: process.env.DB_PORT || 3306,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
    ssl: {
        rejectUnauthorized: false // Required by cloud database providers for safe transport
    }
});

db.connect((err) => {
    if (err) {
        console.error('❌ Cloud DB connection failed: ' + err.stack);
        return;
    }
    console.log('✅ Connected to Cloud MySQL Database successfully!');
});

// 2. Accept customer data from the web interface
app.post('/submit-form', (req, res) => {
    const { customer_name, customer_email, chosen_service, customer_message } = req.body;

    const sqlQuery = `INSERT INTO customer_requests (customer_name, customer_email, chosen_service, customer_message) VALUES (?, ?, ?, ?)`;
    const values = [customer_name, customer_email, chosen_service, customer_message];

    db.query(sqlQuery, values, (err, result) => {
        if (err) {
            console.error('❌ SQL insertion failed:', err);
            return res.status(500).send('Error saving your cloud request.');
        }
        res.send('<h1>🎉 Request Received! Your data was successfully saved to the cloud database.</h1>');
    });
});

app.listen(PORT, () => {
    console.log(`🚀 Server running on cloud port ${PORT}`);
});
