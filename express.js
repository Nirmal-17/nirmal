const express = require("express");
const nodemailer = require("nodemailer");
const app = express();

app.use(express.json());

app.post("/send", async (req, res) => {
    const { name, email, message } = req.body;

    let transporter = nodemailer.createTransport({
        service: "gmail",
        auth: {
            user: "nirmaldahal19@gmail.com",
            pass: "your_app_password"
        }
    });

    await transporter.sendMail({
        from: email,
        to: "nirmaldahal19@gmail.com",
        subject: "Portfolio Contact",
        text: message
    });

    res.send("Email sent");
});

app.listen(3000);
