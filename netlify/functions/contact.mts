// Contact form handler: emails each message to the team through Resend.
// Needs RESEND_API_KEY in Netlify and cerebrasystem.co.uk verified in Resend.
const TO = "contact@cerebrasystem.co.uk";
const FROM = "CEREBRASYSTEM website <website@cerebrasystem.co.uk>";

const field = (form: FormData, name: string, max: number) =>
  String(form.get(name) ?? "").trim().slice(0, max);

export default async (req: Request) => {
  let form: FormData;
  try {
    form = await req.formData();
  } catch {
    return Response.json({ error: "invalid_form" }, { status: 400 });
  }

  // Hidden field that only bots fill in: accept quietly, send nothing
  if (field(form, "bot-field", 200)) return Response.json({ ok: true });

  const oneLine = (s: string) => s.replace(/\s+/g, " ");
  const name = oneLine(field(form, "name", 120));
  const email = field(form, "email", 200);
  const company = oneLine(field(form, "company", 160));
  const budget = oneLine(field(form, "budget", 40));
  const message = field(form, "message", 5000);

  if (!name || !/^[^\s@<>,]+@[^\s@<>,]+\.[^\s@<>,]+$/.test(email)) {
    return Response.json({ error: "invalid_fields" }, { status: 400 });
  }

  const key = Netlify.env.get("RESEND_API_KEY");
  if (!key) return Response.json({ error: "not_configured" }, { status: 503 });

  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        from: FROM,
        to: [TO],
        reply_to: email,
        subject: `Website enquiry from ${name}`,
        text: [
          `Name: ${name}`,
          `Email: ${email}`,
          `Company: ${company || "-"}`,
          `Budget: ${budget || "-"}`,
          "",
          message || "(no message)",
        ].join("\n"),
      }),
      signal: AbortSignal.timeout(10000),
    });
    if (res.ok) return Response.json({ ok: true });
    console.error("Resend rejected the message", res.status, await res.text());
  } catch (error) {
    console.error("Resend could not be reached", error);
  }
  return Response.json({ error: "send_failed" }, { status: 502 });
};

export const config = {
  path: "/api/contact",
  method: "POST",
  rateLimit: { action: "rate_limit", aggregateBy: ["ip", "domain"], windowSize: 60, windowLimit: 5 },
};
