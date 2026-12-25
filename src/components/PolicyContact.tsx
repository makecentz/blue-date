import Link from "next/link";

export function PolicyContact() {
  const email = process.env.SUPPORT_EMAIL;
  return (
    <p>
      Blue Date is operated by Ecommerce Experts LLC in the United States. Contact us through{" "}
      <Link className="font-semibold text-blue underline" href="/support">Support</Link>
      {email && (
        <>
          {" "}or email <a className="font-semibold text-blue underline" href={"mailto:" + email}>{email}</a>
        </>
      )}
      .
    </p>
  );
}
