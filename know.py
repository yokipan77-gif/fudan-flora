"""本地知识库。只依赖 Python 标准库，Ollama 可选。"""
import json, sqlite3, time, re, os, hashlib, math, struct, urllib.request, datetime
from pathlib import Path
ROOT=Path(__file__).resolve().parent
WEB=ROOT/'web'
DATA=json.loads((WEB/'data.js').read_text(encoding='utf8').split('=',1)[1])
P={p['id']:p for p in DATA['plants']}
FEATURED=DATA['featured']
# 与静态网页使用相同的校订回答，不执行 JavaScript 或读取未校订的实验输出。
CASES=json.JSONDecoder().raw_decode((WEB/'cases.js').read_text(encoding='utf8').split('window.CASES=',1)[1].lstrip())[0]
# Git 只跟踪不含手记的初始库。个人副本与临时日志位于 .local/。
DB=Path(os.getenv('FLORA_DB',str(ROOT/'.local'/'flora.db')))
def prepare_local():
    if DB.exists(): return
    import shutil
    DB.parent.mkdir(parents=True,exist_ok=True)
    shutil.copyfile(ROOT/'data'/'seed.sqlite3',DB)
prepare_local()
LLM='qwen3-vl:4b'
EMBED='bge-m3'
BASE='http://127.0.0.1:'+os.getenv('FLORA_OLLAMA_PORT','11434')+'/api/'
def ollama(path,payload=None,timeout=60):
    body=json.dumps(payload,ensure_ascii=False).encode() if payload is not None else None
    with urllib.request.urlopen(urllib.request.Request(BASE+path,body,{'Content-Type':'application/json'}),timeout=timeout) as res:
        return json.load(res)
def models():
    try:return [x['name'] for x in ollama('tags',timeout=2)['models']]
    except Exception:return []
class LocalDB(sqlite3.Connection):
    def __exit__(self,*args):
        try:return super().__exit__(*args)
        finally:self.close()
def connect():
    db=sqlite3.connect(DB,timeout=10,factory=LocalDB)
    db.row_factory=sqlite3.Row
    return db
def passage(p):
    places='、'.join(p.get('places',[])) or p['loc']
    text=f"{p['name']}（{p['alias']}） {p['family']} {p['genus']}。{p['info']} 物候原文：{p['period']}。邯郸校区资料地点：{places}。"
    if p.get('months'):
        text+='建议观'+p['event']+'月份：'+'、'.join(map(str,p['months']))+'月（导览估计，非实时）。'
    return text
def init():
    with connect() as db:
        db.executescript("""
        CREATE TABLE IF NOT EXISTS card(id INTEGER PRIMARY KEY, name TEXT, passage TEXT, vec BLOB);
        CREATE TABLE IF NOT EXISTS node(k TEXT PRIMARY KEY, kind TEXT, label TEXT);
        CREATE TABLE IF NOT EXISTS edge(s TEXT, rel TEXT, t TEXT, source TEXT, PRIMARY KEY(s,rel,t,source));
        CREATE INDEX IF NOT EXISTS by_target ON edge(t,rel);
        CREATE TABLE IF NOT EXISTS note(id INTEGER PRIMARY KEY, pid INTEGER, place TEXT, day TEXT, body TEXT,
            author TEXT, status TEXT DEFAULT '待审核', reviewer TEXT, reviewed TEXT);
        """)
        db.execute("DELETE FROM edge WHERE source NOT LIKE '观察#%'")
        db.execute("DELETE FROM node WHERE kind!='观察' AND k NOT IN (SELECT t FROM edge WHERE rel='记录于')")
        def node(kind,label,key=None):
            k=kind+':'+str(key or label)
            db.execute("INSERT OR IGNORE INTO node VALUES (?,?,?)",(k,kind,label));return k
        def link(s,r,t):
            db.execute("INSERT OR IGNORE INTO edge VALUES (?,?,?,?)",(s,r,t,source))
        for i,p in P.items():
            source=f'速览第{i+1}行'
            db.execute("""INSERT INTO card(id,name,passage) VALUES(?,?,?)
                 ON CONFLICT(id) DO UPDATE SET name=excluded.name,passage=excluded.passage,vec=NULL
                 WHERE card.passage!=excluded.passage""",(i,p['name'],passage(p)))
            pi=node('植物',p['name'],i)
            if p['genus']:
                g=node('属',p['genus']);link(pi,'属于',g)
                if p['family']:link(g,'属于',node('科',p['family']))
            if not p.get('img'):continue
            link(node('图像',p['img']),'描绘',pi)
            source='导览编注 #'+str(i)
            for m in p['months']:link(pi,'观'+p['event'],node('月份',str(m)+'月'))
            for place in p['places']:link(pi,'分布于',node('地点',place))
            if p.get('pair'):link(pi,'易混淆','植物:'+str(p['pair']))
        source='复旦校园景观导览系统 · 景点推荐'
        for spot in DATA['campus']:
            for i in spot['ids']:
                link('植物:'+str(i),'官网列有',node('地点',spot['name']))
        link('植物:185','曾有记录',node('地点','曦园'))
        db.execute("UPDATE edge SET source='图志 PDF 57' WHERE rel='曾有记录'")
        db.execute("UPDATE edge SET source='复旦新闻网' WHERE rel='分布于' AND (s,t) IN (('植物:3','地点:六教'),('植物:37','地点:光华楼'),('植物:37','地点:四教'),('植物:58','地点:逸夫科技楼'),('植物:68','地点:二教'))")
        db.execute("UPDATE edge SET source=replace(source,'导览编注 #','速览条目 #') WHERE rel='分布于' AND source LIKE '导览编注%'")
def stats():
    with connect() as db:
        return {t:db.execute('SELECT count(*) FROM '+t).fetchone()[0] for t in ('card','node','edge','note')} | {'vec':db.execute("SELECT count(vec) FROM card").fetchone()[0]}
def embed(xs):
    return ollama('embed',{'model':EMBED,'input':xs},100)['embeddings']
def index():
    with connect() as db:
        rows=db.execute('SELECT id,passage FROM card WHERE vec IS NULL').fetchall()
        for j in range(0,len(rows),12):
            batch=rows[j:j+12]
            vs=embed([r['passage'] for r in batch])
            for r,v in zip(batch,vs):
                db.execute('UPDATE card SET vec=? WHERE id=?',(struct.pack('<%df'%len(v),*v),r['id']))
            db.commit()
            print(j+len(batch),len(vs[0]),flush=True)
def approved(db):
    return db.execute("SELECT * FROM note WHERE status='通过' ORDER BY day DESC,id DESC")

def field(item,key):
    value=item[key]
    if not isinstance(value,str):raise ValueError('请填写有效文本')
    return value.strip()

def review(item):
    i=int(item['id']);state=item['status'];reviewer=field(item,'reviewer')
    if state not in ['通过','驳回'] or not 0<len(reviewer)<=30:raise ValueError('请指定审核人和处理结果')
    with connect() as db:
        row=db.execute('SELECT * FROM note WHERE id=?',(i,)).fetchone()
        if not row:raise ValueError('没有找到记录')
        changed=db.execute("UPDATE note SET status=?,reviewer=?,reviewed=datetime('now','localtime') WHERE id=? AND status='待审核'",(state,reviewer,i))
        if not changed.rowcount:raise ValueError('这条记录已处理')
        if state=='通过':
            k='观察:'+str(i);title='观察#'+str(i);pi='植物:'+str(row['pid'])
            db.execute("INSERT INTO node VALUES(?,?,?)",(k,'观察',row['day']+' '+row['body']))
            db.execute("INSERT OR IGNORE INTO node VALUES(?,?,?)",('地点:'+row['place'],'地点',row['place']))
            db.executemany("INSERT INTO edge VALUES(?,?,?,?)",[(pi,'新增观察',k,title),(k,'记录于','地点:'+row['place'],title)])
    return {'ok':True}
def submit(item):
    pid=int(item['pid']);date=datetime.date.fromisoformat(item['day'])
    if pid not in P or date>datetime.date.today():raise ValueError('请核对物种与观察日期')
    place,body,author=[field(item,k) for k in ('place','body','author')]
    if not (0<len(place)<=36 and 2<=len(body)<=250 and 0<len(author)<=30):raise ValueError('请填全观察记录')
    with connect() as db:
        i=db.execute("INSERT INTO note(pid,place,day,body,author) VALUES(?,?,?,?,?)",(pid,place,str(date),body,author)).lastrowid
    return {'id':i}
def notes():
    with connect() as db:return [dict(x) for x in db.execute('SELECT * FROM note ORDER BY id DESC')]
if __name__=='__main__':
    init();index();print(stats())


