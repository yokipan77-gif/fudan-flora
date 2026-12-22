"""只读校验交付库，在临时副本中实测审核与检索。"""
from pathlib import Path
import tempfile, sys, shutil, unittest
from unittest.mock import patch
sys.path.insert(0,str(Path(__file__).resolve().parents[1]))
import know as k,agent as a
def verify():
    with tempfile.TemporaryDirectory() as t, patch.object(k,'DB',Path(t)/'copy.db'), patch.object(a,'encode',return_value=None):
        shutil.copyfile(k.ROOT/'data'/'seed.sqlite3',k.DB)
        assert k.stats()==dict(card=364,vec=364,node=813,edge=925,note=0)
        k.init()
        print(k.stats())
        db=k.connect()
        assert db.execute("PRAGMA integrity_check").fetchone()[0]=='ok'
        assert not db.execute("select e.s from edge e left join node n on e.s=n.k left join node m on e.t=m.k where n.k is null or m.k is null").fetchall()
        assert db.execute("select count(*) from card where length(vec)=4096").fetchone()[0]==364
        assert all((k.WEB/k.P[i]['img']).exists() for i in k.FEATURED)
        assert all(len(a.season(db,m)) for m in range(1,13))
        assert any(int(x['pid'])==68 for x in a.season(db,11,'二教'))
        assert not any(int(x['pid'])==185 for x in a.season(db,6,'曦园'))
        assert db.execute("select count(*) from edge where rel='曾有记录' and s='植物:185' and t='地点:曦园'").fetchone()[0]==1
        db.close()
        result=a.ask('和桂花容易混淆的植物在哪里？',gen=False)
        assert 18 in result['ids'] and '桂花 → 易混淆 → 女贞 → 一教' in result['paths']
        assert a.ask('月球上有几座城市？',gen=False)['ids']==[]
        assert a.ask('白果',gen=False)['ids']==[68]
        m=k.submit(dict(pid=68,place='光华大道',day='2025-11-20',author='演示',body='样例记录'))
        assert not a.ask('银杏',gen=False)['notes']
        k.review(dict(id=m['id'],reviewer='演示审核员',status='通过'))
        k.init()
        assert '样例记录' in a.ask('银杏',gen=False)['notes'][0]
        assert k.stats()['node']>=814 and k.stats()['edge']==927
        print('SQLite integrity, 364 vectors, images, 12 months, two-hop, temporal provenance, refusal and review OK')
if __name__=='__main__':
    verify()
    suite=unittest.defaultTestLoader.discover(str(Path(__file__).parent),pattern='test_queries.py')
    if not unittest.TextTestRunner().run(suite).wasSuccessful():sys.exit(1)

