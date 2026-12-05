const { groups } = require("../db/schema/groups.schema")
const { groupMembers } = require("../db/schema/groupMembers.schema")
const crypto = require("crypto")
const { db } = require("../db/db");
const { eq } = require("drizzle-orm");


const createGroup = async (req, res) => {
    try {
        const { name, description } = req.body ?? {};

        // Validate input
        if (typeof name !== "string" || !name.trim()) {
            return res.status(400).json({
                success: false,
                message: "Group name is required",
            });
        }

        if (Array.from(name.trim()).length > 100) {
            return res.status(400).json({
                success: false,
                message: "Group name must be at most 100 characters",
            });
        }

        if (description != null && typeof description !== "string") {
            return res.status(400).json({
                success: false,
                message: "Group description must be text",
            });
        }

        // Generate invite code
        const inviteCode = crypto.randomBytes(5).toString("hex").toUpperCase();

        // Hash invite code before storing
        const inviteCodeHash = crypto
            .createHash("sha256")
            .update(inviteCode)
            .digest("hex");

        // User ID comes from your authentication middleware
        const userId = req.user?.id;
        if (!userId) {
            return res.status(401).json({
                success: false,
                message: "Authentication required",
            });
        }

        const result = await db.transaction(async (tx) => {
            // Create group
            const [group] = await tx
                .insert(groups)
                .values({
                    name: name.trim(),
                    description: description?.trim() || null,
                    inviteCodeHash,
                    createdBy: userId,
                })
                .returning();

            // Add creator as admin
            await tx.insert(groupMembers).values({
                groupId: group.id,
                userId,
                role: "admin",
            });

            return group;
        });

        return res.status(201).json({
            success: true,
            message: "Group created successfully",
            group: result,
            inviteCode, // Show plaintext code only at creation
        });

    } catch (error) {
        console.error("Create group error:", error?.cause?.code ?? error?.code ?? error?.name);

        return res.status(500).json({
            success: false,
            message: "Failed to create group",
        });
    }
};


const allGroups = async (req, res) => {
    try {
        const userId = req.user.id;

        const Allgroups = await db
            .select({
                id: groups.id,
                name: groups.name,
                description: groups.description,
                role: groupMembers.role,
            })
            .from(groupMembers)
            .innerJoin(groups, eq(groupMembers.groupId, groups.id))
            .where(eq(groupMembers.userId, userId));

        return res.status(200).json({
            success: true,
            Allgroups,
        });

    } catch (error) {
        console.error("Fetch groups error:", error);
        return res.status(500).json({
            success: false,
            message: "Failed to fetch groups",
        });
    }
};

module.exports = { createGroup, allGroups };