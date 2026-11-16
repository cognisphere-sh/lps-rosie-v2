#!/usr/bin/env python3
"""Pure email/preview formatter and MIME composer. Never sends, claims or reads credentials."""
import argparse
import hashlib
import html
import json
import re
from collections import Counter
from datetime import datetime, time
from email import policy
from email.message import EmailMessage
from email.utils import format_datetime
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import urlparse
from zoneinfo import ZoneInfo

ARTIFACTS = Path(__file__).resolve().parents[1] / 'artifacts'
SENDER = 'chris.r@localplantsupply.com'
RECIPIENT = 'chris@localplantsupply.com'
FONT = "font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Arial,sans-serif;"


def esc(value):
    return html.escape(str(value), quote=True)


def link(value):
    p = urlparse(value)
    if p.scheme != 'https' or not p.hostname or p.username or p.password:
        raise ValueError('source links must be public HTTPS URLs')
    return esc(value)


class Words(HTMLParser):
    def __init__(self):
        super().__init__()
        self.text = []

    def handle_data(self, data):
        self.text.append(data)


def word_count(markup):
    parser = Words()
    parser.feed(markup)
    return len(' '.join(parser.text).split())


def short_date(value):
    return datetime.strptime(value, '%Y-%m-%d').strftime('%b %d').replace(' 0', ' ')


def article_row(article, number):
    # Every source fact and qualification comes from the same accepted issue fields.
    return f'''<tr><td style="padding:0 26px 26px;{FONT}">
<p style="margin:0 0 9px;font-size:14px;line-height:20px;font-weight:700;color:#52745c;">{number:02d}</p>
<h2 style="margin:0 0 10px;font-size:22px;line-height:28px;color:#173f32;">{esc(article['title'])}</h2>
<p style="margin:0 0 10px;font-size:14px;line-height:22px;color:#53665a;">{esc(article['location'])}{(', ' + esc(article['county']) + ' County') if article.get('county') else ''}<br><strong>{esc(article['stage'])}</strong></p>
<p style="margin:0 0 14px;font-size:16px;line-height:25px;color:#20362c;">{esc(article['summary'])}</p>
{('<p style="margin:0 0 14px;font-size:15px;line-height:23px;color:#3d5747;"><strong>New since prior coverage:</strong> ' + esc(article['materialUpdate']) + '</p>') if article.get('materialUpdate') else ''}
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="width:100%;border-collapse:collapse;background-color:#f0f5ef;"><tr><td style="padding:12px 14px;border-left:3px solid #7e9e81;font-size:15px;line-height:23px;color:#3d5747;{FONT}"><strong>Why watch · inference</strong><br>{esc(article['landscapePotential'])}</td></tr></table>
<p style="margin:14px 0 0;font-size:14px;line-height:22px;color:#53665a;">{esc(article['source'])} · {esc(short_date(article['publishedDate']))}{(' · ' + esc(article['dateLabel'])) if article.get('dateLabel') else ''}</p>
<a href="{link(article['url'])}" style="display:inline-block;padding:12px 0;font-size:15px;line-height:20px;font-weight:600;color:#245d45;text-decoration:underline;">Read source →</a>
</td></tr><tr><td style="padding:0 26px 26px;"><div role="presentation" style="border-top:1px solid #dce5dd;"></div></td></tr>'''


def lead_row(lead):
    # Preserve ALL verified fit/caveat sentences, including merger and office-inbox context.
    fit = ''
    for part in re.split(r'(https://[^\s<>\"\x27]+)', lead['fit']):
        if part.startswith('https://'):
            url = part.rstrip('.,;)')
            fit += (f'<a href="{link(url)}" style="color:#245d45;text-decoration:underline;">'
                    'Supporting firm detail →</a>' + esc(part[len(url):]))
        else:
            fit += esc(part)
    contact = ''
    if lead.get('name') and lead.get('role'):
        contact += f'<p style="margin:12px 0 0;font-size:14px;line-height:22px;color:#53665a;">Listed role · not assumed decision-maker: <strong>{esc(lead["name"])}</strong><br>{esc(lead["role"])}</p>'
    if lead.get('email'):
        email = lead['email']
        if not re.fullmatch(r'[^\s@<>\"\x27]+@[^\s@<>\"\x27]+\.[^\s@<>\"\x27]+', email):
            raise ValueError('invalid public business email')
        contact += f'<p style="margin:10px 0 0;font-size:14px;line-height:20px;color:#53665a;">Published business email</p><a href="mailto:{esc(email)}" style="display:block;padding:10px 0;font-size:15px;line-height:24px;color:#245d45;text-decoration:underline;overflow-wrap:anywhere;">{esc(email)}</a>'
    if lead.get('phone'):
        contact += f'<p style="margin:0 0 8px;font-size:15px;line-height:23px;color:#20362c;">{esc(lead["phone"])}</p>'
    if lead.get('contactFormUrl'):
        contact += f'<a href="{link(lead["contactFormUrl"])}" style="display:inline-block;padding:12px 0;font-size:15px;line-height:20px;color:#245d45;">Business contact form →</a>'
    if lead.get('projectEvidenceUrl'):
        contact += (f'<p style="margin:8px 0;font-size:14px;line-height:22px;color:#53665a;">'
                    f'{esc(lead["projectEvidence"])}<br><a href="{link(lead["projectEvidenceUrl"])}" '
                    'style="color:#245d45;text-decoration:underline;">Project participation source →</a></p>')
    if lead.get('materialUpdate'):
        contact += f'<p style="font-size:14px;line-height:22px;color:#53665a;">New since prior coverage: {esc(lead["materialUpdate"])}</p>'
    return f'''<tr><td style="padding:24px 26px;border-top:1px solid #dce5dd;{FONT}">
<h3 style="margin:0 0 7px;font-size:21px;line-height:27px;color:#173f32;">{esc(lead['firm'])}</h3>
<p style="margin:0 0 12px;font-size:14px;line-height:22px;font-weight:600;color:#52745c;">{esc(lead['relationship'])}</p>
<p style="margin:0;font-size:15px;line-height:23px;color:#3d5747;">{fit}</p>
{contact}<a href="{link(lead['officialSourceUrl'])}" style="display:inline-block;padding:12px 0;font-size:14px;line-height:20px;color:#245d45;text-decoration:underline;">Official firm page →</a>
<p style="margin:0;font-size:14px;line-height:21px;color:#53665a;">Contact checked {esc(short_date(lead['verifiedDate']))}</p>
</td></tr>'''


def render(issue, canonical_plain):
    marker = f'AUSTIN LANDSCAPE & PROJECT BRIEF | {issue["date"]}'
    if not canonical_plain.startswith(marker + '\n'):
        raise ValueError('canonical plain first-line marker mismatch')
    if issue['coverageStart'] not in canonical_plain:
        raise ValueError('coverage dates diverge from canonical plaintext')
    for article in issue['articles']:
        for field in ['title', 'source', 'location', 'publishedDate', 'summary', 'stage', 'landscapePotential', 'url', 'county', 'materialUpdate', 'dateLabel']:
            if article.get(field) and article[field] not in canonical_plain:
                raise ValueError(f'HTML input diverges from canonical plaintext: {field}')
    for lead in issue['leads']:
        for field in ['firm', 'relationship', 'fit', 'name', 'role', 'officialSourceUrl', 'email', 'phone', 'verifiedDate', 'contactFormUrl', 'projectEvidenceUrl', 'projectEvidence', 'materialUpdate']:
            if lead.get(field) and lead[field] not in canonical_plain:
                raise ValueError(f'firm data diverges from canonical plaintext: {field}')
    article_rows = []
    budgets = Counter()
    for number, article in enumerate(issue['articles'], 1):
        fragment = article_row(article, number)
        article_rows.append(fragment)
        budgets[urlparse(article['url']).hostname] += word_count(fragment)
    if any(words > 250 for words in budgets.values()):
        raise ValueError('one website exceeds aggregate 250-word HTML article budget')
    date = datetime.strptime(issue['date'], '%Y-%m-%d')
    hosts = sorted(budgets)
    coverage = (f"Publication-date coverage: {short_date(issue['coverageStart'])}–{short_date(issue['date'])}. "
                f"Story websites: {', '.join(hosts)}. Access and relevance checks limited the selection; "
                "this is not an exhaustive market inventory or evidence that the market is quiet. "
                f"Firm contacts were checked on official websites {short_date(issue['date'])}.")
    values = {'__DATE__': esc(date.strftime('%A, %B %d, %Y').replace(' 0', ' ')),
              '__STORY_COUNT__': str(len(issue['articles'])), '__LEAD_COUNT__': str(len(issue['leads'])),
              '__QUIET_NOTE__': esc(issue.get('quietNote', 'Source-checked stories, ranked for landscape relevance.')),
              '__ARTICLE_ROWS__': ''.join(article_rows),
              '__LEAD_ROWS__': ''.join(lead_row(lead) for lead in issue['leads']),
              '__COVERAGE_NOTE__': esc(coverage)}
    fragment = (ARTIFACTS / 'email-shell.html').read_text()
    for token, value in values.items():
        fragment = fragment.replace(token, value)
    email = ('<!doctype html><html lang="en"><head><meta charset="utf-8">'
             '<meta name="viewport" content="width=device-width,initial-scale=1">'
             '<meta name="color-scheme" content="light">'
             '<title>Austin Landscape Brief</title></head>'
             '<body style="margin:0;padding:0;background-color:#edf1ec;">' + fragment + '</body></html>')
    preview = (ARTIFACTS / 'email-preview.html').read_text().replace('__EMAIL_FRAGMENT__', fragment).replace('__PLAIN_TEXT__', esc(canonical_plain)).replace('__ISSUE_DATE_LABEL__', esc(date.strftime('%B %d, %Y').replace(' 0', ' ')))
    return email, preview, dict(budgets)


def compose_mime(issue, canonical_plain, email_html):
    # Pure fixed-envelope RFC2822 composition; only the Daisy relay can claim/send it.
    message = EmailMessage(policy=policy.SMTP)
    message['From'] = SENDER
    message['To'] = RECIPIENT
    message['Subject'] = f'Austin Landscape Brief | {issue["date"]}'
    issue_day = datetime.strptime(issue['date'], '%Y-%m-%d').date()
    message['Date'] = format_datetime(datetime.combine(issue_day, time(8), ZoneInfo('America/Chicago')))
    message.set_content(canonical_plain)
    message.add_alternative(email_html, subtype='html')
    return message.as_bytes()


def write_preview(issue_path, plain_path, output_dir, expected_hash):
    issue_path, plain_path, output_dir = Path(issue_path), Path(plain_path), Path(output_dir)
    raw = plain_path.read_bytes()
    sha = hashlib.sha256(raw).hexdigest()
    if sha != expected_hash:
        raise ValueError('immutable canonical plaintext hash mismatch')
    issue = json.loads(issue_path.read_text())
    plain = raw.decode('utf-8')
    email, preview, budgets = render(issue, plain)
    outputs = {'email.html': email.encode(), 'preview.html': preview.encode(), 'email.txt': raw,
               'email-preview.eml': compose_mime(issue, plain, email)}
    for filename in outputs:
        if (output_dir / filename).resolve() in {issue_path.resolve(), plain_path.resolve()}:
            raise ValueError('never overwrite immutable accepted inputs')
    output_dir.mkdir(parents=True, exist_ok=True)
    for filename, content in outputs.items():
        (output_dir / filename).write_bytes(content)
    manifest = {'previewOnly': True, 'transportActivated': False, 'date': issue['date'],
                'canonicalPlainSHA256': sha, 'htmlSHA256': hashlib.sha256(email.encode()).hexdigest(),
                'htmlArticleWordsByWebsite': budgets, 'plainBytesPreserved': True,
                'emailClientRenderVerified': False}
    (output_dir / 'manifest.json').write_text(json.dumps(manifest, indent=2)+'\n')
    return manifest


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--issue', type=Path, required=True)
    parser.add_argument('--canonical-plain', type=Path, required=True)
    parser.add_argument('--expected-plain-sha256', required=True)
    parser.add_argument('--output-dir', type=Path, required=True)
    args = parser.parse_args()
    print(json.dumps(write_preview(args.issue, args.canonical_plain, args.output_dir, args.expected_plain_sha256), indent=2))


if __name__ == '__main__':
    main()
