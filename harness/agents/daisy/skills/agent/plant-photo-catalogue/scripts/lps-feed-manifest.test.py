import importlib.util,unittest
from pathlib import Path
s=importlib.util.spec_from_file_location('m',Path(__file__).with_name('lps-feed-manifest.py'));m=importlib.util.module_from_spec(s);s.loader.exec_module(m)
class Tests(unittest.TestCase):
 def test_renditions(self):
  u='https://images.squarespace-cdn.com/content/v1/63a30291e92dbc66a89327f8/id/photo.jpg'
  self.assertEqual(m.canonical(u+'?format=300w'),m.canonical(u+'?format=original'))
 def test_secret(self):
  with self.assertRaises(ValueError):m.canonical('https://images.squarespace-cdn.com/content/v1/63a30291e92dbc66a89327f8/id/photo.jpg?token=x')
 def test_foreign(self):
  with self.assertRaises(ValueError):m.canonical('https://example.com/p.jpg')
 def test_posts(self):
  self.assertTrue(m.valid_post('https://www.localplantsupply.com/the-fresh-feed/test'))
  self.assertFalse(m.valid_post('https://www.localplantsupply.com/the-fresh-feed/test?password=x'))
if __name__=='__main__':unittest.main()
