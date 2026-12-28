
const db = require("../config/db");
const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const crypto = require("crypto");
const nodemailer = require("nodemailer");

// Email configuration
const transporter = nodemailer.createTransport({
    service: "gmail",
    auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASS
    }
});

// Set JWT in HTTP-only cookie
const setTokenCookie = (res, token) => {
    res.cookie("token", token, {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "lax",
        maxAge: 24 * 60 * 60 * 1000
    });
};

// 1. USER REGISTRATION
exports.register = async (req, res) => {
    try {
        const { name, email, mobile, password } = req.body;

        if (!name || !email || !mobile || !password) {
            return res.status(400).json({
                message: "All fields are required"
            });
        }

        if (password.length < 8) {
            return res.status(400).json({
                message: "Password must contain at least 8 characters"
            });
        }

        const [existingUser] = await db.execute(
            "SELECT id FROM users WHERE email = ?",
            [email]
        );

        if (existingUser.length > 0) {
            return res.status(409).json({
                message: "Email already registered"
            });
        }

        const hashedPassword = await bcrypt.hash(password, 12);

        await db.execute(
            `INSERT INTO users (name, email, mobile, password)
             VALUES (?, ?, ?, ?)`,
            [name, email, mobile, hashedPassword]
        );

        res.status(201).json({
            message: "Registration successful"
        });

    } catch (error) {
        console.error(error);

        res.status(500).json({
            message: "Registration failed"
        });
    }
};


// 2. USER LOGIN
exports.login = async (req, res) => {
    try {
        const { email, password } = req.body;

        if (!email || !password) {
            return res.status(400).json({
                message: "Email and password are required"
            });
        }

        const [users] = await db.execute(
            "SELECT * FROM users WHERE email = ?",
            [email]
        );

        if (users.length === 0) {
            return res.status(401).json({
                message: "Invalid email or password"
            });
        }

        const user = users[0];

        const isMatch = await bcrypt.compare(
            password,
            user.password
        );

        if (!isMatch) {
            return res.status(401).json({
                message: "Invalid email or password"
            });
        }

        const token = jwt.sign(
            { id: user.id },
            process.env.JWT_SECRET,
            { expiresIn: process.env.JWT_EXPIRES_IN || "1d" }
        );

        setTokenCookie(res, token);

        res.status(200).json({
            message: "Login successful",
            user: {
                id: user.id,
                name: user.name,
                email: user.email
            }
        });

    } catch (error) {
        console.error(error);

        res.status(500).json({
            message: "Login failed"
        });
    }
};


// 3. FORGOT PASSWORD
exports.forgotPassword = async (req, res) => {
    try {
        const { email } = req.body;

        if (!email) {
            return res.status(400).json({
                message: "Email is required"
            });
        }

        const [users] = await db.execute(
            "SELECT id, email FROM users WHERE email = ?",
            [email]
        );

        // Same response for registered and unregistered emails
        const responseMessage =
            "If the email is registered, a reset link will be sent.";

        if (users.length === 0) {
            return res.status(200).json({
                message: responseMessage
            });
        }

        const resetToken = crypto.randomBytes(32).toString("hex");

        const resetTokenHash = crypto
            .createHash("sha256")
            .update(resetToken)
            .digest("hex");

        const expiry = new Date(Date.now() + 15 * 60 * 1000);

        await db.execute(
            `UPDATE users
             SET reset_token_hash = ?,
                 reset_token_expiry = ?
             WHERE id = ?`,
            [resetTokenHash, expiry, users[0].id]
        );

        const resetLink =
            `${process.env.FRONTEND_URL}/reset-password/${resetToken}`;

        await transporter.sendMail({
            from: process.env.EMAIL_USER,
            to: email,
            subject: "Reset Your Password",
            html: `
                <h2>Password Reset Request</h2>
                <p>Click below to reset your password.</p>
                <a href="${resetLink}">Reset Password</a>
                <p>This link expires in 15 minutes.</p>
            `
        });

        res.status(200).json({
            message: responseMessage
        });

    } catch (error) {
        console.error(error);

        res.status(500).json({
            message: "Unable to process request"
        });
    }
};


// 4. RESET PASSWORD
exports.resetPassword = async (req, res) => {
    try {
        const { token } = req.params;
        const { password } = req.body;

        if (!password || password.length < 8) {
            return res.status(400).json({
                message: "Password must contain at least 8 characters"
            });
        }

        const tokenHash = crypto
            .createHash("sha256")
            .update(token)
            .digest("hex");

        const [users] = await db.execute(
            `SELECT id FROM users
             WHERE reset_token_hash = ?
             AND reset_token_expiry > NOW()`,
            [tokenHash]
        );

        if (users.length === 0) {
            return res.status(400).json({
                message: "Invalid or expired reset link"
            });
        }

        const hashedPassword = await bcrypt.hash(password, 12);

        await db.execute(
            `UPDATE users
             SET password = ?,
                 reset_token_hash = NULL,
                 reset_token_expiry = NULL
             WHERE id = ?`,
            [hashedPassword, users[0].id]
        );

        res.status(200).json({
            message: "Password reset successful"
        });

    } catch (error) {
        console.error(error);

        res.status(500).json({
            message: "Password reset failed"
        });
    }
};


// 5. LOGOUT
exports.logout = (req, res) => {
    res.clearCookie("token", {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "lax"
    });

    res.status(200).json({
        message: "Logout successful"
    });
};


// 6. GET LOGGED-IN USER
exports.getProfile = async (req, res) => {
    try {
        const [users] = await db.execute(
            `SELECT id, name, email, mobile
             FROM users WHERE id = ?`,
            [req.user.id]
        );

        if (users.length === 0) {
            return res.status(404).json({
                message: "User not found"
            });
        }

        res.status(200).json({
            user: users[0]
        });

    } catch (error) {
        res.status(500).json({
            message: "Unable to fetch profile"
        });
    }
};
