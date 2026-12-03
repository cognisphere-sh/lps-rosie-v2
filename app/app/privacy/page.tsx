import type { Metadata } from 'next'
import Link from 'next/link'

import { LEGAL_EMAIL, LEGAL_ENTITY, LegalContact, LegalPage } from '@/components/legal-page'

export const metadata: Metadata = { title: 'Privacy Policy · Local Plant Supply' }

export default function PrivacyPage() {
  return (
    <LegalPage title="Privacy Policy">
      <p>
        This Privacy Policy explains how {LEGAL_ENTITY} (“Local Plant Supply,” “we,” “us”) collects,
        uses and protects information when you use our websites, web app, supplier portal, public links
        and text messaging program. Our <Link href="/terms">Terms of Service</Link> also apply.
      </p>

      <h2>1. Information we collect</h2>
      <ul>
        <li>
          <strong>Contact information</strong> — your name, company, email address, mobile and other
          phone numbers, and job site or delivery address.
        </li>
        <li>
          <strong>Job and order information</strong> — the plants and materials you request, quotes,
          availability, orders, pickup and delivery details, and notes you share with us.
        </li>
        <li>
          <strong>Supplier information</strong> — for growers and nurseries, your business details,
          contacts, inventory, availability and pricing responses.
        </li>
        <li>
          <strong>Messages</strong> — the content of texts, emails and chat messages you exchange with
          us, and records of your text messaging consent and opt-out requests.
        </li>
        <li>
          <strong>Account and technical information</strong> — sign-in details, and basic technical data
          such as device, browser and access logs. We use cookies that are necessary to keep you signed in
          and to run the app; we do not use advertising cookies.
        </li>
      </ul>

      <h2>2. How we use information</h2>
      <ul>
        <li>To prepare quotes, check availability, place and fulfil orders, and coordinate pickup and delivery.</li>
        <li>To communicate with you by text, email, phone and chat about your jobs, requests, orders and account.</li>
        <li>To send marketing messages, only if you have opted in to receive them.</li>
        <li>To secure your account, including sign-in and verification codes.</li>
        <li>To run, maintain and improve our services, and to comply with legal obligations.</li>
      </ul>

      <h2 id="sms">3. Text messaging and your mobile number</h2>
      <p>
        If you opt in to text messages, we use your mobile number and consent to send you the messages
        described in the <Link href="/terms#sms">SMS terms</Link> of our Terms of Service. Messages are
        delivered through our messaging provider, Twilio, which processes your number and message
        content on our behalf only to deliver those messages.
      </p>
      <p>
        <strong>
          No mobile information will be shared with third parties or affiliates for marketing or
          promotional purposes. Text messaging originator opt-in data and consent will not be shared with
          any third parties.
        </strong>{' '}
        All the categories of sharing described in this Privacy Policy exclude text messaging originator
        opt-in data and consent.
      </p>
      <p>
        You can opt out at any time by replying STOP to any message. Reply HELP for help. Message and
        data rates may apply, and message frequency varies.
      </p>

      <h2>4. How we share information</h2>
      <p>We do not sell your personal information. We share it only as follows:</p>
      <ul>
        <li>
          <strong>Suppliers and customers, to fulfil your job.</strong> We share the details needed to
          source and deliver your order — for example, plant lists and delivery details with the suppliers
          filling it, or a supplier’s availability and pricing with the customer it is quoted to.
        </li>
        <li>
          <strong>Service providers</strong> that host our app and data, deliver text messages and email,
          and provide software tools (including AI-assisted tools) that help us process requests. They
          may use the information only to provide services to us.
        </li>
        <li>
          <strong>Legal and safety reasons</strong> — when required by law, or to protect the rights,
          property or safety of Local Plant Supply, our users or others.
        </li>
        <li>
          <strong>Business transfers</strong> — as part of a merger, acquisition or sale of assets, subject
          to this Privacy Policy.
        </li>
      </ul>
      <p>
        None of this sharing includes your mobile number for third-party marketing, or your text messaging
        opt-in data and consent, as stated in section 3.
      </p>

      <h2>5. Data retention</h2>
      <p>
        We keep information for as long as needed to provide our services, keep business and tax records,
        resolve disputes and meet legal obligations. We keep records of text messaging consent and
        opt-outs so that we can honor your choices.
      </p>

      <h2>6. Security</h2>
      <p>
        We use reasonable administrative, technical and physical safeguards, including encrypted
        connections and access controls, to protect your information. No method of transmission or
        storage is completely secure.
      </p>

      <h2>7. Your choices</h2>
      <ul>
        <li>Opt out of text messages by replying STOP, or of marketing messages only by contacting us.</li>
        <li>
          Ask to access, correct or delete your personal information by emailing{' '}
          <a href={`mailto:${LEGAL_EMAIL}`}>{LEGAL_EMAIL}</a>. We may keep some information where the law
          requires it or for legitimate business records.
        </li>
      </ul>

      <h2>8. Children</h2>
      <p>
        Our services are intended for businesses and adults. We do not knowingly collect personal
        information from children under 13.
      </p>

      <h2>9. Changes to this Privacy Policy</h2>
      <p>
        We may update this Privacy Policy from time to time. We will post the updated policy on this page
        and change the effective date above.
      </p>

      <h2>10. Contact us</h2>
      <LegalContact />
    </LegalPage>
  )
}
