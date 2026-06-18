const express = require("express");
const cors = require("cors");
const mysql = require("mysql2/promise");

const app = express();
const port = Number(process.env.PORT || 3001);

const dbConfig = {
  host: process.env.DB_HOST || "localhost",
  port: Number(process.env.DB_PORT || 3306),
  user: process.env.DB_USER || "appuser",
  password: process.env.DB_PASSWORD || "apppassword",
  database: process.env.DB_NAME || "learning_app",
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0
};

let pool;

app.use(cors());
app.use(express.json());

async function initializeDatabase() {
  pool = mysql.createPool(dbConfig);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS todos (
      id INT AUTO_INCREMENT PRIMARY KEY,
      title VARCHAR(255) NOT NULL,
      completed BOOLEAN NOT NULL DEFAULT FALSE,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )
  `);

  const [rows] = await pool.query("SELECT COUNT(*) AS count FROM todos");
  if (rows[0].count === 0) {
    await pool.query(
      "INSERT INTO todos (title, completed) VALUES (?, ?), (?, ?), (?, ?)",
      [
        "Build container images",
        false,
        "Deploy database tier",
        false,
        "Expose the app through ingress",
        false
      ]
    );
  }
}

app.get("/healthz", async (req, res) => {
  try {
    await pool.query("SELECT 1");
    res.json({ status: "ok", database: "connected" });
  } catch (error) {
    res.status(503).json({ status: "error", database: "unavailable" });
  }
});

app.get("/api/healthz", async (req, res) => {
  try {
    await pool.query("SELECT 1");
    res.json({ status: "ok", database: "connected" });
  } catch (error) {
    res.status(503).json({ status: "error", database: "unavailable" });
  }
});

app.get("/api/todos", async (req, res, next) => {
  try {
    const [rows] = await pool.query(
      "SELECT id, title, completed, created_at FROM todos ORDER BY id DESC"
    );
    res.json(rows);
  } catch (error) {
    next(error);
  }
});

app.post("/api/todos", async (req, res, next) => {
  try {
    const title = String(req.body.title || "").trim();

    if (!title) {
      return res.status(400).json({ message: "title is required" });
    }

    const [result] = await pool.query(
      "INSERT INTO todos (title, completed) VALUES (?, FALSE)",
      [title]
    );

    const [rows] = await pool.query(
      "SELECT id, title, completed, created_at FROM todos WHERE id = ?",
      [result.insertId]
    );

    res.status(201).json(rows[0]);
  } catch (error) {
    next(error);
  }
});

app.patch("/api/todos/:id", async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const completed = Boolean(req.body.completed);

    await pool.query("UPDATE todos SET completed = ? WHERE id = ?", [
      completed,
      id
    ]);

    const [rows] = await pool.query(
      "SELECT id, title, completed, created_at FROM todos WHERE id = ?",
      [id]
    );

    if (rows.length === 0) {
      return res.status(404).json({ message: "todo not found" });
    }

    res.json(rows[0]);
  } catch (error) {
    next(error);
  }
});

app.delete("/api/todos/:id", async (req, res, next) => {
  try {
    await pool.query("DELETE FROM todos WHERE id = ?", [Number(req.params.id)]);
    res.status(204).send();
  } catch (error) {
    next(error);
  }
});

app.use((error, req, res, next) => {
  console.error(error);
  res.status(500).json({ message: "internal server error" });
});

async function start() {
  const retries = 30;

  for (let attempt = 1; attempt <= retries; attempt += 1) {
    try {
      await initializeDatabase();
      app.listen(port, "0.0.0.0", () => {
        console.log(`API listening on port ${port}`);
      });
      return;
    } catch (error) {
      console.log(`Database not ready, retrying (${attempt}/${retries})`);
      await new Promise((resolve) => setTimeout(resolve, 3000));
    }
  }

  throw new Error("Database did not become ready in time");
}

start().catch((error) => {
  console.error(error);
  process.exit(1);
});
