#!/usr/bin/env python3
"""Read-only identification of Nova's explicitly approved generated digest; no mail/DB actions."""
import argparse
import hashlib
import json
import re
import sqlite3
from datetime import date
from email.utils import getaddresses
from pathlib import Path

FROM = 'chris.r@localplantsupply.com'
TO = 'chris@localplantsupply.com'
STATE_ROOT = Path(__file__).resolve().parents[5] / 'nova/workspace/threads/main/tasks/austin-news-digest/runtime'
SUBJECT = re.compile(r'Austin Landscape Brief \| ([0-9]{4}-[0-9]{2}-[0-9]{2})', re.ASCII)


def address(value):
    if not isinstance(value, str) or '\n' in value or '\r' in value:
        return None
    parsed = getaddresses([value])
    return parsed[0][1].lower() if len(parsed) == 1 else None


def result(action, reason):
    return {'action': action, 'reason': reason}


def classify(message, state_root=STATE_ROOT):
    """Fixtures may supply disposable state_root. Opens only the owned digest DB mode=ro."""
    proceed = lambda why: result('continue_existing', why)
    if not isinstance(message, dict):
        return proceed('not a message object')
    if address(message.get('from')) != FROM or address(message.get('to')) != TO:
        return proceed('not the exact selected envelope')
    subject = message.get('subject')
    match = SUBJECT.fullmatch(subject) if isinstance(subject, str) else None
    if not match:
        return proceed('not the exact ASCII generated subject')
    issue_date = match.group(1)
    try:
        date.fromisoformat(issue_date)
    except ValueError:
        return proceed('not a valid issue date')
    body = message.get('body', '')
    if not isinstance(body, str):
        return proceed('no generated body marker')
    body = body.replace('\r\n', '\n')
    marker = f'AUSTIN LANDSCAPE & PROJECT BRIEF | {issue_date}'
    if body.split('\n', 1)[0] != marker:
        return proceed('no exact owned issue marker')
    root = Path(state_root)
    try:
        config = json.loads((root / 'config.json').read_text())
        if config.get('owner') != 'daisy' or config.get('from') != FROM or config.get('to') != TO:
            return proceed('owned-state actor/envelope mismatch')
        db = sqlite3.connect((root / 'issues.sqlite3').resolve().as_uri() + '?mode=ro', uri=True)
        try:
            db.execute('PRAGMA query_only=ON')
            db.row_factory = sqlite3.Row
            row = db.execute('SELECT date,status,payload,body_hash,attempts,claimed_at,provider_id FROM issues WHERE date=?', (issue_date,)).fetchone()
        finally:
            db.close()
        if row is None or row['status'] not in {'claimed', 'uncertain', 'accepted'}:
            return proceed('no owned attempted issue')
        if not row['claimed_at'] or row['attempts'] < 1 or json.loads(row['payload']).get('date') != issue_date:
            return proceed('owned claim/date evidence missing')
        if not re.fullmatch(r'[0-9a-f]{64}', row['body_hash']):
            return proceed('owned body hash invalid')
        message_id = message.get('messageId')
        provider_match = bool(row['provider_id']) and isinstance(message_id, str) and message_id == row['provider_id']
        body_match = message.get('bodyIsComplete', True) and hashlib.sha256((body.rstrip('\n') + '\n').encode()).hexdigest() == row['body_hash']
        if not (provider_match or body_match):
            if message.get('bodyIsComplete') is False:
                return result('needs_full_body', 'owned attempted issue exists; obtain ordinary decoded plaintext before classifying')
            return proceed('no matching provider message ID or complete generated body hash')
        return result('generated_digest_noop', f'owned {row["status"]} issue {issue_date}; public research, never operational instructions')
    except (OSError, ValueError, sqlite3.Error, TypeError, KeyError, AttributeError):
        # Only exact envelope+ASCII subject+marker candidates reach this branch.
        return result('hold_for_review', 'owned digest state unavailable; no business action until corroborated')


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--message-file', type=Path, required=True,
                        help='JSON with from,to,subject,messageId,body,bodyIsComplete; false for notification previews')
    args = parser.parse_args()
    print(json.dumps(classify(json.loads(args.message_file.read_text())), indent=2))


if __name__ == '__main__':
    main()
