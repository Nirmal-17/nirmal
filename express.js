const express = require("express");
const nodemailer = require("nodemailer");
const fs = require("fs");
const path = require("path");
require("dotenv").config();

const app = express();
const PORT = process.env.PORT || 3000;
const DATA_DIR = path.join(__dirname, "data");
const MESSAGES_FILE = path.join(DATA_DIR, "messages.json");

app.use(express.json({ limit: "50kb" }));
app.use(express.static(__dirname));

function loadMessages() {
    try {
        if (!fs.existsSync(MESSAGES_FILE)) return [];
        return JSON.parse(fs.readFileSync(MESSAGES_FILE, "utf8"));
    } catch {
        return [];
    }
}

function saveMessage(entry) {
    if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
    const messages = loadMessages();
    messages.push(entry);
    fs.writeFileSync(MESSAGES_FILE, JSON.stringify(messages, null, 2));
}

function isValidEmail(value) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}

const rateMap = new Map();

function rateLimited(ip) {
    const now = Date.now();
    const windowMs = 10 * 60 * 1000;
    const max = 5;
    const hits = (rateMap.get(ip) || []).filter(t => now - t < windowMs);
    if (hits.length >= max) {
        rateMap.set(ip, hits);
        return true;
    }
    hits.push(now);
    rateMap.set(ip, hits);
    return false;
}

app.get("/api/health", (req, res) => {
    res.json({
        ok: true,
        emailConfigured: Boolean(process.env.GMAIL_USER && process.env.GMAIL_PASS),
        uptime: process.uptime()
    });
});

app.post("/api/send", async (req, res) => {
    try {
        const ip = req.headers["x-forwarded-for"] || req.socket.remoteAddress || "unknown";
        if (rateLimited(ip)) {
            return res.status(429).json({
                ok: false,
                error: "Too many messages. Please wait a few minutes."
            });
        }

        const name = String(req.body?.name || "").trim();
        const email = String(req.body?.email || "").trim();
        const message = String(req.body?.message || "").trim();

        if (name.length < 2) {
            return res.status(400).json({ ok: false, error: "Please enter your name." });
        }
        if (!isValidEmail(email)) {
            return res.status(400).json({ ok: false, error: "Please enter a valid email." });
        }
        if (message.length < 10 || message.length > 5000) {
            return res.status(400).json({
                ok: false,
                error: "Message must be between 10 and 5000 characters."
            });
        }

        const entry = {
            name,
            email,
            message,
            at: new Date().toISOString()
        };

        const gmailUser = process.env.GMAIL_USER;
        const gmailPass = process.env.GMAIL_PASS;
        const contactTo = process.env.CONTACT_TO || gmailUser;

        if (gmailUser && gmailPass) {
            const transporter = nodemailer.createTransport({
                service: "gmail",
                auth: { user: gmailUser, pass: gmailPass }
            });

            await transporter.verify();
            await transporter.sendMail({
                from: `"Portfolio" <${gmailUser}>`,
                replyTo: `"${name}" <${email}>`,
                to: contactTo,
                subject: `Portfolio message from ${name}`,
                text: `Name: ${name}\nEmail: ${email}\n\n${message}`,
                html: `
                    <div style="font-family:sans-serif;line-height:1.6">
                        <h2 style="color:#0a0a0a">New portfolio message</h2>
                        <p><strong>Name:</strong> ${name.replace(/[<>&]/g, "")}</p>
                        <p><strong>Email:</strong> ${email.replace(/[<>&]/g, "")}</p>
                        <hr>
                        <p style="white-space:pre-wrap">${message.replace(/[<>&]/g, "")}</p>
                    </div>`
            });

            saveMessage(entry);
            return res.json({ ok: true, via: "email" });
        }

        saveMessage(entry);
        return res.json({
            ok: true,
            via: "inbox",
            note: "Saved locally. Add GMAIL_USER and GMAIL_PASS to .env to send real emails."
        });
    } catch (err) {
        console.error("Send failed:", err.message);
        try {
            saveMessage({
                name: String(req.body?.name || ""),
                email: String(req.body?.email || ""),
                message: String(req.body?.message || ""),
                at: new Date().toISOString(),
                failedEmail: true
            });
        } catch {}

        return res.status(500).json({
            ok: false,
            error: "Could not send email right now. Please try again or email me directly."
        });
    }
});

app.listen(PORT, () => {
    const mode = process.env.GMAIL_USER && process.env.GMAIL_PASS
        ? "email delivery ON"
        : "local inbox mode (configure .env for email)";
    console.log(`Portfolio live at http://localhost:${PORT} — ${mode}`);
});
