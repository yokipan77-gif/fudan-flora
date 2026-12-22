"""把课程原始资料转换为可核对的本地条目。用法见 README。"""
from pathlib import Path
import sys, re, json, hashlib, zipfile
import openpyxl, docx, fitz

# 重新提取先到独立目录，避免覆盖手工校订的导览数据。
root=Path(__file__).resolve().parents[1]
out=root/'.local'/'extracted'
(out/'img').mkdir(parents=True,exist_ok=True)
import shutil
for original in (root/'web'/'img').glob('f*_*.webp'):
    shutil.copyfile(original,out/'img'/original.name)
base=Path(sys.argv[1]) if len(sys.argv)>1 else Path.home()/'Downloads'
book=openpyxl.load_workbook(next(base.glob('复旦邯郸校区植物图鉴*.xlsx')),read_only=True,data_only=True)
detail=docx.Document(base/'复旦邯郸校区植物图志详解.docx')
pdf=fitz.open(base/'复旦校园植物图志2015.pdf')
rows=list(book.worksheets[0].values)
pages={r[0]:r[-1] for r in list(book.worksheets[1].values)[1:]}
geo=list(book.worksheets[2].values)[1:]
paras={};pics={};n=0
for p in detail.paragraphs:
    if p.style.name=='Heading 2':
        n+=1
        assert rows[n][1] in p.text,(n,p.text)
        paras[n]=[];pics[n]=[]
    elif n:
        if p.text:paras[n].append(p.text.strip())
        pics[n]+=re.findall(r'embed="(.*?)"',p._p.xml)
assert n==len(rows)-1
sources=[
 ['在复旦，赏一个“桂花味”的秋！','2026-10-14','https://newsroom.fudan.edu.cn/_s3/2026/1014/c5a150654/page.psp'],
 ['秋意正浓，一起欣赏这一季的复旦银杏','2026-12-02','https://newsroom.fudan.edu.cn/_s3/2026/1202/c31a151362/page.psp'],
 ['春日赏花先识花，识花先看这一篇','2023-03-31','https://news.fudan.edu.cn/2023/0331/c230a134336/page.htm'],
 ['冬至，一起看复旦草木绝美大片！','2022-12-22','https://news.fudan.edu.cn/2022/1222/c31a133628/page.htm']]
# 观赏窗是导览编辑值。站点为原文位置的上位地标，站点坐标由场景单独管理。
focus={
 3:('花',[3,4],'光华楼 曦园 六教','花朵成簇，花瓣尖端常有小缺口。再看看树干上有没有一排排短横纹。',57,2),
 68:('叶',[11,12],'光华大道 二教 校史馆','先找像小扇子的叶片，细看叶脉从叶柄处一分为二，向扇面外缘散开。',73,1),
 37:('花',[9,10],'燕园 曦园 光华楼 四教','循着香气看叶腋，金黄或乳白的小花一簇簇贴着枝条。',18,0),
 187:('花',[6,7,8,9],'曦园 燕园','找一片高出水面、叶柄接在叶片中央的圆叶。花谢后还能看到莲蓬。',185,None),
 72:('叶',[11,12],'曦园','叶片像一只摊开的手，裂片有尖端。春夏多为绿色，天凉后转红。',58,3),
 58:('叶',[10,11],'燕园 曦园 逸夫科技楼','观察裂片是否深达叶基。红枫是鸡爪槭的栽培品种，春夏也可见红叶。',72,3),
 18:('花',[5,6],'一教','看枝条顶端，有许多白色小花组成的圆锥花序。成熟果实呈蓝黑色。',37,None),
 15:('花',[3,4],'光华楼 曦园','紫红色的细长花梗托着粉色花朵，一簇簇低垂，像挂在枝头的耳坠。',3,None),
 20:('叶',[6,7,8,9,10,11],'光华大道','树皮成块脱落，留下深浅不一的斑纹。掌状大叶之间垂着小球形果序。',None,None),
 41:('花',[1,2,3],'燕园 曦园','枝上还没长出新叶，白色或粉红色的花已贴着枝条开放。',304,None),
 50:('叶',[11,12],'理科图书馆','小叶在枝条两侧成对排开，像羽毛。深秋叶色从绿转为红褐。',None,3),
 53:('花',[3,4],'逸夫科技楼','白色大花向上开，花期枝头还没长叶。速览表记为四月，花期较短。',19,None),
 57:('花',[3,4],'逸夫科技楼 曦园','花朵偏白。花旁若已有紫红色的新叶，很可能就是红叶李。',3,2),
 71:('叶',[1,2,3,4,5,6,7,8,9,10,11,12],'相辉堂 理科图书馆','四季常绿，树冠浓密。观察叶片基部向上延伸的三条主脉。',None,None),
 86:('花',[12,1,2],'逸夫科技楼 曦园 燕园','叶厚而有光泽，花朵较大，常有多层花瓣。冬日也能在绿叶间找到花苞。',109,None),
 102:('花',[6,7,8,9],'光华楼','先看光滑的树干，再看枝端一团团皱褶细密的花瓣。',None,None),
 109:('花',[10,11,12],'光华楼 曦园 逸夫科技楼','花比常见山茶小，叶片也偏小。秋末可见花朵点缀在深绿叶片间。',86,None),
 185:('花',[5,6,7,8],'综合行政楼','浮叶有一道深缺口，花贴近水面。原书说曦园过去有种植，目前情况待核实。',187,None),
 249:('花',[5,6,7],'光华楼 曦园','白花单生在枝顶，叶色浓绿而有光泽，初夏花香明显。',37,None),
 304:('花',[12,1,2],'理科图书馆 燕园 曦园','浅黄花被片略透光，像薄蜡。冬季枝上常只见花，不见叶。',41,None),
 5:('叶',[10,11],'燕园 曦园','叶片近菱形，尾尖细长。秋天叶子转红，裂开的果壳露出白色种子。',None,None),
 10:('花',[5,6],'曦园','粉色的细长花丝聚成一把小绒扇，成排小叶到了夜间会合拢。',None,None),
 19:('花',[5,6],'校史馆','花大似荷，开花时枝上已有浓密厚实的绿叶，表面光亮。',53,None),
 73:('叶',[10,11],'燕园','叶片顶端凹入，两侧伸出像衣袖的裂片。看到这件小马褂，就记住了马褂木。',68,None),
 83:('果',[11,12,1,2],'燕园 曦园','叶由很多小叶组成。枝端鲜红色的圆果聚成串，入冬仍可见。',None,None)}
extra={3:'染井吉野樱、樱花',37:'木樨',41:'梅花',304:'蜡梅',187:'莲',20:'二球悬铃木'}
photos={37:(0,12),3:(2,2),72:(3,17),58:(3,16)}
# 只取原始图片字节。原书图版用界面视窗定位，完整图版保留上下文。
plates={187:(109,0),18:(156,1),53:(60,0),41:(210,1)}
def norm(s):return re.sub(r'\s+',' ',str(s or '')).strip()
def save(name,blob):
    (out/'img'/name).write_bytes(blob)
    return 'img/'+name
data=[]
for i,row in enumerate(rows[1:],1):
    category,name,alias,latin,fam,genus,period,loc=map(norm,row[:8])
    fam={18:'木犀科',58:'无患子科',72:'无患子科',50:'柏科'}.get(i,fam)
    alias='、'.join(dict.fromkeys(a for a in (alias+'、'+extra.get(i,'')).split('、') if a and a!=name))
    intro=next((a[4:].split('。')[0] for a in paras[i] if a.startswith('【简介】')),'')
    page=pages.get({37:'木樨',187:'莲',20:'二球悬铃木'}.get(i,name))
    x=dict(id=i,name=name,alias=alias,latin=latin,family=fam,genus=genus,period=period,loc=loc,info=intro,cat=category,page=page)
    if i in focus:
        typ,months,places,tip,pair,src=focus[i]
        x.update(event=typ,months=months,places=places.split(),info=tip,pair=pair,src=src)
        if i in photos:
            j,k=photos[i];x.update(img=f'img/f{j}_{k}.webp',credit='复旦新闻网《'+sources[j][0]+'》')
        elif i in plates:
            pn,side=plates[i];raw=pdf.extract_image(pdf[pn-1].get_images()[0][0])
            x.update(img=save(str(i)+'.'+raw['ext'],raw['image']),side=side,credit='《复旦校园植物图志》PDF 第%d页'%pn)
        else:
            assert '网络图片' in paras[i]
            part=detail.part.related_parts[pics[i][0]]
            x.update(img=save(str(i)+('.png' if 'png' in part.content_type else '.jpg'),part.blob),credit='《图志详解》第%d条配图，原作者及拍摄地未标注'%i)
    data.append(x)
assert len({hashlib.sha256((out/x['img']).read_bytes()).hexdigest() for x in data if 'img' in x})==len(focus)
payload=dict(plants=data,featured=list(focus),sources=sources,campus=json.loads((root/'tools/campus.json').read_text(encoding='utf8')))
(out/'data.js').write_text('window.DATA='+json.dumps(payload,ensure_ascii=False,indent=1),encoding='utf8')
print(len(data),len(focus),len(geo),[(x['name'],x['page']) for x in data if x.get('img')])
