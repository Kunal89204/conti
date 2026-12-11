const express = require("express")
const app = express()
const dotenv = require("dotenv")
const authRoutes = require("./src/routes/auth.routes")
const groupRoutes = require("./src/routes/group.routes")
const { db, pool } = require("./src/db/db")
const { users } = require("./src/db/schema/user.schema")
app.use(express.json())
dotenv.config()

const PORT = process.env.PORT ?? 8001

const probe = db.select().from(users).limit(0).toSQL()

app.get("/api/v1/health", async (_req, res) => {
    res.set("Cache-Control", "no-store")
    try {
        await pool.query({
            text: probe.sql,
            values: probe.params,
            query_timeout: 3000,
        })
        res.json({ status: "ok" })
    } catch {
        res.status(503).json({ status: "unavailable" })
    }
})

app.use("/api/v1", authRoutes)
app.use("/api/v1/group", groupRoutes)



app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server is running on ${PORT} `)
})
