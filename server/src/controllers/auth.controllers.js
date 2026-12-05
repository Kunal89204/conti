
const { db } = require("../db/db");
const users = require("../db/schema/user.schema");
const { eq } = require("drizzle-orm");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");

const login = async (req, res) => {
    try {
        const { email, password } = req.body ?? {};

        // Validate input
        if (!email || !password) {
            return res.status(400).json({
                success: false,
                message: "Email and password are required",
            });
        }

        // Find user
        const [user] = await db
            .select()
            .from(users)
            .where(eq(users.email, email.trim().toLowerCase()))
            .limit(1);

        if (!user) {
            return res.status(401).json({
                success: false,
                message: "Invalid email or password",
            });
        }

        // Verify password
        const isPasswordValid = await bcrypt.compare(
            password,
            user.password
        );

        if (!isPasswordValid) {
            return res.status(401).json({
                success: false,
                message: "Invalid email or password",
            });
        }

        // Generate JWT
        const token = jwt.sign(
            { sub: user.id },
            process.env.JWT_SECRET,
            { expiresIn: "7d" }
        );

        // Send response
        return res.status(200).json({
            success: true,
            message: "Login successful",
            token,
            user: {
                id: user.id,
                email: user.email,
                name: user.name,
            },
        });

    } catch (error) {
        console.error("Login error:", error);

        return res.status(500).json({
            success: false,
            message: "Internal server error",
        });
    }
};

const signup = async (req, res) => {
    const { firstName, lastName, email, password } = req.body ?? {};

    if ([firstName, lastName, email, password].some(
        (value) => typeof value !== "string" || !value.trim()
    )) {
        return res.status(400).json({
            success: false,
            message: "First name, last name, email, and password are required",
        });
    }

    const normalizedEmail = email.trim().toLowerCase();
    const trimmedFirstName = firstName.trim();
    const trimmedLastName = lastName.trim();

    if (trimmedFirstName.length > 255 || trimmedLastName.length > 255) {
        return res.status(400).json({
            success: false,
            message: "First and last names must be at most 255 characters",
        });
    }

    if (normalizedEmail.length > 255 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
        return res.status(400).json({
            success: false,
            message: "Enter a valid email address",
        });
    }

    if (password.length < 8 || Buffer.byteLength(password, "utf8") > 72) {
        return res.status(400).json({
            success: false,
            message: "Password must be at least 8 characters and at most 72 bytes",
        });
    }

    try {
        const passwordHash = await bcrypt.hash(password, 12);
        const [user] = await db.insert(users)
            .values({
                firstName: trimmedFirstName,
                lastName: trimmedLastName,
                email: normalizedEmail,
                password: passwordHash,
            })
            .onConflictDoNothing({ target: users.email })
            .returning({
                id: users.id,
                firstName: users.firstName,
                lastName: users.lastName,
                email: users.email,
            });

        if (!user) {
            return res.status(409).json({
                success: false,
                message: "An account with this email already exists",
            });
        }

        return res.status(201).json({
            success: true,
            message: "Signup successful",
            user,
        });
    } catch (error) {
        console.error("Signup error:", error.cause?.code ?? error.code ?? error.name);
        return res.status(500).json({
            success: false,
            message: "Internal server error",
        });
    }
};

module.exports = { login, signup };
