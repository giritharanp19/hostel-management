const express = require("express");
const mysql = require("mysql2");
const cors = require("cors");

const app = express();
app.use(cors());
app.use(express.json());

// ✅ MySQL Connection Pool
const db = mysql.createPool({
    host: "localhost",
    user: "root",
    password: "Giri@1908", // Ensure this matches your password
    database: "hostel_db"
});

// Check Connection
db.getConnection((err, conn) => {
    if (err) console.error("DB Connection Failed:", err);
    else {
        console.log("✅ Connected to MySQL");
        conn.release();
    }
});

// =======================
// 🎓 STUDENT ROUTES
// =======================

app.get("/students", (req, res) => {
    const query = `
        SELECT s.student_id, s.name, s.email, s.phone, s.address, s.room_id, r.room_number
        FROM students s LEFT JOIN rooms r ON s.room_id = r.room_id
    `;
    db.query(query, (err, result) => {
        if (err) return res.status(500).json(err);
        res.json(result);
    });
});

app.post("/addStudent", (req, res) => {
    const { name, email, phone, address, room_id } = req.body;
    if (!name || !email) return res.status(400).json({ message: "Name & Email required" });

    const insertStudent = () => {
        const query = `INSERT INTO students (name, email, phone, address, room_id) VALUES (?, ?, ?, ?, ?)`;
        db.query(query, [name, email, phone, address, room_id || null], (err) => {
            if (err) return res.status(500).json(err);
            res.json({ message: "✅ Student Added Successfully" });
        });
    };

    if (room_id) {
        const checkQuery = `SELECT r.capacity, COUNT(s.student_id) as occupied FROM rooms r LEFT JOIN students s ON r.room_id = s.room_id WHERE r.room_id = ? GROUP BY r.room_id`;
        db.query(checkQuery, [room_id], (err, result) => {
            if (err) return res.status(500).json(err);
            if (result.length > 0 && result[0].occupied >= result[0].capacity) {
                return res.status(400).json({ message: "❌ Room is full (Max 4 students)" });
            }
            insertStudent();
        });
    } else {
        insertStudent();
    }
});

// =======================
// 🏠 ROOM ROUTES
// =======================

app.get("/rooms", (req, res) => {
    const query = `
        SELECT r.room_id, r.room_number, r.capacity, COUNT(s.student_id) as occupied
        FROM rooms r LEFT JOIN students s ON r.room_id = s.room_id
        GROUP BY r.room_id ORDER BY r.room_number ASC
    `;
    db.query(query, (err, result) => {
        if (err) return res.status(500).json(err);
        res.json(result);
    });
});

// =======================
// 🛠️ SERVICE ROUTES
// =======================

// Get all services
app.get("/services", (req, res) => {
    db.query("SELECT * FROM services", (err, result) => {
        if (err) return res.status(500).json(err);
        res.json(result);
    });
});

// Add service
app.post("/addService", (req, res) => {
    const { service_name, description } = req.body;
    db.query("INSERT INTO services (service_name, description) VALUES (?, ?)", [service_name, description], (err) => {
        if (err) return res.status(500).json(err);
        res.json({ message: "✅ Service Added" });
    });
});

// =======================
// 👷 WORKER ROUTES
// =======================

// Get all workers
app.get("/workers", (req, res) => {
    db.query("SELECT * FROM workers", (err, result) => {
        if (err) return res.status(500).json(err);
        res.json(result);
    });
});

// Add worker
app.post("/addWorker", (req, res) => {
    const { name, phone, role } = req.body;
    db.query("INSERT INTO workers (name, phone, role) VALUES (?, ?, ?)", [name, phone, role], (err) => {
        if (err) return res.status(500).json(err);
        res.json({ message: "✅ Worker Added" });
    });
});

// =======================
// 📋 SERVICE ASSIGNMENT ROUTES
// =======================

// Get all assignments with Names (JOIN)
app.get("/assignments", (req, res) => {
    const query = `
        SELECT 
            a.assignment_id, 
            a.status, 
            a.request_date,
            r.room_number, 
            s.service_name, 
            w.name as worker_name
        FROM service_assignments a
        LEFT JOIN rooms r ON a.room_id = r.room_id
        LEFT JOIN services s ON a.service_id = s.service_id
        LEFT JOIN workers w ON a.worker_id = w.worker_id
        ORDER BY a.assignment_id DESC
    `;
    db.query(query, (err, result) => {
        if (err) return res.status(500).json(err);
        res.json(result);
    });
});

// Add assignment
app.post("/addAssignment", (req, res) => {
    const { room_id, service_id, worker_id } = req.body;
    db.query(
        "INSERT INTO service_assignments (room_id, service_id, worker_id) VALUES (?, ?, ?)",
        [room_id, service_id, worker_id],
        (err) => {
            if (err) return res.status(500).json(err);
            res.json({ message: "✅ Service Assigned" });
        }
    );
});

// =======================
// 🚀 START SERVER
// =======================
app.listen(3000, () => {
    console.log("🚀 Server running on http://localhost:3000");
});