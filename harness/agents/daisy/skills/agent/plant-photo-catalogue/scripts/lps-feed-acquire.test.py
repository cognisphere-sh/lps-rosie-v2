import importlib.util,json,tempfile,unittest
from pathlib import Path
s=importlib.util.spec_from_file_location('a',Path(__file__).with_name('lps-feed-acquire.py'));a=importlib.util.module_from_spec(s);s.loader.exec_module(a)
class Tests(unittest.TestCase):
 def test_merge(self):
  u='https://images.squarespace-cdn.com/content/v1/63a30291e92dbc66a89327f8/id/a.jpg'
  p={'status':'ok','thumbnail_original':u+'?format=300w','assets':[{'original_url':u}],'post_url':'x','title':'x','post_date':'2021-01-01','caption':''}
  self.assertEqual(len(a.assets([p])),1)
 def test_resume_corruption(self):
  with tempfile.TemporaryDirectory() as d:
   p=Path(d)/'x';p.write_bytes(b'photo');r={'status':'ok','file':str(p),'sha256':a.sha(p)}
   self.assertTrue(a.valid_saved(r));p.write_bytes(b'bad');self.assertFalse(a.valid_saved(r))
 def test_incomplete(self):
  with self.assertRaises(ValueError):a.assets([{'status':'failed'}])
 def test_empty(self):self.assertEqual(a.assets([]),{})
if __name__=='__main__':unittest.main()
