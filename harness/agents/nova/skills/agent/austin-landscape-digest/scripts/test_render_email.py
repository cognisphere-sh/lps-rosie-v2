import ast
import base64
import copy
import hashlib
import inspect
import json
import sqlite3
import subprocess
import sys
import tempfile
import unittest
from email import policy
from email.parser import BytesParser
from html.parser import HTMLParser
from pathlib import Path

import render_email as renderer


class Tags(HTMLParser):
    def __init__(self):
        super().__init__()
        self.tags = []
        self.links = []

    def handle_starttag(self, tag, attrs):
        self.tags.append(tag)
        values = dict(attrs)
        if 'href' in values:
            self.links.append(values['href'])


class EmailFormatTests(unittest.TestCase):
    def setUp(self):
        self.issue = {
            'date': '2026-11-13', 'coverageStart': '2026-11-06',
            'quietNote': 'One synthetic story; no real business reporting.',
            'articles': [{'title': 'Synthetic project', 'source': 'Synthetic publisher',
                          'url': 'https://example.com/story', 'publishedDate': '2026-11-12',
                          'location': 'Austin', 'county': 'Travis', 'stage': 'Review pending',
                          'summary': 'A fictional proposal for offline tests.',
                          'landscapePotential': 'Hypothetical relevance only; no buying signal.'}],
            'leads': [{'firm': 'Synthetic Landscape Studio', 'firmKey': 'synthetic',
                       'relationship': 'Austin-fit prospect — no verified project tie',
                       'fit': 'A synthetic Austin practice. This is not a real lead.',
                       'name': 'Synthetic Person', 'role': 'Listed synthetic role',
                       'email': 'office@example.com', 'phone': '000-000-0000',
                       'officialSourceUrl': 'https://example.org/contact', 'verifiedDate': '2026-11-13'}],
        }

    def plain(self, issue=None):
        issue = issue or self.issue
        values = [f'AUSTIN LANDSCAPE & PROJECT BRIEF | {issue["date"]}', issue['coverageStart']]
        for a in issue['articles']:
            values += [str(v) for v in a.values()]
        for lead in issue['leads']:
            values += [str(v) for v in lead.values()]
        return '\n'.join(values)+'\n'

    def test_table_inline_layout_no_remote_assets_or_scripts(self):
        email, preview, budgets = renderer.render(self.issue, self.plain())
        parsed = Tags()
        parsed.feed(email)
        self.assertIn('table', parsed.tags)
        self.assertFalse(set(parsed.tags) & {'script', 'img', 'iframe', 'link', 'form'})
        self.assertIn('max-width:600px', email)
        self.assertNotIn('display:grid', email)
        self.assertNotIn('display:flex', email)
        self.assertIn('font-size:16px', email)
        self.assertIn('Private design preview', preview)
        self.assertIn('not sent', preview)
        self.assertLessEqual(budgets['example.com'], 220)

    def test_original_links_and_qualifications_preserved(self):
        email, _, _ = renderer.render(self.issue, self.plain())
        parsed = Tags()
        parsed.feed(email)
        self.assertIn(self.issue['articles'][0]['url'], parsed.links)
        self.assertIn(self.issue['leads'][0]['officialSourceUrl'], parsed.links)
        self.assertIn('mailto:office@example.com', parsed.links)
        self.assertIn('no verified project tie', email)
        self.assertIn('inference', email)
        self.assertIn('not a bid or buying signal', email)
        self.assertIn('Published business email', email)
        self.assertIn('not assumed decision-maker', email)
        self.assertNotIn('provider_id', email)

    def test_untrusted_text_escaped_and_unsafe_link_rejected(self):
        self.issue['articles'][0]['title'] = '<script>alert(1)</script>'
        email, _, _ = renderer.render(self.issue, self.plain())
        self.assertIn('&lt;script&gt;', email)
        self.assertNotIn('<script>', email)
        self.issue['articles'][0]['url'] = 'javascript:alert(1)'
        with self.assertRaises(ValueError):
            renderer.render(self.issue, self.plain())

    def test_changed_content_or_marker_rejected(self):
        plain = self.plain()
        self.issue['articles'][0]['summary'] = 'A fact not in the canonical issue.'
        with self.assertRaises(ValueError):
            renderer.render(self.issue, plain)
        with self.assertRaises(ValueError):
            renderer.render(self.issue, 'Wrong marker\n'+plain)

    def test_website_budget_groups_multiple_urls(self):
        for n, host in enumerate(['example.com', 'example.com']):
            a = copy.deepcopy(self.issue['articles'][0])
            a.update(url=f'https://{host}/{n}', summary=('word ' * 135).strip())
            if n == 0:
                self.issue['articles'] = [a]
            else:
                self.issue['articles'].append(a)
        with self.assertRaisesRegex(ValueError, 'aggregate'):
            renderer.render(self.issue, self.plain())
        self.issue['articles'][1]['url'] = 'https://other.example/second'
        _, _, budgets = renderer.render(self.issue, self.plain())
        self.assertEqual(len(budgets), 2)

    def test_full_fit_keeps_names_merger_and_office_qualifications(self):
        self.issue['leads'][0]['fit'] = ('Works include St. John Commons. No project role is verified. '
            'The site carries a merger notice. This is a general office inbox. '
            'Role source: https://example.org/about .')
        email, _, _ = renderer.render(self.issue, self.plain())
        self.assertIn('St. John Commons.', email)
        self.assertIn('No project role is verified.', email)
        self.assertIn('merger notice', email)
        self.assertIn('general office inbox', email)
        self.assertIn('Supporting firm detail', email)
        parsed = Tags(); parsed.feed(email)
        self.assertIn('https://example.org/about', parsed.links)
        self.assertIn('no verified project tie', email)

    def test_optional_updates_project_evidence_and_phone_only_contact(self):
        self.issue['articles'][0]['materialUpdate'] = 'A synthetic new-stage update.'
        lead = self.issue['leads'][0]
        del lead['email']
        lead.update(relationship='Project participant', projectEvidence='Synthetic named participation.',
                    projectEvidenceUrl='https://example.org/participant', materialUpdate='New synthetic project tie.')
        email, _, _ = renderer.render(self.issue, self.plain())
        self.assertIn('Travis County', email)
        for value in ['A synthetic new-stage update.', 'Synthetic named participation.',
                      'https://example.org/participant', 'New synthetic project tie.', '000-000-0000']:
            self.assertIn(value, email)
        self.assertNotIn('Published business email', email)
        self.assertIn('Firm contacts: 1', email)
        self.assertIn('Firms to know', email)
        self.assertIn('Project roles are verified only where evidence is shown.', email)
        self.assertNotIn('not a confirmed role in the projects above', email)

    def test_changed_optional_contact_or_update_rejected(self):
        plain = self.plain()
        self.issue['leads'][0]['contactFormUrl'] = 'https://example.org/unowned-form'
        with self.assertRaises(ValueError):
            renderer.render(self.issue, plain)

    def test_multipart_has_plain_first_html_second_and_fixed_envelope(self):
        plain = self.plain()
        email, _, _ = renderer.render(self.issue, plain)
        msg = BytesParser(policy=policy.default).parsebytes(renderer.compose_mime(self.issue, plain, email))
        self.assertEqual(msg.get_content_type(), 'multipart/alternative')
        self.assertEqual([p.get_content_type() for p in msg.iter_parts()], ['text/plain', 'text/html'])
        self.assertEqual(msg['From'], renderer.SENDER)
        self.assertEqual(msg['To'], renderer.RECIPIENT)
        self.assertIsNone(msg['Cc'])
        self.assertIsNone(msg['Bcc'])
        decoded = msg.get_body(preferencelist=('plain',)).get_content().replace('\r\n', '\n')
        self.assertEqual(decoded, plain)
        self.assertEqual(hashlib.sha256(decoded.encode()).hexdigest(), hashlib.sha256(plain.encode()).hexdigest())

    def test_actual_gws_decoder_and_durable_guard_roundtrip_offline(self):
        plain = self.plain()
        email, _, _ = renderer.render(self.issue, plain)
        msg = BytesParser(policy=policy.default).parsebytes(renderer.compose_mime(self.issue, plain, email))
        payload = {'mimeType': 'multipart/alternative', 'parts': [
            {'mimeType': part.get_content_type(), 'body': {'data': base64.urlsafe_b64encode(part.get_payload(decode=True)).decode()}}
            for part in msg.iter_parts()
        ]}
        agent = Path(__file__).resolve().parents[4]
        decoder = agent.parents[1] / 'plugins/gws/seed/scripts/gws/format-email-lib.mjs'
        code = f'import {{pickTextBody}} from {json.dumps(decoder.as_uri())}; let s="";for await(const c of process.stdin)s+=c;process.stdout.write(pickTextBody(JSON.parse(s)));'
        decoded = subprocess.run(['node', '--input-type=module', '-e', code], input=json.dumps(payload).encode(),
                                 capture_output=True, check=True).stdout.decode()
        self.assertIn('\r\n', decoded)  # Feed actual SMTP line endings to the unchanged guard.
        self.assertEqual(decoded.replace('\r\n', '\n'), plain)
        guard_path = agent.parent / 'daisy/skills/agent/supplier-email-routing/scripts'
        sys.path.insert(0, str(guard_path))
        try:
            from generated_digest import classify
            with tempfile.TemporaryDirectory() as tmp:
                root = Path(tmp)
                (root/'config.json').write_text(json.dumps({'owner':'daisy','from':renderer.SENDER,'to':renderer.RECIPIENT}))
                db = sqlite3.connect(root/'issues.sqlite3')
                db.execute('CREATE TABLE issues(date TEXT,status TEXT,payload TEXT,body_hash TEXT,attempts INTEGER,claimed_at TEXT,provider_id TEXT)')
                db.execute('INSERT INTO issues VALUES(?,?,?,?,?,?,?)', ('2026-11-13','claimed','{"date":"2026-11-13"}',hashlib.sha256(plain.encode()).hexdigest(),1,'fixture-time',None))
                db.commit(); db.close()
                result = classify({'from':renderer.SENDER,'to':renderer.RECIPIENT,'subject':'Austin Landscape Brief | 2026-11-13',
                                   'messageId':'unknown-before-response','body':decoded,'bodyIsComplete':True},root)
                self.assertEqual(result['action'], 'generated_digest_noop')
        finally:
            sys.path.remove(str(guard_path))

    def test_files_preserve_immutable_plain_bytes_and_inputs(self):
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            ip, pp = root/'issue.json', root/'accepted.txt'
            ip.write_text(json.dumps(self.issue))
            pp.write_text(self.plain())
            before = [(p.read_bytes(),p.stat().st_mtime_ns) for p in [ip,pp]]
            sha = hashlib.sha256(pp.read_bytes()).hexdigest()
            result = renderer.write_preview(ip,pp,root/'preview',sha)
            self.assertEqual((root/'preview/email.txt').read_bytes(),pp.read_bytes())
            self.assertEqual(before,[(p.read_bytes(),p.stat().st_mtime_ns) for p in [ip,pp]])
            self.assertTrue(result['previewOnly'])
            self.assertFalse(result['transportActivated'])
            with self.assertRaisesRegex(ValueError,'hash mismatch'):
                renderer.write_preview(ip,pp,root/'bad','0'*64)

    def test_offline_module_has_no_live_transport_or_business_import(self):
        tree = ast.parse(inspect.getsource(renderer))
        imported = set()
        for node in ast.walk(tree):
            if isinstance(node,ast.Import): imported.update(n.name.split('.')[0] for n in node.names)
            if isinstance(node,ast.ImportFrom) and node.module: imported.add(node.module.split('.')[0])
        self.assertFalse(imported & {'subprocess','smtplib','requests','socket','sqlite3'})


if __name__ == '__main__':
    unittest.main()
