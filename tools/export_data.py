"""导出独立数据包，严格选取初始库与项目资产，不读取个人运行库。"""
from pathlib import Path
import json, sqlite3, io, csv, zipfile
root=Path(__file__).resolve().parents[1]
web=root/'web';target=root/'dist'/'flora-data.zip'
target.parent.mkdir(exist_ok=True)
read=lambda p:p.read_text(encoding='utf-8-sig')
d=json.loads(read(web/'data.js').split('=',1)[1])
def pack_csv(rows):
    out=io.StringIO(newline='')
    writer=csv.writer(out)
    for row in rows:writer.writerow(row)
    return out.getvalue().encode('utf-8-sig')
def dump(x):
    return json.dumps(x,ensure_ascii=False,indent=2)
def item(value):
    if type(value) is list:return '、'.join(map(str,value))
    if type(value) is str and value.startswith(('=','+','-','@')):return "'"+value
    return value
with sqlite3.connect((root/'data/seed.sqlite3').as_uri()+'?mode=ro',uri=True) as db, zipfile.ZipFile(target,'w',compression=zipfile.ZIP_DEFLATED) as z:
    assert db.execute('select count(*) from note').fetchone()[0]==0
    z.writestr('plants.json',dump(d))
    fields=['id','name','alias','latin','family','genus','cat','period','loc','info','page','event','months','places','tip','pair','img','credit','src']
    z.writestr('plants.csv',pack_csv([fields]+[[item(p.get(f,'')) for f in fields] for p in d['plants']]))
    for table in ('node','edge'):
        rows=db.execute('SELECT * FROM '+table)
        z.writestr(table+'.csv',pack_csv([[c[0] for c in rows.description]]+rows.fetchall()))
    for p in ['data/seed.sqlite3','tools/campus.json','tools/全景来源.json','tests/CLIP_Top3.json','docs/DATA.md']:
        z.write(root/p,p)
    for p in ['webp','img','pano','surfaces']:
        if p=='webp':continue
        for f in sorted((web/p).glob('*.webp')):z.write(f,f.relative_to(root).as_posix())
    for p in ['data.js','plan.js','cases.js','licenses.txt']:z.write(web/p,'web/'+p)
    z.writestr('先读我.txt','用 Excel 打开 plants.csv、node.csv、edge.csv。完整记录见 plants.json。请查看 docs/DATA.md 了解来源和字段。开发请使用配套开发包，在 web/data.js 中修改，CSV 是只读导出快照。该包不含个人手记。')
with zipfile.ZipFile(target) as z:assert z.testzip() is None
print(target.name,target.stat().st_size)

