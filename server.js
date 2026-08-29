const express = require('express');
const mysql = require('mysql2');
const cors = require('cors');

const app = express();
const PORT = process.env.PORT || 3000; 

app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// 1. Connect to Cloud Database using your environment variables
const db = mysql.createConnection({
    host: process.env.DB_HOST,
    port: process.env.DB_PORT || 3306,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
    ssl: { rejectUnauthorized: false }
});

db.connect((err) => {
    if (err) {
        console.error('❌ Cloud DB connection failed: ' + err.stack);
        return;
    }
    console.log('✅ Connected to Cloud MySQL Database successfully!');
});

// 2. Catch customer data from the web form
app.post('/submit-form', (req, res) => {
    const { customer_name, customer_email, chosen_service, customer_message } = req.body;
    const sqlQuery = `INSERT INTO customer_requests (customer_name, customer_email, chosen_service, customer_message) VALUES (?, ?, ?, ?)`;
    const values = [customer_name, customer_email, chosen_service, customer_message];

    db.query(sqlQuery, values, (err, result) => {
        if (err) {
            console.error('❌ Insertion failed:', err);
            return res.status(500).send('Error saving your request.');
        }
        res.send('<h1>🎉 Request Received! Your data was successfully saved to the cloud database.</h1>');
    });
});

// 🌟 3. SECRET ADMIN PAGE: View your database tables right in your browser!
app.get('/secret-admin-view', (req, res) => {
    db.query('SELECT * FROM customer_requests ORDER BY id DESC', (err, rows) => {
        if (err) {
            return res.status(500).send('Error fetching database logs.');
        }

        // Build a clean spreadsheet layout using HTML
        let tableRows = rows.map(row => `
            <tr>
                <td>${row.id}</td>
                <td>${row.customer_name}</td>
                <td>${row.customer_email}</td>
                <td>${row.chosen_service}</td>
                <td>${row.customer_message || ''}</td>
                <td>${new Date(row.date_received).toLocaleString()}</td>
            </tr>
        `).join('');

        let htmlLayout = `
            <html>
            <head>
                <title>Admin Panel - Customer Submissions</title>
                <style>
                    body { font-family: sans-serif; padding: 40px; background: #f4f6f9; color: #333; }
                    h2 { color: #007BFF; }
                    table { width: 100%; border-collapse: collapse; background: white; margin-top: 20px; box-shadow: 0 4px 6px rgba(0,0,0,0.05); }
                    th, td { padding: 12px; border: 1px solid #ddd; text-align: left; }
                    th { background-color: #007BFF; color: white; }
                    tr:nth-child(even) { background-color: #f9f9f9; }
                </style>
            </head>
            <body>
                <h2>📋 Live Customer Request Logs</h2>
                <p>This is your private cloud data view. Refresh the page to see new submissions.</p>
                <table>
                    <tr>
                        <th>ID</th>
                        <th>Name</th>
                        <th>Email</th>
                        <th>Service Requested</th>
                        <th>Message</th>
                        <th>Date Received</th>
                    </tr>
                    ${tableRows.length > 0 ? tableRows : '<tr><td colspan="6" style="text-align:center;">No requests received yet.</td></tr>'}
                </table>
            </body>
            </html>
        `;
        res.send(htmlLayout);
    });
});

app.listen(PORT, () => {
    console.log(`🚀 Server running on cloud port ${PORT}`);
});
