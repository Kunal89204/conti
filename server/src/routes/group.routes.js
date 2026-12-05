const { createGroup, allGroups } = require("../controllers/group.controllers")
const { checkAuth } = require("../middlewares/auth.middleware")

const router = require("express").Router()


router.post("/", checkAuth, createGroup)
router.get("/", checkAuth, allGroups)

module.exports = router