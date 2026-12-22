"""在隔离的初始库上验证检索。Node.js 可用时同时运行浏览器版的纯函数。"""
from pathlib import Path
import datetime
import json
import shutil
import subprocess
import sys
import tempfile
import unittest
from unittest.mock import patch

sys.path.insert(0,str(Path(__file__).resolve().parents[1]))
import agent
import know


def ask(q,month=4):
    return agent.ask(q,month,gen=False)


class Queries(unittest.TestCase):
    def setUp(self):
        temp=tempfile.TemporaryDirectory()
        self.addCleanup(temp.cleanup)
        db=Path(temp.name)/'test.sqlite3'
        shutil.copyfile(know.ROOT/'data'/'seed.sqlite3',db)
        for override in (patch.object(know,'DB',db),patch.object(agent,'encode',return_value=None)):
            override.start()
            self.addCleanup(override.stop)
        know.init()

    def note(self,day='2023-11-12',place='二教',status='通过',body='测试记录',pid=68):
        entry=know.submit(dict(pid=pid,place=place,day=day,body=body,author='测试人员'))
        if status:know.review(dict(entry,status=status,reviewer='测试审核员'))
        return entry['id']

    def test_month_and_place(self):
        for m in range(1,13):
            with self.subTest(m=m):
                result=ask(f'{m}月推荐看哪些植物？')
                self.assertEqual(result['month'],m)
                self.assertTrue(result['ids'])
                self.assertFalse(result['referenceOnly'])
                self.assertTrue(all(m in know.P[i]['months'] for i in result['ids']))
        for q in ('四月赏花','十一月赏叶','十一月观果'):
            ids=ask(q)['ids']
            self.assertTrue(ids)
            self.assertTrue(all(know.P[i]['event']==q[-1] for i in ids))
        self.assertEqual(ask('冬天赏花')['month'],1)
        self.assertIn('以1月为例',ask('冬天赏花')['answer'])
        self.assertEqual(ask('十一月有什么果子')['ids'],[83])
        self.assertEqual(ask('二教十一月看银杏')['ids'],[68])
        self.assertIn('11月 ← 观叶 ← 银杏 → 二教',ask('二教十一月看银杏')['paths'])
        self.assertEqual(ask('4月看银杏')['referenceOnly'],[68])
        self.assertEqual(ask('11月银杏赏花')['referenceOnly'],[68])
        self.assertIn('未查到',ask('曦园有银杏吗')['answer'])
        self.assertEqual(ask('第一教学楼有哪些植物')['place'],'一教')
        self.assertEqual(ask('光华楼南草坪有哪些植物')['place'],'光华楼南草坪')
        self.assertEqual(ask('思园11月推荐什么植物')['ids'],[])
        self.assertEqual(ask('这个月推荐看什么植物')['month'],datetime.date.today().month)

    def test_entities_and_refusal(self):
        for q,expected in [('白果',[68]),('Ginkgo biloba',[68]),('腊梅',[304]),
                         ('红叶李',[57]),('二月兰',[128]),('六月雪',[81]),('11月桂花',[37]),
                         ('叶子像一把扇子',[68]),('花梗很细长，细长花梗',[15])]:
            with self.subTest(q=q):self.assertEqual(ask(q)['ids'],expected)
        for q in ('13月赏花','0月推荐','十三月推荐','4月到6月赏花','曦园的天气','曦园门票多少钱',
                  '今天曦园开放时间','月球上有几座城市？','银杏能吃吗','曦园和燕园有哪些植物'):
            with self.subTest(q=q):
                result=ask(q)
                for key in ('ids','paths','notes','baseline'):self.assertEqual(result[key],[])
        for m in (0,13,False,3.5):
            with self.assertRaises(ValueError):ask('银杏',m)

    def test_history_and_cases(self):
        self.assertNotIn(185,ask('6月曦园赏花')['ids'])
        for q in ('曦园现在能看到睡莲吗？','曦园6月可以看睡莲吗','曦园还有睡莲吗'):
            result=ask(q)
            self.assertEqual(result['referenceOnly'],[185])
            self.assertIn('2015',result['answer'])
            self.assertTrue(any('曾有记录' in p for p in result['paths']))
            self.assertTrue(any('官网列有' in p for p in result['paths']))
            self.assertFalse(any('分布于' in p or '观花' in p for p in result['paths']))
        for q,sample in know.CASES.items():
            result=ask(q)
            self.assertEqual(result['answer'],sample['answer'])
            self.assertEqual(result['ids'],sample['ids'])
        self.assertEqual(ask('和桂花容易混淆的植物在哪里？')['paths'][0],'桂花 → 易混淆 → 女贞 → 一教')
        self.assertTrue(ask('和桂花容易混淆的植物在哪里？')['archived'])
        self.assertIn('光华大道',ask('11月去哪看银杏？')['paths'][1])
        self.assertTrue(all('银杏' in p for p in ask('哪种植物的叶子像扇形？')['paths']))

    def test_observation_scope(self):
        self.note(day='2023-11-23',body='较新')
        self.note(day='2023-11-05',body='较旧')
        self.note(day='2023-11-26',place='校史馆')
        self.note(day='2023-10-11')
        self.note(status=None)
        self.note(status='驳回')
        know.init()
        result=ask('2023年11月二教银杏有哪些观察？')
        self.assertEqual(len(result['notes']),2)
        self.assertEqual(len(ask('2023年11月5日银杏的观察')['notes']),1)
        self.assertIn('较新',result['notes'][0])
        self.assertIn('较旧',result['notes'][1])
        self.assertTrue(all('测试人员' in n and '测试审核员' in n for n in result['notes']))
        self.assertEqual(ask('曦园银杏的最新观察')['notes'],[])
        self.assertEqual(ask('今年银杏有哪些观察')['notes'],[])
        self.assertEqual(ask('二教11月最近的观察')['ids'],[68])
        self.assertEqual(ask('2023年10月银杏有哪些观察')['mode'],'观察记录')
        self.assertEqual(ask('4月银杏')['referenceOnly'],[68])
        self.assertFalse(ask('4月银杏')['notes'])

    @unittest.skipUnless(shutil.which('node'),'未安装 Node.js，跳过双端一致性校验')
    def test_static_matches_server(self):
        self.note()
        self.note(day='2023-11-19',place='校史馆')
        self.note(status=None)
        self.note(status='驳回')
        questions=[*know.CASES,*(f'{m}月推荐看哪些植物？' for m in range(1,13)),
            '扇形','冬天赏花','秋季看叶','十一月有什么果子','2023年11月12日银杏观察','去年的观察',
            '十一月看红叶','十一月观果','6月曦园赏花','11月银杏赏花','四月赏花','13月桂花',
            '6月曦园能看睡莲吗','曦园还有睡莲吗','曦园门票多少钱','叶子像扇子','11月桂花',
            '光华楼南草坪有哪些植物','第一教学楼有哪些植物','二教11月银杏','上个月推荐看什么',
            '这个月赏花','曦园有银杏吗','银杏最近有哪些观察','二教有哪些手记','今年银杏有哪些观察',
            '银杏11月的观察','谁有圆锥花序','二月兰','白果','银杏能吃吗','六月雪','光华楼有哪些植物',
            '光华楼和曦园有哪些植物','13月赏花','银杏的学名是什么','女贞和桂花如何区分',
            *[p['name']+'在哪里看？' for p in know.P.values() if p.get('places')]]
        driver="""
        global.window=global
        require('./data.js')
        require('./cases.js')
        const {plants,featured}=DATA,P=i=>plants[i-1],F=featured.map(P),month=4
        const {questions,state}=JSON.parse(require('fs').readFileSync(0,'utf8'))
        """+(know.WEB/'search.js').read_text('utf8')+"""
        console.log(JSON.stringify(questions.map(q=>localAsk(q))))
        """
        proc=subprocess.run(['node','-e',driver],cwd=know.WEB,text=True,encoding='utf8',
            input=json.dumps(dict(questions=questions,state={'notes':know.notes()})),
            capture_output=True)
        self.assertEqual(proc.returncode,0,proc.stderr)
        static=json.loads(proc.stdout)
        self.assertEqual(len(questions),len(static))
        print(f'{len(questions)} offline / server query comparisons OK')
        for q,actual in zip(questions,static):
            with self.subTest(q=q):
                expected=ask(q)
                for key in ('ids','mode','month','place','notes','paths','answer','referenceOnly','dense','archived','engine'):
                    self.assertEqual(expected[key],actual[key],key)
                self.assertEqual(len(actual['baseline']),len(expected['baseline']))
                for (v,i),(w,j) in zip(actual['baseline'],expected['baseline']):
                    self.assertEqual(i,j)
                    self.assertAlmostEqual(v,w,places=8)


if __name__=='__main__':unittest.main()
