import "server-only";
import { Resend } from "resend";

export type InquiryEmailPayload = {
  inquiryId: string;
  name: string;
  email: string;
  country?: string | null;
  jewelryType: string;
  budgetRange?: string | null;
  material?: string | null;
  description: string;
  attachmentCount: number;
  responseTime: string;
  ownerEmail?: string | null;
  brandName: string;
};

export async function sendBespokeInquiryEmails(payload: InquiryEmailPayload): Promise<{
  ownerSent: boolean;
  customerSent: boolean;
}> {
  const apiKey = process.env.RESEND_API_KEY;
  const from =
    process.env.RESEND_FROM_EMAIL || "MKS Fine Jewelry <inquiries@mksfinejewelry.com>";
  const ownerTo = payload.ownerEmail || process.env.OWNER_NOTIFICATION_EMAIL;

  if (!apiKey) {
    console.info("[email] RESEND_API_KEY not configured; skipping email dispatch", {
      inquiryId: payload.inquiryId,
    });
    return { ownerSent: false, customerSent: false };
  }

  const resend = new Resend(apiKey);
  let ownerSent = false;
  let customerSent = false;

  if (ownerTo) {
    try {
      await resend.emails.send({
        from,
        to: ownerTo,
        replyTo: payload.email,
        subject: `New Bespoke Inquiry: ${payload.jewelryType} (${payload.name})`,
        text: [
          `New bespoke inquiry received (${payload.inquiryId})`,
          "",
          `Name: ${payload.name}`,
          `Email: ${payload.email}`,
          `Country: ${payload.country || "Not provided"}`,
          `Jewelry type: ${payload.jewelryType}`,
          `Budget range: ${payload.budgetRange || "Not specified"}`,
          `Preferred material: ${payload.material || "Not specified"}`,
          `Reference images: ${payload.attachmentCount}`,
          "",
          "Design description:",
          payload.description,
        ].join("\n"),
      });
      ownerSent = true;
    } catch (error) {
      console.error(
        "[email] Failed sending owner inquiry notification",
        error instanceof Error ? error.message : "Unknown error",
      );
    }
  }

  try {
    await resend.emails.send({
      from,
      to: payload.email,
      subject: `We received your bespoke inquiry — ${payload.brandName}`,
      text: [
        `Dear ${payload.name},`,
        "",
        `Thank you for sharing your bespoke jewelry idea with ${payload.brandName}.`,
        `We have received your inquiry (${payload.jewelryType}) and aim to reply ${payload.responseTime}.`,
        "",
        "Please note: submitting an inquiry is an initial design conversation and is not an order or payment commitment.",
        "",
        `Warm regards,`,
        payload.brandName,
      ].join("\n"),
    });
    customerSent = true;
  } catch (error) {
    console.error(
      "[email] Failed sending customer confirmation email",
      error instanceof Error ? error.message : "Unknown error",
    );
  }

  return { ownerSent, customerSent };
}
