"""只使用 Python 标准库，校验引用并从网页源码构建静态站点和离线单文件。"""
from pathlib import Path
import base64,json,re,shutil
root=Path(__file__).resolve().parents[1]
web=root/'web'
dist=root/'dist'
dist.mkdir(exist_ok=True)
def read(path):
    return (web/path).read_text(encoding='utf-8-sig')
def uri(path):
    return 'data:image/webp;base64,'+base64.b64encode((web/path).read_bytes()).decode()
html=read('index.html')
scripts=re.findall(r'<script src="([^"]+)"></script>',html)
data=json.loads(read('data.js').split('=',1)[1])
assert all(p['id']==i for i,p in enumerate(data['plants'],1))
assert all((web/data['plants'][i-1]['img']).is_file() for i in data['featured'])
campus=[11,14,8,2,3,7,10,5,1,13]
paths=['index.html','style.css','licenses.txt',*scripts]
images=sorted(f.relative_to(web).as_posix() for f in web.rglob('*.webp'))
paths+=images
target=dist/'public'
# 清除上次编译产生、已不再被引用的文件。只处理本脚本维护的文件清单。
manifest=dist/'build-files.json'
if manifest.is_file():
    for old in set(json.loads(manifest.read_text('utf8')))-set(paths):
        f=(target/old).resolve()
        if f.is_relative_to(target.resolve()) and f.is_file():f.unlink()
for rel in paths:
    assert not (web/rel).is_symlink()
    out=target/rel
    out.parent.mkdir(parents=True,exist_ok=True)
    shutil.copyfile(web/rel,out)
manifest.write_text(json.dumps(paths),encoding='utf8')
meta={'CUBES':{node:[uri(f'pano/{node}_{i}.webp') for i in range(6)] for node in campus},
      'MATERIALS':{f.stem:uri(f.relative_to(web)) for f in (web/'surfaces').glob('*.webp')},
      'SCENERY':{f.stem:uri(f.name) for f in web.glob('*.webp')}}
html=re.sub('<meta property="og:image"[^>]*>','',html)
html=html.replace('<link rel="stylesheet" href="style.css">','<style>'+read('style.css').replace('fallback.webp',meta['SCENERY']['fallback'])+'</style>')
html=html.replace('<script src="scene.js">','<script>'+''.join('window.'+k+'='+json.dumps(v)+';\n' for k,v in meta.items())+'</script><script src="scene.js">')
def embed(m):
    code=read(m[1])
    if m[1]=='data.js':
        for p in data['plants']:
            if p.get('img'):p['img']=uri(p['img'])
        code='window.DATA='+json.dumps(data,ensure_ascii=False)
    if m[1]=='ui.js':code=code.replace('href="licenses.txt"','href="data:text/plain;base64,'+base64.b64encode(read('licenses.txt').encode()).decode()+'"')
    return '<script>'+code.replace('</script','<\\/script')+'\n</script>'
html=re.sub(r'<script src="([^"]+)"></script>',embed,html)
assert '<script src=' not in html
(dist/'offline.html').write_text(html+'\n<!--\n'+read('licenses.txt')+'\n-->',encoding='utf8')
print('dist/public',len(paths),'files, dist/offline.html',len(html),'chars')

