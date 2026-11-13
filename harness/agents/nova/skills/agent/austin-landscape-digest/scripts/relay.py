#!/usr/bin/env python3
"""Daisy-only GWS execution of the approved personal digest. Never run as Nova/Rosie."""
import argparse
import hashlib
import json
import os
import subprocess
import sys
from pathlib import Path

from digest import DEFAULT_ROOT, Digest, require

OWNER_THREAD = 'austin-news-digest-relay'


def send(date, root=DEFAULT_ROOT):
    require(os.environ.get('PI_AGENT_ID') == 'daisy', 'only Daisy may execute the selected GWS mail path')
    require(os.environ.get('PI_THREAD_ID') == OWNER_THREAD, 'use the accepted dedicated Daisy relay thread')
    digest = Digest(root)
    try:
        claim = digest.claim(date)  # Durable before any provider call; duplicate claims fail closed.
        try:
            body = Path(claim['bodyFile']).read_text()
            require(hashlib.sha256(body.encode()).hexdigest() == claim['bodyHash'], 'claimed body changed')
            result = subprocess.run([
                'gws', 'gmail', '+send', '--from', claim['from'], '--to', claim['to'],
                '--subject', claim['subject'], '--body', body, '--format', 'json',
            ], text=True, capture_output=True, timeout=120, check=False)
            require(result.returncode == 0, f'GWS send exited {result.returncode}; outcome unconfirmed, inspect Sent before retry')
            payload = json.loads(result.stdout)
            require(isinstance(payload, dict), 'unrecognized send response; inspect Sent')
            # Gmail Message fields, not a made-up success/receipt flag. Unknown output remains uncertain.
            message_id, thread_id = payload.get('id'), payload.get('threadId')
            require(isinstance(message_id, str) and message_id and isinstance(thread_id, str) and thread_id,
                    'send response lacks Gmail id/threadId; inspect Sent before retry')
        except Exception as e:
            # No provider stdout/stderr or credentials in the journal. A crash before this record leaves claimed.
            note = f'{type(e).__name__}: {e}' if isinstance(e, ValueError) else f'{type(e).__name__}: send result unconfirmed; inspect Sent'
            return digest.record(date, 'uncertain', note=note)
        return digest.record(date, 'accepted', message_id, thread_id)
    finally:
        digest.db.close()


if __name__ == '__main__':
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument('--date', required=True)
    p.add_argument('--root', type=Path, default=DEFAULT_ROOT)
    a = p.parse_args()
    try:
        output = send(a.date, a.root)
        print(json.dumps(output, indent=2))
        sys.exit(0 if output['status'] == 'accepted' else 2)
    except Exception as e:
        print(f'relay blocked: {type(e).__name__}: {e}', file=sys.stderr)
        sys.exit(1)
