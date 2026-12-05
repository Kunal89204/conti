
const { db } = require("../db/db");
const { users } = require("../db/schema/user.schema");
const { eq } = require("drizzle-orm");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");

const login = async (req, res) => {
    try {
        const { email, password } = req.body ?? {};

        console.log("[auth:login] Validating request");
        // Validate input
        if (!email || !password) {
            console.warn("[auth:login] Required fields missing; returning 400");
            return res.status(400).json({
                success: false,
                message: "Email and password are required",
            });
        }

        console.log("[auth:login] Looking up account");
        // Find user
        const [user] = await db
            .select()
            .from(users)
            .where(eq(users.email, email.trim().toLowerCase()))
            .limit(1);

        if (!user) {
            console.warn("[auth:login] Credentials rejected; returning 401");
            return res.status(401).json({
                success: false,
                message: "Invalid email or password",
            });
        }

        console.log("[auth:login] Verifying password");
        // Verify password
        const isPasswordValid = await bcrypt.compare(
            password,
            user.password
        );

        if (!isPasswordValid) {
            console.warn("[auth:login] Credentials rejected; returning 401");
            return res.status(401).json({
                success: false,
                message: "Invalid email or password",
            });
        }

        console.log("[auth:login] Signing session token");
        // Generate JWT
        const token = jwt.sign(
            { sub: user.id },
            process.env.JWT_SECRET,
            { expiresIn: "7d" }
        );

        console.log("[auth:login] Login successful; returning 200");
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

    } catch {
        console.error("[auth:login] Unexpected failure; returning 500");

        return res.status(500).json({
            success: false,
            message: "Internal server error",
        });
    }
};

const signup = async (req, res) => {
    console.log("[auth:signup] Validating request");
    const { firstName, lastName, email, password } = req.body ?? {};

    if ([firstName, lastName, email, password].some(
        (value) => typeof value !== "string" || !value.trim()
    )) {
        console.warn("[auth:signup] Required fields missing or invalid; returning 400");
        return res.status(400).json({
            success: false,
            message: "First name, last name, email, and password are required",
        });
    }

    console.log("[auth:signup] Normalizing account fields");
    const normalizedEmail = email.trim().toLowerCase();
    const trimmedFirstName = firstName.trim();
    const trimmedLastName = lastName.trim();

    console.log("[auth:signup] Checking name, email, and password requirements");
    if (trimmedFirstName.length > 255 || trimmedLastName.length > 255) {
        console.warn("[auth:signup] Name length rejected; returning 400");
        return res.status(400).json({
            success: false,
            message: "First and last names must be at most 255 characters",
        });
    }

    if (normalizedEmail.length > 255 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
        console.warn("[auth:signup] Email format or length rejected; returning 400");
        return res.status(400).json({
            success: false,
            message: "Enter a valid email address",
        });
    }

    if (password.length < 8 || Buffer.byteLength(password, "utf8") > 72) {
        console.warn("[auth:signup] Password length rejected; returning 400");
        return res.status(400).json({
            success: false,
            message: "Password must be at least 8 characters and at most 72 bytes",
        });
    }

    try {
        console.log("[auth:signup] Hashing password");
        const passwordHash = await bcrypt.hash(password, 12);
        console.log("[auth:signup] Inserting account");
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
            console.warn("[auth:signup] Account conflict; returning 409");
            return res.status(409).json({
                success: false,
                message: "An account with this email already exists",
            });
        }

        console.log("[auth:signup] Signup successful; returning 201");
        return res.status(201).json({
            success: true,
            message: "Signup successful",
            user,
        });
    } catch {
        console.error("[auth:signup] Unexpected failure; returning 500");
        return res.status(500).json({
            success: false,
            message: "Internal server error",
        });
    }
};

module.exports = { login, signup };
