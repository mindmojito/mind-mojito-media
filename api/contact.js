function escapeHtml(str) {
  return String(str || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

module.exports = async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ success: false, error: "Method not allowed" });
  }

  let body = req.body || {};
  if (typeof body === "string") {
    try {
      body = JSON.parse(body);
    } catch {
      return res.status(400).json({ success: false, error: "Invalid request body" });
    }
  }

  if (body.botcheck) {
    return res.status(200).json({ success: true });
  }

  const name = String(body.name || "").trim();
  const email = String(body.email || "").trim();
  const phone = String(body.phone || "").trim();
  const projectType = String(body.project_type || "").trim();
  const message = String(body.message || "").trim();

  if (!name || !email || !message) {
    return res.status(400).json({ success: false, error: "Name, email, and message are required." });
  }

  const apiKey = process.env.RESEND_API_KEY;
  const toEmail = process.env.CONTACT_TO_EMAIL || "sagar@mindmojito.media";
  const fromEmail = process.env.RESEND_FROM_EMAIL || "Mind Mojito Website <onboarding@resend.dev>";

  if (!apiKey) {
    return res.status(500).json({ success: false, error: "Email service not configured on server." });
  }

  try {
    const resendRes = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        from: fromEmail,
        to: [toEmail],
        reply_to: email,
        subject: `New Brief: ${projectType || "Project Inquiry"} — ${name}`,
        text: [
          `Name: ${name}`,
          `Email: ${email}`,
          `Phone / WhatsApp: ${phone || "Not provided"}`,
          `Project Type: ${projectType || "Not specified"}`,
          "",
          "Message:",
          message
        ].join("\n"),
        html: `
          <div style="font-family: -apple-system, sans-serif; max-width: 600px; padding: 24px; background: #0a0a0d; color: #f5f5f7; border-radius: 12px;">
            <h2 style="color: #ffe600; margin-top: 0;">New Project Brief — Mind Mojito Media</h2>
            <p><strong>Name:</strong> ${escapeHtml(name)}</p>
            <p><strong>Email:</strong> ${escapeHtml(email)}</p>
            <p><strong>WhatsApp / Phone:</strong> ${escapeHtml(phone || "Not provided")}</p>
            <p><strong>Project Type:</strong> ${escapeHtml(projectType || "Not specified")}</p>
            <hr style="border: 0; border-top: 1px solid #26262e; margin: 18px 0;">
            <p style="white-space: pre-wrap;">${escapeHtml(message)}</p>
          </div>
        `
      })
    });

    const data = await resendRes.json();
    if (!resendRes.ok) {
      return res.status(502).json({ success: false, error: data.message || "Failed to send email." });
    }

    return res.status(200).json({ success: true });
  } catch {
    return res.status(500).json({ success: false, error: "Server error while sending email." });
  }
};