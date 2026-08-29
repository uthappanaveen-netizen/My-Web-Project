const express = require('express');
const mysql = require('mysql2');
const cors = require('cors');

const app = express();
// Render assigns a dynamic cloud port; defaults to 3000 during local validation tests
const PORT = process.env.PORT || 3000; 

// --- PLATFORM MIDDLEWARE LAYOUT ---
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// --- 1. CLOUD DATABASE PERSISTENCE LAYER ---
const db = mysql.createConnection({
    host: process.env.DB_HOST,
    port: process.env.DB_PORT || 3306,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
    ssl: {
        rejectUnauthorized: false // Necessary configuration parameter for cloud gateway tunnels
    }
});

db.connect((err) => {
    if (err) {
        console.error('❌ Cloud DB connection failed: ' + err.stack);
        return;
    }
    console.log('✅ Connected to Cloud MySQL Database successfully!');
});

// --- 2. PUBLIC INTAKE ROUTE (POST METHOD) ---
app.post('/submit-form', (req, res) => {
    const { customer_name, customer_email, chosen_service, customer_message } = req.body;

    const sqlQuery = `INSERT INTO customer_requests (customer_name, customer_email, chosen_service, customer_message) VALUES (?, ?, ?, ?)`;
    const values = [customer_name, customer_email, chosen_service, customer_message];

    db.query(sqlQuery, values, (err, result) => {
        if (err) {
            console.error('❌ SQL entry log insertion failed:', err);
            return res.status(500).send('Error saving your database logs.');
        }
        res.send('<h1>🎉 Request Received! Your data was successfully saved to the cloud database.</h1>');
    });
});

// --- 3. PRIVATE ADMIN DATA PLATFORM PANEL (GET METHOD - RESOLVES 405 BLOCKS) ---
app.get('/secret-admin-view', (req, res) => {
    db.query('SELECT * FROM customer_requests ORDER BY id DESC', (err, rows) => {
        if (err) {
            console.error('❌ Failed to select logs:', err);
            return res.status(500).send('Error loading backend repository contents.');
        }

        // Parse row values cleanly into table grid fragments
        let tableRows = rows.map(row => `
            <tr>
                <td>${row.id}</td>
                <td><strong>${row.customer_name}</strong></td>
                <td><a href="mailto:${row.customer_email}">${row.customer_email}</a></td>
                <td><span class="badge">${row.chosen_service}</span></td>
                <td>${row.customer_message || '<em>No message left</em>'}</td>
                <td>${new Date(row.date_received).toLocaleString()}</td>
            </tr>
        `).join('');

        // Generate complete administrative dashboard theme frame
        let htmlLayout = `
            <!DOCTYPE html>
            <html>
            <head>
                <title>Admin Panel - Customer Submissions</title>
                <meta charset="UTF-8">
                <style>
                    body { font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; padding: 40px; background: #f4f6f9; color: #333; margin: 0; }
                    .container { max-width: 1200px; margin: 0 auto; }
                    h2 { color: #007BFF; margin-bottom: 5px; }
                    p { color: #666; margin-bottom: 25px; }
                    table { width: 100%; border-collapse: collapse; background: white; border-radius: 8px; overflow: hidden; box-shadow: 0 4px 12px rgba(0,0,0,0.05); }
                    th, td { padding: 15px; border-bottom: 1px solid #eee; text-align: left; }
                    th { background-color: #007BFF; color: white; font-weight: 600; text-transform: uppercase; font-size: 13px; }
                    tr:hover { background-color: #f8fbff; }
                    .badge { background: #e1f0ff; color: #007BFF; padding: 5px 10px; border-radius: 4px; font-weight: bold; font-size: 13px; }
                    em { color: #aaa; }
                </style>
            </head>
            <body>
                <div class="container">
                    <h2>📋 Live Customer Request Logs</h2>
                    <p>This dashboard pulls entries straight from your cloud database repository layout. Refresh the browser tab anytime to query new rows.</p>
                    <table>
                        <thead>
                            <tr>
                                <th>ID</th>
                                <th>Customer Name</th>
                                <th>Email Address</th>
                                <th>Service Requested</th>
                                <th>Message Details</th>
                                <th>Date Logged</th>
                            </tr>
                        </thead>
                        <tbody>
                            ${tableRows.length > 0 ? tableRows : '<tr><td colspan="6" style="text-align:center; padding: 30px; color: #999;">No requests registered in the database grid logs yet.</td></tr>'}
                        </tbody>
                    </table>
                </div>
            </body>
            </html>
        `;
        res.send(htmlLayout);
    });
});

// --- ENGINE INITIALIZATION LINK ---
app.listen(PORT, () => {
    console.log(`🚀 Server running on cloud port ${PORT}`);
});
