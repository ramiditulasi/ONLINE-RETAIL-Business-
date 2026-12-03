export const metadata = { title: 'Contact – Gentry' };
const email = process.env.NEXT_PUBLIC_SUPPORT_EMAIL;
const phone = process.env.NEXT_PUBLIC_SUPPORT_PHONE;
export default function Contact() {
  return (
    <div className="legal">
      <h1>Contact us</h1>
      <p>Questions about an order, a size or delivery? Get in touch and we will help.</p>
      {email && <p>Email: <a href={`mailto:${email}`}><u>{email}</u></a></p>}
      {phone && <p>Phone: <a href={`tel:${phone}`}><u>{phone}</u></a></p>}
      {!email && !phone && <p className="muted">Contact details will appear here soon. For now, reply to your order confirmation email.</p>}
      <h2>Track your order</h2>
      <p>Sign in and open <a href="/orders"><u>My orders</u></a> to see where your order is.</p>
    </div>
  );
}
