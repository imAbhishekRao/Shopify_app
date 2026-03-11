import { authenticate } from "../shopify.server";
import prisma from "../db.server";

export const loader = async ({ request }) => {
  const { session } = await authenticate.admin(request);

  const records = await prisma.customerPurchase.findMany({
    where: { shop: session.shop },
    orderBy: { createdAt: "desc" },
  });

  const header = ["Name", "Email", "Mobile", "Amount", "CreatedAt"];

  const escape = (value) => {
    if (value == null) return "";
    const stringValue = value.toString();
    if (stringValue.includes(",") || stringValue.includes('"') || stringValue.includes("\n")) {
      return `"${stringValue.replace(/"/g, '""')}"`;
    }
    return stringValue;
  };

  const rows = records.map((record) =>
    [
      escape(record.name),
      escape(record.email),
      escape(record.mobile),
      escape(record.amount),
      escape(record.createdAt.toISOString?.() ?? record.createdAt),
    ].join(","),
  );

  const csv = [header.join(","), ...rows].join("\n");

  return new Response(csv, {
    status: 200,
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": 'attachment; filename="customers.csv"',
    },
  });
};

