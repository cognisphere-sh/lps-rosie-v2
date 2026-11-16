import base64
import copy
import hashlib
import json
import os
import subprocess
import tempfile
import threading
import unittest
from datetime import datetime
from email import policy
from email.parser import BytesParser
from pathlib import Path
from unittest.mock import patch
from zoneinfo import ZoneInfo

from digest import Digest, SENDER, RECIPIENT, TZ
import relay


class DigestTests(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.root = Path(self.tmp.name)
        self.config = {'from': SENDER, 'to': RECIPIENT, 'timezone': 'America/Chicago',
                       'weekdays': [0, 2, 4], 'owner': 'daisy', 'ownerReady': True,
                       'receiveIsolationAccepted': True}
        self.write_config()
        self.now = datetime(2026, 11, 13, 8, 0, tzinfo=TZ)
        self.d = Digest(self.root, self.now)
        self.issue = {
            'date': '2026-11-13', 'coverageStart': '2026-11-06', 'researchStatus': 'complete',
            'searchedSources': ['Official project announcement', 'Local development publication'],
            'researchNote': 'Synthetic test fixture only; not an actual project or contact.',
            'quietNote': 'One synthetic article for offline validation; no old filler.',
            'articles': [{'title': 'Synthetic landscape project', 'projectKey': 'synthetic-one',
                          'url': 'https://example.com/project', 'source': 'Synthetic source',
                          'publishedDate': '2026-11-12', 'verifiedDate': '2026-11-13',
                          'summary': 'An invented fixture, not business reporting.', 'location': 'Austin',
                          'county': 'Travis', 'stage': 'Not stated',
                          'landscapePotential': 'Possible relevance only; no contract evidence.'}],
            'leads': [{'firm': 'Synthetic Studio', 'firmKey': 'synthetic-studio',
                       'fit': 'Invented Austin-fit fixture, not a real lead.',
                       'relationship': 'Austin-fit prospect — no verified project tie',
                       'email': 'office@example.com', 'officialSourceUrl': 'https://example.com/contact',
                       'verifiedDate': '2026-11-13'}],
        }

    def write_config(self):
        (self.root / 'config.json').write_text(json.dumps(self.config))

    def tearDown(self):
        self.d.db.close()
        self.tmp.cleanup()

    def test_selected_identity_owner_and_weekdays_fixed(self):
        for key, bad in [('to', 'someone@example.com'), ('from', 'other@example.com'),
                         ('ownerReady', False), ('receiveIsolationAccepted', False),
                         ('owner', 'nova'), ('weekdays', list(range(7)))]:
            config = copy.deepcopy(self.config)
            config[key] = bad
            (self.root / 'config.json').write_text(json.dumps(config))
            with self.assertRaises(ValueError):
                Digest(self.root, self.now)
        self.write_config()

    def test_stage_plaintext_and_idempotent_preparation(self):
        result = self.d.stage(self.issue)
        self.assertEqual(result['status'], 'staged')
        self.assertEqual(self.d.stage(self.issue)['bodyHash'], result['bodyHash'])
        body = self.d.render(self.issue)
        self.assertIn('POTENTIAL LEADS', body)
        self.assertIn('inference', body)
        self.assertIn('no verified project tie', body)
        self.assertNotIn('<html', body)

    def test_only_current_approved_date(self):
        for date in ['2026-11-12', '2026-11-16', '2026-11-14']:
            issue = copy.deepcopy(self.issue)
            issue['date'] = date
            with self.assertRaises(ValueError):
                self.d.stage(issue)
        self.d.now = datetime(2026, 11, 14, 8, tzinfo=TZ)
        issue['date'] = '2026-11-14'
        with self.assertRaisesRegex(ValueError, 'weekday'):
            self.d.stage(issue)

    def test_send_at_eight_local_with_dst(self):
        for month, date, utc_hour in [(11, 13, 14), (7, 3, 13)]:
            moment = datetime(2026, month, date, 8, tzinfo=TZ)
            self.d.now = moment
            self.assertEqual(moment.astimezone(ZoneInfo('UTC')).hour, utc_hour)
            self.d.due(moment.date().isoformat(), sending=True)
            for hour in [7, 9, 23]:
                self.d.now = moment.replace(hour=hour)
                with self.assertRaises(ValueError):
                    self.d.due(moment.date().isoformat(), sending=True)

    def test_outage_is_not_quiet_news(self):
        self.issue['researchStatus'] = 'failed'
        with self.assertRaisesRegex(ValueError, 'research incomplete'):
            self.d.stage(self.issue)
        self.assertEqual(self.d.history(), [])

    def test_freshness_and_initial_catchup_labels(self):
        a = self.issue['articles'][0]
        a['publishedDate'] = '2026-11-05'
        with self.assertRaises(ValueError):
            self.d.stage(self.issue)
        a['publishedDate'] = '2026-11-06'
        with self.assertRaisesRegex(ValueError, 'Dated catch-up'):
            self.d.stage(self.issue)
        a['dateLabel'] = 'Dated catch-up'
        self.d.stage(self.issue)
        a['publishedDate'] = '2026-11-14'
        with self.assertRaises(ValueError):
            self.d.stage(self.issue)

    def test_max_counts_missing_dates_and_quiet_note(self):
        for key in ['quietNote', 'coverageStart']:
            issue = copy.deepcopy(self.issue)
            del issue[key]
            with self.assertRaises(ValueError):
                self.d.stage(issue)
        issue = copy.deepcopy(self.issue)
        issue['articles'] *= 11
        with self.assertRaises(ValueError):
            self.d.stage(issue)
        issue = copy.deepcopy(self.issue)
        issue['leads'] *= 6
        with self.assertRaises(ValueError):
            self.d.stage(issue)
        self.issue['articles'][0]['publishedDate'] = None
        with self.assertRaises(ValueError):
            self.d.stage(self.issue)

    def test_duplicates_and_geography(self):
        self.issue['articles'] *= 2
        with self.assertRaisesRegex(ValueError, 'duplicate'):
            self.d.stage(self.issue)
        self.issue['articles'] = self.issue['articles'][:1]
        self.issue['articles'][0]['county'] = 'Bexar'
        with self.assertRaises(ValueError):
            self.d.stage(self.issue)

    def test_lead_contact_evidence_and_role(self):
        lead = self.issue['leads'][0]
        lead['relationship'] = 'Project participant'
        with self.assertRaises(ValueError):
            self.d.stage(self.issue)
        lead['projectEvidenceUrl'] = 'https://example.com/official-project'
        lead['projectEvidence'] = 'Synthetic named participant evidence.'
        lead['name'] = 'Synthetic Person'
        with self.assertRaises(ValueError):
            self.d.stage(self.issue)
        lead['role'] = 'Listed synthetic role'
        self.d.stage(self.issue)
        del lead['email']
        with self.assertRaises(ValueError):
            self.d.stage(self.issue)

    def test_atomic_duplicate_claim_and_no_replacement(self):
        self.d.stage(self.issue)
        claim = self.d.claim(self.issue['date'])
        self.assertTrue(Path(claim['bodyFile']).is_file())
        with self.assertRaises(ValueError):
            self.d.claim(self.issue['date'])
        with self.assertRaises(ValueError):
            self.d.stage(self.issue)
        self.assertEqual(self.d.history()[0]['attempts'], 1)

    def test_concurrent_claim_has_single_winner(self):
        self.d.stage(self.issue)
        results = []
        def claim():
            d = Digest(self.root, self.now)
            try:
                results.append(d.claim(self.issue['date'])['status'])
            except ValueError:
                results.append('blocked')
            finally:
                d.db.close()
        threads = [threading.Thread(target=claim) for _ in range(2)]
        for t in threads:
            t.start()
        for t in threads:
            t.join()
        self.assertCountEqual(results, ['claimed', 'blocked'])

    def test_uncertain_requires_sent_reconciliation_and_bounded_retry(self):
        date = self.issue['date']
        self.d.stage(self.issue)
        self.d.claim(date)
        self.d.record(date, 'uncertain', note='Transport timeout; no success assumption.')
        with self.assertRaises(ValueError):
            self.d.claim(date)
        with self.assertRaises(ValueError):
            self.d.verified_not_sent(date, '')
        self.d.verified_not_sent(date, 'Synthetic Sent search checked no matching message; fixture only.')
        self.d.claim(date)
        self.d.record(date, 'uncertain', note='Second failure; stop.')
        with self.assertRaises(ValueError):
            self.d.verified_not_sent(date, 'Synthetic verification again.')

    def test_accepted_advances_coverage_only_then_dedupes(self):
        self.d.stage(self.issue)
        self.d.claim(self.issue['date'])
        self.d.record(self.issue['date'], 'accepted', 'fixture-id', 'fixture-thread')
        self.d.now = datetime(2026, 11, 16, 7, tzinfo=TZ)
        later = copy.deepcopy(self.issue)
        later.update(date='2026-11-16', coverageStart='2026-11-13')
        later['articles'][0].update(publishedDate='2026-11-15', verifiedDate='2026-11-16')
        later['leads'][0]['verifiedDate'] = '2026-11-16'
        with self.assertRaisesRegex(ValueError, 'material update'):
            self.d.stage(later)
        later['articles'][0]['materialUpdate'] = 'Synthetic new announced stage.'
        later['leads'][0]['materialUpdate'] = 'Synthetic newly verified project participation.'
        self.d.stage(later)

    def test_no_stale_claim_after_restart_or_old_result(self):
        self.d.stage(self.issue)
        self.d.now = datetime(2026, 11, 16, 8, tzinfo=TZ)
        with self.assertRaisesRegex(ValueError, 'previous or future'):
            self.d.claim(self.issue['date'])

    def run_relay(self, result):
        self.d.stage(self.issue)
        with patch.dict(os.environ, PI_AGENT_ID='daisy', PI_THREAD_ID=relay.OWNER_THREAD), \
             patch('relay.Digest', return_value=self.d), \
             patch('relay.subprocess.run', return_value=result) as runner:
            response = relay.send(self.issue['date'], self.root)
            self.assertEqual(runner.call_count, 1)  # Never auto-fallback/resend on a provider result.
            return response, runner.call_args

    def test_owner_only_network_execution(self):
        for actor in ['nova', 'rosie']:
            with patch.dict(os.environ, PI_AGENT_ID=actor, PI_THREAD_ID=relay.OWNER_THREAD), \
                 patch('relay.subprocess.run') as runner:
                with self.assertRaisesRegex(ValueError, 'only Daisy'):
                    relay.send(self.issue['date'], self.root)
                runner.assert_not_called()

    def test_wrong_daisy_thread_cannot_send(self):
        with patch.dict(os.environ, PI_AGENT_ID='daisy', PI_THREAD_ID='main'), \
             patch('relay.subprocess.run') as runner:
            with self.assertRaisesRegex(ValueError, 'dedicated Daisy'):
                relay.send(self.issue['date'], self.root)
            runner.assert_not_called()

    def test_previous_rosie_sender_is_rejected(self):
        self.config['from'] = RECIPIENT
        self.write_config()
        with self.assertRaisesRegex(ValueError, 'From/To mismatch'):
            Digest(self.root, self.now)

    def test_provider_acceptance_and_literal_argv(self):
        self.issue['articles'][0]['summary'] = 'Literal $100 and apostrophe\'s text.'
        result, args = self.run_relay(subprocess.CompletedProcess([], 0, '{"id":"fixture-id","threadId":"fixture-thread"}', ''))
        self.assertEqual(result['status'], 'accepted')
        argv = args.args[0]
        self.assertEqual(argv[:3], ['gws', 'gmail', '+send'])
        self.assertEqual(argv[argv.index('--to') + 1], RECIPIENT)
        self.assertEqual(argv[argv.index('--from') + 1], SENDER)
        self.assertIn('Literal $100', argv[argv.index('--body') + 1])
        self.assertNotIn('--cc', argv)
        self.assertNotIn('shell', args.kwargs)

    def test_multipart_fixed_raw_route_after_claim_and_canonical_plain_hash(self):
        self.d.config['transport'] = 'multipart'
        self.d.stage(self.issue)
        canonical = self.d.render(self.issue)
        def provider(argv, **kwargs):
            row = self.d.history()[0]
            self.assertEqual((row['status'], row['attempts']), ('claimed', 1))
            self.assertEqual(argv[:5], ['gws', 'gmail', 'users', 'messages', 'send'])
            self.assertEqual(json.loads(argv[argv.index('--params') + 1]), {'userId': 'me'})
            request = json.loads(argv[argv.index('--json') + 1])
            self.assertEqual(set(request), {'raw'})
            raw = request['raw']
            msg = BytesParser(policy=policy.default).parsebytes(base64.urlsafe_b64decode(raw + '=' * (-len(raw) % 4)))
            self.assertEqual((msg['From'], msg['To'], str(msg['Subject'])),
                             (SENDER, RECIPIENT, 'Austin Landscape Brief | 2026-11-13'))
            self.assertIsNone(msg['Cc']); self.assertIsNone(msg['Bcc'])
            self.assertEqual(msg.get_content_type(), 'multipart/alternative')
            self.assertEqual([p.get_content_type() for p in msg.iter_parts()], ['text/plain', 'text/html'])
            plain = msg.get_body(preferencelist=('plain',)).get_content().replace('\r\n', '\n')
            self.assertEqual(plain, canonical)
            self.assertEqual(hashlib.sha256(plain.encode()).hexdigest(), row['body_hash'])
            self.assertIn(self.issue['articles'][0]['summary'], msg.get_body(preferencelist=('html',)).get_content())
            self.assertNotIn('shell', kwargs)
            self.assertNotIn('+send', argv)
            return subprocess.CompletedProcess([], 0, '{"id":"mime-id","threadId":"mime-thread"}', '')
        with patch.dict(os.environ, PI_AGENT_ID='daisy', PI_THREAD_ID=relay.OWNER_THREAD), \
             patch('relay.Digest', return_value=self.d), \
             patch('relay.subprocess.run', side_effect=provider) as runner:
            result = relay.send(self.issue['date'], self.root)
            self.assertEqual((result['status'], result['transport']), ('accepted', 'multipart'))
            self.assertEqual(runner.call_count, 1)

    def test_multipart_provider_error_has_no_plaintext_fallback(self):
        self.d.config['transport'] = 'multipart'
        result, args = self.run_relay(subprocess.CompletedProcess([], 1, '', 'PRIVATE AUTH ERROR'))
        self.assertEqual((result['status'], result['transport']), ('uncertain', 'multipart'))
        self.assertEqual(args.args[0][:5], ['gws', 'gmail', 'users', 'messages', 'send'])

    def test_multipart_unknown_response_is_uncertain(self):
        self.d.config['transport'] = 'multipart'
        result, _ = self.run_relay(subprocess.CompletedProcess([], 0, '{"success":true}', ''))
        self.assertEqual(result['status'], 'uncertain')

    def test_multipart_render_failure_calls_no_provider_or_fallback(self):
        self.d.config['transport'] = 'multipart'
        self.d.stage(self.issue)
        with patch.dict(os.environ, PI_AGENT_ID='daisy', PI_THREAD_ID=relay.OWNER_THREAD), \
             patch('relay.Digest', return_value=self.d), \
             patch('relay.render', side_effect=ValueError('synthetic invalid HTML input')), \
             patch('relay.subprocess.run') as runner:
            result = relay.send(self.issue['date'], self.root)
            self.assertEqual(result['status'], 'uncertain')
            runner.assert_not_called()

    def test_multipart_cannot_claim_before_eight(self):
        self.d.config['transport'] = 'multipart'
        self.d.now = self.now.replace(hour=7)
        self.d.stage(self.issue)
        with patch.dict(os.environ, PI_AGENT_ID='daisy', PI_THREAD_ID=relay.OWNER_THREAD), \
             patch('relay.Digest', return_value=self.d), patch('relay.subprocess.run') as runner:
            with self.assertRaisesRegex(ValueError, '08:00'):
                relay.send(self.issue['date'], self.root)
            runner.assert_not_called()

    def test_unknown_transport_blocks_before_claim(self):
        self.d.config['transport'] = 'html-only'
        self.d.stage(self.issue)
        with patch.dict(os.environ, PI_AGENT_ID='daisy', PI_THREAD_ID=relay.OWNER_THREAD), \
             patch('relay.Digest', return_value=self.d), patch('relay.subprocess.run') as runner:
            with self.assertRaisesRegex(ValueError, 'unsupported digest transport'):
                relay.send(self.issue['date'], self.root)
            runner.assert_not_called()
        d = Digest(self.root, self.now)
        try:
            self.assertEqual((d.history()[0]['status'], d.history()[0]['attempts']), ('staged', 0))
        finally:
            d.db.close()

    def test_provider_error_uncertain_never_auto_retries(self):
        result, _ = self.run_relay(subprocess.CompletedProcess([], 1, '', 'PRIVATE AUTH ERROR MUST NOT BE JOURNALED'))
        self.assertEqual(result['status'], 'uncertain')
        d = Digest(self.root, self.now)
        try:
            with self.assertRaises(ValueError):
                d.claim(self.issue['date'])
            self.assertNotIn('PRIVATE AUTH', d.history()[0]['note'])
        finally:
            d.db.close()

    def test_unknown_success_format_is_uncertain(self):
        result, _ = self.run_relay(subprocess.CompletedProcess([], 0, '{"success":true}', ''))
        self.assertEqual(result['status'], 'uncertain')


if __name__ == '__main__':
    unittest.main()
