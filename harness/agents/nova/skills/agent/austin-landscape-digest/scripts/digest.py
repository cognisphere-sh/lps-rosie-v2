#!/usr/bin/env python3
"""Local-only issue validation, plaintext rendering and send-attempt journal. No network/mail."""
import argparse
import hashlib
import json
import re
import sqlite3
import sys
from datetime import datetime, timedelta
from pathlib import Path
from urllib.parse import urlparse
from zoneinfo import ZoneInfo

TZ = ZoneInfo('America/Chicago')
SENDER = 'chris.r@localplantsupply.com'
RECIPIENT = 'chris@localplantsupply.com'
OWNER = 'daisy'
DEFAULT_ROOT = Path(__file__).resolve().parents[4] / 'workspace/threads/main/tasks/austin-news-digest/runtime'
COUNTIES = {'Travis', 'Williamson', 'Hays', 'Bastrop', 'Caldwell'}


def require(ok, message):
    if not ok:
        raise ValueError(message)


def text(value, label):
    require(isinstance(value, str) and bool(value.strip()), f'{label} required')
    require(not any(ord(c) < 32 and c not in '\n\t' for c in value), f'{label}: control character')
    return value.strip()


def url(value):
    value = text(value, 'URL')
    p = urlparse(value)
    require(p.scheme == 'https' and p.hostname and not p.username and not p.password, 'public HTTPS source URL required')
    require(p.hostname not in {'localhost', '127.0.0.1', '::1'}, 'public source URL required')
    return value


def day(value):
    require(isinstance(value, str) and re.fullmatch(r'\d{4}-\d{2}-\d{2}', value), 'ISO date required')
    return datetime.strptime(value, '%Y-%m-%d').date()


def stamp(now):
    return now.astimezone(TZ).isoformat(timespec='seconds')


class Digest:
    def __init__(self, root=DEFAULT_ROOT, now=None):
        self.root = Path(root)
        self.now = (now or datetime.now(TZ)).astimezone(TZ)
        self.config = json.loads((self.root / 'config.json').read_text())
        require(self.config.get('from') == SENDER and self.config.get('to') == RECIPIENT, 'approved personal-digest From/To mismatch')
        require(self.config.get('timezone') == 'America/Chicago', 'timezone mismatch')
        require(self.config.get('weekdays') == [0, 2, 4], 'approved Monday/Wednesday/Friday only')
        require(self.config.get('owner') == OWNER and self.config.get('ownerReady') is True, 'Daisy owner readiness required')
        # Historical flag name: accepted narrow NO-OP handling, not inbox/alias separation.
        require(self.config.get('receiveIsolationAccepted') is True, 'selected owner generated-digest NO-OP handling not accepted')
        self.db = sqlite3.connect(self.root / 'issues.sqlite3', timeout=10)
        self.db.row_factory = sqlite3.Row
        self.db.execute('''CREATE TABLE IF NOT EXISTS issues (
            date TEXT PRIMARY KEY, status TEXT NOT NULL, payload TEXT NOT NULL,
            body_hash TEXT NOT NULL, attempts INTEGER NOT NULL DEFAULT 0,
            claimed_at TEXT, accepted_at TEXT, provider_id TEXT, provider_thread TEXT, note TEXT)''')
        self.db.commit()

    def due(self, date, sending=False):
        d = day(date)
        require(d == self.now.date(), 'never prepare/send a previous or future local-date issue')
        require(d.weekday() in self.config['weekdays'], 'not an approved publication weekday')
        if sending:
            require(self.now.hour == 8, 'send window is 08:00–08:59 America/Chicago; report a missed window')
        return d

    def history(self):
        return [dict(r) for r in self.db.execute('SELECT * FROM issues ORDER BY date')]

    def validate(self, issue):
        d = self.due(issue.get('date'))
        require(issue.get('researchStatus') == 'complete', 'research incomplete/outage is not a quiet-news issue')
        require(len(issue.get('searchedSources', [])) >= 2, 'record at least two discovery/source checks')
        for source in issue['searchedSources']:
            text(source, 'searched source')
        text(issue.get('researchNote'), 'research note')
        articles, leads = issue.get('articles'), issue.get('leads')
        require(isinstance(articles, list) and len(articles) <= 10, 'at most 10 articles')
        require(isinstance(leads, list) and len(leads) <= 5, 'at most 5 leads')
        if len(articles) < 10:
            text(issue.get('quietNote'), 'fewer-than-ten explanation')
        previous = [json.loads(r['payload']) for r in self.history() if r['status'] == 'accepted']
        last_day = max((day(i['date']) for i in previous), default=None)
        cutoff = last_day if last_day else d - timedelta(days=7)
        require(issue.get('coverageStart') == cutoff.isoformat(), 'coverageStart must be last accepted issue date, or first issue minus seven days')
        prior_articles = [a for i in previous for a in i['articles']]
        prior_firms = {l['firmKey'] for i in previous for l in i['leads']}
        projects, urls, firms = set(), set(), set()
        for a in articles:
            for k in ['title', 'source', 'summary', 'location', 'stage', 'landscapePotential', 'projectKey']:
                text(a.get(k), k)
            require(a.get('county') in COUNTIES, 'article must be in the five-county metro')
            published = day(a.get('publishedDate'))
            require(cutoff <= published <= d, 'article outside honest publication-date coverage')
            require(day(a.get('verifiedDate')) == d, 'article must be source-checked for this issue')
            u, project = url(a.get('url')), a['projectKey']
            require(u not in urls and project not in projects, 'duplicate article/project within issue')
            urls.add(u)
            projects.add(project)
            if any(p['url'] == u or p['projectKey'] == project for p in prior_articles):
                text(a.get('materialUpdate'), 'repeated project/source needs a specific new material update')
            if last_day is None and published < d - timedelta(days=1):
                require(a.get('dateLabel') == 'Dated catch-up', 'initial older story must be labeled Dated catch-up')
        for lead in leads:
            for k in ['firm', 'firmKey', 'fit']:
                text(lead.get(k), k)
            require(lead['firmKey'] not in firms, 'duplicate firm within issue')
            firms.add(lead['firmKey'])
            if lead['firmKey'] in prior_firms:
                text(lead.get('materialUpdate'), 'repeat firm needs a material update, not contact rechecking alone')
            require(lead.get('relationship') in ['Project participant', 'Austin-fit prospect — no verified project tie'], 'honest lead relationship label required')
            if lead['relationship'] == 'Project participant':
                url(lead.get('projectEvidenceUrl'))
                text(lead.get('projectEvidence'), 'project-specific evidence')
            url(lead.get('officialSourceUrl'))
            require(day(lead.get('verifiedDate')) == d, 'business contacts must be checked for this issue')
            require(lead.get('email') or lead.get('phone') or lead.get('contactFormUrl'), 'official public business contact required')
            if lead.get('email'):
                require(re.fullmatch(r'[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+', lead['email']) is not None, 'invalid business email')
            if lead.get('contactFormUrl'):
                url(lead['contactFormUrl'])
            require(bool(lead.get('name')) == bool(lead.get('role')), 'named person needs explicitly listed role (or omit both)')
        return issue

    def render(self, issue):
        lines = [f'AUSTIN LANDSCAPE & PROJECT BRIEF | {issue["date"]}',
                 f'Coverage: {issue["coverageStart"]} through {issue["date"]} (publication dates).',
                 'Ranked for landscape-design relevance; potential is editorial inference, not a bid or buying signal.', '',
                 'ARTICLES']
        if issue.get('quietNote'):
            lines += [issue['quietNote'], '']
        for n, a in enumerate(issue['articles'], 1):
            label = f' | {a["dateLabel"]}' if a.get('dateLabel') else ''
            lines += [f'{n}. {a["title"]}', f'{a["source"]} | Published {a["publishedDate"]}{label}',
                      f'{a["location"]}, {a["county"]} County | Stage: {a["stage"]}', a['summary'],
                      f'Landscape potential (inference): {a["landscapePotential"]}', a['url']]
            if a.get('materialUpdate'):
                lines += [f'New since prior coverage: {a["materialUpdate"]}']
            lines += ['']
        lines += ['POTENTIAL LEADS — PUBLIC BUSINESS CONTACTS']
        if not issue['leads']:
            lines += ['No additional strong, verified firm leads for this issue.']
        for lead in issue['leads']:
            lines += ['', lead['firm'], lead['relationship'], lead['fit']]
            if lead.get('name'):
                lines += [f'{lead["name"]} — {lead["role"]} (listed role; not assumed decision-maker)']
            lines += [v for v in [lead.get('email'), lead.get('phone'), lead.get('contactFormUrl')] if v]
            lines += [f'Official contact source (checked {lead["verifiedDate"]}): {lead["officialSourceUrl"]}']
            if lead.get('projectEvidenceUrl'):
                lines += [f'Project participation evidence: {lead["projectEvidence"]}', lead['projectEvidenceUrl']]
            if lead.get('materialUpdate'):
                lines += [f'New since prior coverage: {lead["materialUpdate"]}']
        lines += ['', 'RESEARCH NOTE', issue['researchNote'], '',
                  'Personal digest only. No outreach or CRM actions performed.']
        return '\n'.join(lines) + '\n'

    def stage(self, issue):
        self.db.execute('BEGIN IMMEDIATE')
        try:
            self.validate(issue)
            date = issue['date']
            body = self.render(issue)
            digest = hashlib.sha256(body.encode()).hexdigest()
            old = self.db.execute('SELECT * FROM issues WHERE date=?', (date,)).fetchone()
            require(not old or old['status'] == 'staged', 'cannot replace an attempted or accepted issue')
            self.db.execute('INSERT INTO issues(date,status,payload,body_hash) VALUES(?,?,?,?) ON CONFLICT(date) DO UPDATE SET payload=excluded.payload,body_hash=excluded.body_hash',
                            (date, 'staged', json.dumps(issue), digest))
            self.db.commit()
        except Exception:
            self.db.rollback()
            raise
        return {'date': date, 'status': 'staged', 'bodyHash': digest, 'articles': len(issue['articles']), 'leads': len(issue['leads'])}

    def ready(self, date):
        self.due(date, sending=True)
        row = self.db.execute('SELECT * FROM issues WHERE date=?', (date,)).fetchone()
        require(row is not None and row['status'] == 'staged', 'no ready issue; do not send stale, attempted or incomplete content')
        self.validate(json.loads(row['payload']))
        return {'date': date, 'status': row['status'], 'to': RECIPIENT, 'from': SENDER, 'owner': OWNER}

    def claim(self, date):
        self.db.execute('BEGIN IMMEDIATE')
        try:
            self.ready(date)
            row = self.db.execute('SELECT * FROM issues WHERE date=?', (date,)).fetchone()
            require(row['attempts'] < 2, 'two attempts exhausted; stop and report')
            body = self.render(json.loads(row['payload']))
            require(hashlib.sha256(body.encode()).hexdigest() == row['body_hash'], 'body integrity mismatch')
            # File creation precedes claim; only the winning atomic DB transaction can return it.
            body_path = self.root / f'{date}-body.txt'
            body_path.write_text(body)
            body_path.chmod(0o600)
            self.db.execute("UPDATE issues SET status='claimed', attempts=attempts+1, claimed_at=? WHERE date=?", (stamp(self.now), date))
            self.db.commit()
        except Exception:
            self.db.rollback()
            raise
        return {'date': date, 'status': 'claimed', 'from': SENDER, 'to': RECIPIENT,
                'subject': f'Austin Landscape Brief | {date}', 'bodyFile': str(body_path.resolve()),
                'bodyHash': row['body_hash'], 'cc': [], 'bcc': []}

    def record(self, date, status, message_id=None, thread_id=None, note=None):
        require(status in ['accepted', 'uncertain'], 'only accepted or uncertain send results')
        if status == 'accepted':
            text(message_id, 'provider message ID')
            text(thread_id, 'provider thread ID')
        else:
            text(note, 'uncertainty/failure note')
        with self.db:
            row = self.db.execute('SELECT * FROM issues WHERE date=?', (date,)).fetchone()
            require(row is not None and row['status'] in ['claimed', 'uncertain'], 'result requires claimed/uncertain issue')
            self.db.execute('UPDATE issues SET status=?,accepted_at=?,provider_id=?,provider_thread=?,note=? WHERE date=?',
                            (status, stamp(self.now) if status == 'accepted' else None, message_id, thread_id, note, date))
        return {'date': date, 'status': status, 'providerId': message_id, 'providerThread': thread_id}

    def verified_not_sent(self, date, evidence):
        self.due(date, sending=True)
        text(evidence, 'Daisy Sent verification evidence; never retry on transport error alone')
        with self.db:
            row = self.db.execute('SELECT * FROM issues WHERE date=?', (date,)).fetchone()
            require(row is not None and row['status'] in ['claimed', 'uncertain'], 'requires an unresolved attempt')
            require(row['attempts'] < 2, 'two attempts exhausted; stop')
            self.db.execute("UPDATE issues SET status='staged',note=? WHERE date=?", (evidence, date))
        return {'date': date, 'status': 'staged', 'note': 'Owner verified no matching Sent message; one bounded retry available'}


def main():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument('--root', type=Path, default=DEFAULT_ROOT)
    p.add_argument('command', choices=['history', 'stage', 'ready', 'claim', 'record', 'verified-not-sent'])
    p.add_argument('--input', type=Path)
    p.add_argument('--date')
    p.add_argument('--status', choices=['accepted', 'uncertain'])
    p.add_argument('--message-id')
    p.add_argument('--thread-id')
    p.add_argument('--note')
    a = p.parse_args()
    d = Digest(a.root)
    try:
        if a.command == 'history':
            result = d.history()
        elif a.command == 'stage':
            require(a.input is not None, '--input required')
            result = d.stage(json.loads(a.input.read_text()))
        elif a.command == 'record':
            result = d.record(a.date, a.status, a.message_id, a.thread_id, a.note)
        elif a.command == 'verified-not-sent':
            result = d.verified_not_sent(a.date, a.note)
        else:
            result = getattr(d, a.command)(a.date)
        print(json.dumps(result, indent=2))
    finally:
        d.db.close()


if __name__ == '__main__':
    try:
        main()
    except (ValueError, OSError, sqlite3.Error, json.JSONDecodeError) as e:
        print(f'digest blocked: {e}', file=sys.stderr)
        sys.exit(1)
