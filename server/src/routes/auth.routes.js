const { login, signup } = require("../controllers/auth.controllers")

const router = require("express").Router()

router.post("/login", login)
router.post("/register", signup)

module.exports = router;
