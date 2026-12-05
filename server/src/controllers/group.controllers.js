const { groups } = require("../db/schema/groups.schema")
const { groupMembers } = require("../db/schema/groupMembers.schema")
const crypto = require("crypto")
const { db } = require("../db/db");
const { and, eq, exists, isNull } = require("drizzle-orm");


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
            .where(and(eq(groupMembers.userId, userId), isNull(groups.archivedAt)));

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

const groupIdPattern = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

function editableGroup(groupId, userId) {
    const adminMembership = db.select({ id: groupMembers.id })
        .from(groupMembers)
        .where(and(
            eq(groupMembers.groupId, groupId),
            eq(groupMembers.userId, userId),
            eq(groupMembers.role, "admin"),
        ));

    return and(eq(groups.id, groupId), isNull(groups.archivedAt), exists(adminMembership));
}

const updateGroup = async (req, res) => {
    const { groupId } = req.params;
    if (!groupIdPattern.test(groupId)) {
        return res.status(400).json({ success: false, message: "Invalid group ID" });
    }

    const { name, description } = req.body ?? {};
    if (name === undefined && description === undefined) {
        return res.status(400).json({ success: false, message: "Provide a name or description to update" });
    }
    if (name !== undefined && (typeof name !== "string" || !name.trim() || Array.from(name.trim()).length > 100)) {
        return res.status(400).json({ success: false, message: "Group name must contain 1 to 100 characters" });
    }
    if (description != null && typeof description !== "string") {
        return res.status(400).json({ success: false, message: "Group description must be text" });
    }

    const changes = { updatedAt: new Date() };
    if (name !== undefined) changes.name = name.trim();
    if (description !== undefined) changes.description = description?.trim() || null;

    try {
        const [group] = await db.update(groups)
            .set(changes)
            .where(editableGroup(groupId, req.user.id))
            .returning({ id: groups.id, name: groups.name, description: groups.description, updatedAt: groups.updatedAt });

        if (!group) {
            return res.status(404).json({ success: false, message: "Group not found or admin access required" });
        }

        return res.status(200).json({ success: true, message: "Group updated successfully", group });
    } catch (error) {
        console.error("Update group error:", error?.cause?.code ?? error?.code ?? error?.name);
        return res.status(500).json({ success: false, message: "Failed to update group" });
    }
};

const deleteGroup = async (req, res) => {
    const { groupId } = req.params;
    if (!groupIdPattern.test(groupId)) {
        return res.status(400).json({ success: false, message: "Invalid group ID" });
    }

    try {
        const now = new Date();
        const [group] = await db.update(groups)
            .set({ archivedAt: now, updatedAt: now })
            .where(editableGroup(groupId, req.user.id))
            .returning({ id: groups.id });

        if (!group) {
            return res.status(404).json({ success: false, message: "Group not found or admin access required" });
        }

        return res.status(200).json({ success: true, message: "Group deleted successfully" });
    } catch (error) {
        console.error("Delete group error:", error?.cause?.code ?? error?.code ?? error?.name);
        return res.status(500).json({ success: false, message: "Failed to delete group" });
    }
};

const joinGroup = async (req, res) => {
    const { inviteCode } = req.body ?? {};
    const code = typeof inviteCode === "string" ? inviteCode.trim().toUpperCase() : "";
    if (!/^[A-F0-9]{10}$/.test(code)) {
        return res.status(400).json({ success: false, message: "Enter a valid 10-character invite code" });
    }

    try {
        const inviteCodeHash = crypto.createHash("sha256").update(code).digest("hex");
        const result = await db.transaction(async (tx) => {
            const [group] = await tx.select({ id: groups.id, name: groups.name })
                .from(groups)
                .where(and(eq(groups.inviteCodeHash, inviteCodeHash), isNull(groups.archivedAt)))
                .for("share");
            if (!group) return null;

            const [membership] = await tx.insert(groupMembers)
                .values({ groupId: group.id, userId: req.user.id, role: "member" })
                .onConflictDoNothing({ target: [groupMembers.groupId, groupMembers.userId] })
                .returning({ id: groupMembers.id });

            return { group, alreadyMember: !membership };
        });

        if (!result) {
            return res.status(404).json({ success: false, message: "This invite code is invalid or the group is unavailable" });
        }

        return res.status(result.alreadyMember ? 200 : 201).json({ success: true, ...result });
    } catch (error) {
        console.error("Join group error:", error?.cause?.code ?? error?.code ?? error?.name);
        return res.status(500).json({ success: false, message: "Could not join the group" });
    }
};

const rotateInvite = async (req, res) => {
    const { groupId } = req.params;
    if (!groupIdPattern.test(groupId)) {
        return res.status(400).json({ success: false, message: "Invalid group ID" });
    }
    try {
        const inviteCode = crypto.randomBytes(5).toString("hex").toUpperCase();
        const inviteCodeHash = crypto.createHash("sha256").update(inviteCode).digest("hex");
        const [group] = await db.update(groups).set({ inviteCodeHash, updatedAt: new Date() })
            .where(editableGroup(groupId, req.user.id)).returning({ id: groups.id });
        if (!group) return res.status(404).json({ success: false, message: "Group not found or admin access required" });
        res.set("Cache-Control", "no-store");
        return res.json({ inviteCode });
    } catch (error) {
        console.error("Rotate invite error:", error?.cause?.code ?? error?.code ?? error?.name);
        return res.status(500).json({ success: false, message: "Could not generate an invite" });
    }
};

module.exports = { createGroup, allGroups, updateGroup, deleteGroup, joinGroup, rotateInvite };