// Example backend endpoint for WebGL builds.
// Run this on a server, not inside Unity. Install dependencies:
// npm install express nodemailer cors
//
// Environment variables:
// SMTP_HOST=smtp.gmail.com
// SMTP_PORT=587
// SMTP_USER=admin.arsmi@gmail.com
// SMTP_PASS=your-gmail-app-password
// SMTP_FROM=admin.arsmi@gmail.com
// SMTP_SENDER_NAME=ArsmiGames
// EMAIL_ENDPOINT_TOKEN=optional-shared-secret

const fs = require("fs");
const path = require("path");
loadEnvFile(path.resolve(__dirname, "..", ".env"));

const cors = require("cors");
const express = require("express");
const nodemailer = require("nodemailer");

const app = express();
app.use(cors());
app.use(express.json({ limit: "256kb" }));

app.get("/health", (_req, res) => {
  res.json({
    ok: true,
    smtp_user_configured: Boolean(process.env.SMTP_USER),
    smtp_pass_configured: Boolean(process.env.SMTP_PASS),
  });
});

const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST || "smtp.gmail.com",
  port: Number(process.env.SMTP_PORT || 587),
  secure: false,
  auth: {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS,
  },
});

app.post("/send-drawing-email", async (req, res) => {
  try {
    const configuredToken = normalizeOptionalToken(process.env.EMAIL_ENDPOINT_TOKEN);
    if (configuredToken) {
      const header = req.get("authorization") || "";
      if (header !== `Bearer ${configuredToken}`) {
        return res.status(401).json({ ok: false, error: "Unauthorized" });
      }
    }

    const { email, drawing_url, subject, sender_name } = req.body || {};
    if (!email || !drawing_url) {
      return res.status(400).json({ ok: false, error: "Missing email or drawing_url" });
    }

    await transporter.sendMail({
      from: {
        address: process.env.SMTP_FROM || process.env.SMTP_USER,
        name: sender_name || process.env.SMTP_SENDER_NAME || "ArsmiGames",
      },
      to: email,
      subject: subject || "Your drawing from ArsmiGames",
      html: buildDrawingEmailHtml(drawing_url),
    });

    return res.json({ ok: true });
  } catch (error) {
    console.error("send-drawing-email failed", error);
    return res.status(500).json({ ok: false, error: error.message });
  }
});

function buildDrawingEmailHtml(imageUrl) {
  const safeUrl = String(imageUrl).replace(/"/g, "&quot;");
  return `
<!doctype html>
<html>
  <body style="margin:0;padding:0;background:#e8f6fb;font-family:Arial,Helvetica,sans-serif;color:#12323f;">
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:#e8f6fb;padding:28px 12px;">
      <tr>
        <td align="center">
          <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:560px;background:#ffffff;border-radius:18px;overflow:hidden;border:1px solid #cce7ef;">
            <tr>
              <td style="background:#0f6f8f;padding:24px 26px;text-align:center;color:#ffffff;">
                <div style="font-size:13px;letter-spacing:1px;text-transform:uppercase;opacity:.86;">ArsmiGames</div>
                <h1 style="margin:8px 0 0;font-size:28px;line-height:34px;font-weight:700;">Your drawing came to life</h1>
              </td>
            </tr>
            <tr>
              <td style="padding:26px;text-align:center;">
                <p style="margin:0 0 18px;font-size:16px;line-height:24px;color:#31515d;">Thanks for creating with us. Here is the drawing you sent from the ocean pad.</p>
                <div style="display:inline-block;background:#073b58;border-radius:18px;padding:18px;border:1px solid #0e5b7d;">
                  <img src="${safeUrl}" alt="Your drawing" width="320" style="display:block;width:100%;max-width:320px;height:auto;border-radius:12px;" />
                </div>
                <p style="margin:22px 0 0;font-size:14px;line-height:22px;color:#5f7882;">If the image does not show in your email app, open it with the button below.</p>
                <a href="${safeUrl}" style="display:inline-block;margin-top:16px;background:#ffb23f;color:#1f2a30;text-decoration:none;font-weight:700;font-size:15px;padding:12px 20px;border-radius:999px;">Open Drawing</a>
              </td>
            </tr>
            <tr>
              <td style="padding:18px 26px;background:#f5fbfd;text-align:center;color:#6d858e;font-size:12px;line-height:18px;">
                Keep drawing, keep exploring.
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`;
}

function normalizeOptionalToken(value) {
  if (!value || value === "optional-shared-secret") {
    return "";
  }

  return value;
}

const port = Number(process.env.PORT || 3000);
app.listen(port, () => {
  console.log(`Drawing email endpoint listening on port ${port}`);
});

function loadEnvFile(filePath) {
  if (!fs.existsSync(filePath)) {
    return;
  }

  for (const rawLine of fs.readFileSync(filePath, "utf8").split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith("#")) {
      continue;
    }

    const separatorIndex = line.indexOf("=");
    if (separatorIndex <= 0) {
      continue;
    }

    const key = line.slice(0, separatorIndex).trim();
    let value = line.slice(separatorIndex + 1).trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }

    if (!process.env[key]) {
      process.env[key] = value;
    }
  }
}
