import type { Metadata } from 'next'
import Link from 'next/link'

import { LEGAL_EMAIL, LEGAL_ENTITY, LEGAL_PHONE, LegalContact, LegalPage } from '@/components/legal-page'

export const metadata: Metadata = { title: 'Terms of Service · Local Plant Supply' }

export default function TermsPage() {
  return (
    <LegalPage title="Terms of Service">
      <p>
        These Terms of Service (“Terms”) govern your use of the websites, web app, supplier portal, public
        links and text messaging program operated by {LEGAL_ENTITY} (“Local Plant Supply,” “we,” “us”).
        By using our services, or by agreeing to receive text messages from us, you agree to these Terms
        and to our <Link href="/privacy">Privacy Policy</Link>.
      </p>

      <h2>1. Our services</h2>
      <p>
        Local Plant Supply sources plants and landscape materials for customers from a network of growers,
        nurseries and suppliers. Our services include quotes, plant availability checks, order coordination,
        pickup and delivery scheduling, a portal for suppliers, and shared links to availability requests
        and orders.
      </p>

      <h2>2. Accounts</h2>
      <p>
        Some parts of our services require an account. You are responsible for keeping your sign-in
        credentials confidential and for activity under your account. Tell us promptly at{' '}
        <a href={`mailto:${LEGAL_EMAIL}`}>{LEGAL_EMAIL}</a> if you believe your account has been used
        without your permission. Shared links to availability requests or orders are meant for the people
        they were sent to; do not forward them to others.
      </p>

      <h2>3. Quotes, availability and orders</h2>
      <p>
        Plant availability, sizes and prices come from our suppliers and change often. A quote or
        availability response is an estimate and is not a binding offer until we confirm your order.
        Orders are subject to supplier confirmation, and any separate written agreement between you and
        Local Plant Supply for a specific job controls over these Terms where they conflict.
      </p>

      <h2 id="sms">4. SMS / text messaging terms</h2>
      <p>
        <strong>Program name:</strong> Local Plant Supply Text Messages.
      </p>
      <p>
        <strong>Program description.</strong> When you opt in, {LEGAL_ENTITY} sends text messages from
        its registered business phone numbers, delivered through our messaging provider Twilio. Depending
        on your relationship with us and what you opted in to, messages may include:
      </p>
      <ul>
        <li>
          <strong>Customer job updates</strong> — quotes, plant availability, order confirmations and
          status, and pickup or delivery coordination.
        </li>
        <li>
          <strong>Supplier requests</strong> — availability requests, order notifications and links to
          the supplier portal for growers and nurseries we work with.
        </li>
        <li>
          <strong>Account notifications</strong> — sign-in, password and verification codes and
          security alerts.
        </li>
        <li>
          <strong>Marketing messages</strong> — promotions, new inventory and offers, sent only if you
          separately opt in to marketing messages.
        </li>
      </ul>

      <h3>How you opt in</h3>
      <p>
        You opt in by giving us your mobile number and agreeing to receive text messages — for example by
        checking an unchecked consent box on one of our forms, by texting us first, or by telling a member
        of our team verbally or in writing that you want to receive texts at that number. Consent to
        marketing messages is requested separately from consent to transactional messages (job updates,
        supplier requests and account notifications). Consent to receive text messages, including
        marketing messages, is not a condition of any purchase. Marketing messages may be sent using an
        automated system.
      </p>

      <h3>Message frequency</h3>
      <p>
        Message frequency varies. Transactional messages are sent as your jobs, requests, orders or
        account activity require; marketing messages are occasional.
      </p>

      <h3>Costs</h3>
      <p>
        <strong>Message and data rates may apply.</strong> Charges are billed by and payable to your
        mobile carrier. Local Plant Supply does not charge for text messages.
      </p>

      <h3>How to opt out</h3>
      <p>
        You can cancel at any time. <strong>Reply STOP</strong> to any message (or reply CANCEL, END,
        QUIT, UNSUBSCRIBE or STOPALL). We will send one message confirming that you have been
        unsubscribed, and after that you will no longer receive text messages from that number. To opt
        out of marketing messages only, contact us and we will keep sending the transactional messages
        you still want. To rejoin, reply START or UNSTOP, or opt in again as described above.
      </p>

      <h3>Help</h3>
      <p>
        <strong>Reply HELP</strong> to any message for help, or contact us at{' '}
        <a href={`mailto:${LEGAL_EMAIL}`}>{LEGAL_EMAIL}</a> or{' '}
        <a href={`tel:+1${LEGAL_PHONE.replace(/-/g, '')}`}>{LEGAL_PHONE}</a>.
      </p>

      <h3>Carriers and delivery</h3>
      <p>
        Supported carriers include major U.S. carriers such as AT&amp;T, T-Mobile and Verizon, as well as
        many regional carriers. Mobile carriers are not liable for delayed or undelivered messages. We do
        not guarantee that messages will be delivered or delivered on time; do not rely on text messages
        for anything time-critical without confirming with us.
      </p>

      <h3>Your number</h3>
      <p>
        You represent that you are the account holder or authorized user of the mobile number you give us.
        If you change or give up that number, let us know or reply STOP so that messages do not reach the
        number’s next owner.
      </p>

      <h3>Privacy</h3>
      <p>
        We handle your mobile number and messaging data as described in our{' '}
        <Link href="/privacy">Privacy Policy</Link>. We do not sell or share your mobile number or text
        messaging opt-in data and consent with third parties or affiliates for their marketing or
        promotional purposes.
      </p>

      <h2>5. Acceptable use</h2>
      <p>
        Do not misuse our services: do not attempt to access accounts, portals or records that are not
        yours, interfere with or disrupt the services, or use them for anything unlawful.
      </p>

      <h2>6. Disclaimers and limitation of liability</h2>
      <p>
        Our services are provided “as is” and “as available.” To the fullest extent permitted by law,
        Local Plant Supply disclaims all implied warranties and is not liable for indirect, incidental,
        special or consequential damages arising from your use of the services, including from delayed or
        undelivered messages.
      </p>

      <h2>7. Governing law</h2>
      <p>
        These Terms are governed by the laws of the State of Texas, without regard to its conflict-of-law
        rules.
      </p>

      <h2>8. Changes to these Terms</h2>
      <p>
        We may update these Terms from time to time. We will post the updated Terms on this page and
        change the effective date above. Continuing to use our services or to receive text messages after
        a change means you accept the updated Terms.
      </p>

      <h2>9. Contact us</h2>
      <LegalContact />
    </LegalPage>
  )
}
