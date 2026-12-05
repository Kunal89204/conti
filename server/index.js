const express = require("express")
const app = express()
const dotenv = require("dotenv")
const authRoutes = require("./src/routes/auth.routes")
app.use(express.json())
dotenv.config()

const PORT = process.env.PORT ?? 8001

app.use("/api/v1", authRoutes)

app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server is running on ${PORT} `)
})
