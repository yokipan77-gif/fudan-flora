"""沿用实验4的 CLIP 图文向量。保存的是排名，不把 softmax 当准确率。"""
from pathlib import Path
import sys,json,torch
from PIL import Image
from transformers import CLIPModel, CLIPProcessor
sys.path.insert(0,str(Path(__file__).resolve().parents[1]))
from know import WEB,P,FEATURED
model=CLIPModel.from_pretrained(sys.argv[1],local_files_only=True).eval().to('cuda')
proc=CLIPProcessor.from_pretrained(sys.argv[1],local_files_only=True)
captions=['pale pink cherry blossoms on a tree against blue sky','ginkgo biloba green fan shaped leaves','clusters of tiny orange osmanthus flowers among shiny green leaves','a pink lotus rising above the water','red Japanese maple leaves','deeply lobed purple Japanese maple','privet tree with white panicles','hanging pink crabapple flowers','London plane tree leaves','white plum blossoms','dawn redwood leaves','white magnolia flowers','white cherry plum flowers','camphor tree leaves','a red camellia flower','pink crape myrtle flowers','a white camellia sasanqua flower','white water lily with yellow stamens','gardenia flower','yellow wintersweet flower','Chinese tallow tree green leaves','pink silk tree flower','southern magnolia white flower','tulip tree leaf','red berries of heavenly bamboo']
assert len(captions)==len(FEATURED)
ids=[68,37,3,15,10,83,86,185,304,19,20,50,58,72]
inputs=proc(text=['a photograph of '+s for s in captions],images=[Image.open(WEB/P[i]['img']).convert('RGB') for i in ids],return_tensors='pt',padding=True).to('cuda')
with torch.inference_mode():r=model(**inputs).logits_per_image.topk(3).indices.tolist()
results={i:[FEATURED[j] for j in ranks] for i,ranks in zip(ids,r)}
print([(i,x) for i,x in results.items()])
Path(sys.argv[2]).write_text(json.dumps(results),encoding='utf8')
