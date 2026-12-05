const { login, signup } = require("../controllers/auth.controllers")

const { checkAuth } = require("../middlewares/auth.middleware")

const router = require("express").Router()

router.post("/login", login)
router.post("/register", signup)

router.get("/auth/verify", (req, res, next) => {
    res.set("Cache-Control", "no-store");
    next();
}, checkAuth, (req, res) => res.sendStatus(204));

module.exports = router;
