const { getGroupDetails, saveExpense, deleteExpense, recordRepayment } = require("../controllers/expense.controllers")
const { createGroup, allGroups, updateGroup, deleteGroup, joinGroup, rotateInvite } = require("../controllers/group.controllers")
const { checkAuth } = require("../middlewares/auth.middleware")

const router = require("express").Router()


router.post("/", checkAuth, createGroup)
router.get("/", checkAuth, allGroups)
router.post("/join", checkAuth, joinGroup)

router.get("/:groupId", checkAuth, getGroupDetails)
router.post("/:groupId/expenses", checkAuth, saveExpense)
router.patch("/:groupId", checkAuth, updateGroup)
router.delete("/:groupId", checkAuth, deleteGroup)

router.patch("/:groupId/expenses/:expenseId", checkAuth, saveExpense)
router.delete("/:groupId/expenses/:expenseId", checkAuth, deleteExpense)
router.post("/:groupId/repayments", checkAuth, recordRepayment)
router.post("/:groupId/invite", checkAuth, rotateInvite)

module.exports = router