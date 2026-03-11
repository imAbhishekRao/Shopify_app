import { Form, useLoaderData } from "react-router";
import { authenticate } from "../shopify.server";
import prisma from "../db.server";

export const loader = async ({ request }) => {
  const { session } = await authenticate.admin(request);

  const records = await prisma.customerPurchase.findMany({
    where: { shop: session.shop },
    orderBy: { createdAt: "desc" },
  });

  return { records };
};

export const action = async ({ request }) => {
  const { session, redirect } = await authenticate.admin(request);
  const formData = await request.formData();

  const name = (formData.get("name") || "").toString().trim();
  const email = (formData.get("email") || "").toString().trim();
  const mobile = (formData.get("mobile") || "").toString().trim();
  const amountRaw = (formData.get("amount") || "").toString().trim();

  if (!name || !email || !mobile || !amountRaw) {
    return {
      error: "All fields are required.",
      values: { name, email, mobile, amount: amountRaw },
    };
  }

  const amount = Number.parseFloat(amountRaw);

  if (Number.isNaN(amount) || amount < 0) {
    return {
      error: "Amount must be a positive number.",
      values: { name, email, mobile, amount: amountRaw },
    };
  }

  await prisma.customerPurchase.create({
    data: {
      shop: session.shop,
      name,
      email,
      mobile,
      amount,
    },
  });

  return redirect("/app/customers");
};

export default function CustomersPage() {
  const data = useLoaderData();
  const records = data?.records ?? [];

  const formatAmount = (amount) => {
    if (amount == null) return "";
    if (typeof amount === "number") return amount.toFixed(2);
    if (typeof amount === "string") return amount;
    if (typeof amount.toString === "function") return amount.toString();
    return String(amount);
  };

  return (
    <s-page heading="Customers">
      <s-section heading="Add customer purchase">
        <Form method="post">
          <s-stack direction="block" gap="base">
            <label>
              <s-text>Name</s-text>
              <input name="name" type="text" required />
            </label>
            <label>
              <s-text>Email</s-text>
              <input name="email" type="email" required />
            </label>
            <label>
              <s-text>Mobile</s-text>
              <input name="mobile" type="tel" required />
            </label>
            <label>
              <s-text>Amount purchased</s-text>
              <input name="amount" type="number" step="0.01" min="0" required />
            </label>
            <s-button type="submit">Save</s-button>
          </s-stack>
        </Form>
      </s-section>

      <s-section heading="Recorded customers">
        {records.length === 0 ? (
          <s-paragraph>No customer purchases recorded yet.</s-paragraph>
        ) : (
          <s-box
            padding="base"
            borderWidth="base"
            borderRadius="base"
            background="subdued"
          >
            <s-stack direction="inline" gap="base" alignment="space-between">
              <s-heading level="3">Saved records</s-heading>
              <a href="/app/customers/export" download>
                <s-button type="button" variant="secondary">
                  Export CSV
                </s-button>
              </a>
            </s-stack>
            <table style={{ width: "100%", borderCollapse: "collapse" }}>
              <thead>
                <tr>
                  <th style={{ textAlign: "left" }}>Name</th>
                  <th style={{ textAlign: "left" }}>Email</th>
                  <th style={{ textAlign: "left" }}>Mobile</th>
                  <th style={{ textAlign: "right" }}>Amount</th>
                  <th style={{ textAlign: "left" }}>Currency</th>
                </tr>
              </thead>
              <tbody>
                {records.map((record) => (
                  <tr key={record.id}>
                    <td>{record.name}</td>
                    <td>{record.email}</td>
                    <td>{record.mobile}</td>
                    <td style={{ textAlign: "right" }}>
                      {formatAmount(record.amount)}
                    </td>
                    <td>—</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </s-box>
        )}
      </s-section>
    </s-page>
  );
}

