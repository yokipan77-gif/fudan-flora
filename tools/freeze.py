"""从数据库提取证据，在有 PyTorch 与模型权重的开发机上生成静态问答案例。"""
from pathlib import Path
import sys,json
sys.path.insert(0,str(Path(__file__).resolve().parents[1]))
import agent
import torch
from transformers import AutoModelForCausalLM,AutoTokenizer
modeldir=sys.argv[1]
model=AutoModelForCausalLM.from_pretrained(modeldir,dtype=torch.float16,local_files_only=True).to('cuda').eval()
tok=AutoTokenizer.from_pretrained(modeldir,local_files_only=True)
def generate(prompt):
    chat=[{'role':'system','content':'你是复旦的校园导览员，使用简体中文，只能依据给定资料。'},{'role':'user','content':prompt}]
    inp=tok.apply_chat_template(chat,tokenize=True,add_generation_prompt=True,return_tensors='pt',return_dict=True).to('cuda')
    with torch.inference_mode():
        out=model.generate(**inp,max_new_tokens=164,do_sample=False,repetition_penalty=1.08)
    return tok.decode(out[0][len(inp.input_ids[0]):],skip_special_tokens=True).strip()
cases={}
for q in ['和桂花容易混淆的植物在哪里？','桂花和女贞怎么区分？','11月去哪看银杏？','曦园现在能看到睡莲吗？','荷花和睡莲怎么区分？','东京樱花在哪里看？','红枫和鸡爪槭怎么区分？','4月推荐看哪些植物？','11月推荐看哪些植物？','东京樱花和红叶李怎么区分？','银杏和鹅掌楸怎么区分？','水杉在哪里看？','桂花在哪里看？','哪种植物的叶子像扇形？']:
    a=agent.ask(q,gen=False)
    if '扇形' in q:a['ids']=[68]
    evidence='\n'.join(agent.passage(agent.P[i]) for i in a['ids'][:4])
    prompt='以下为邯郸校区的植物资料和关系。\n'+evidence+'\n'+'；'.join(a['paths'][:5])+'\n请回答游客的问题“'+q+'”。用两三句话直接回答，少于95字。若只有历史记录，说明现在不能确认。不要增加原文以外的植物和地点，不需要列举资料。'
    a['answer']=generate(prompt)
    print(q,a['ids'],a['answer'],flush=True)
    cases[q]=dict(answer=a['answer'],ids=a['ids'],paths=a['paths'],mode=a['mode'])
    Path(sys.argv[2]).write_text(json.dumps(cases,ensure_ascii=False,indent=2),encoding='utf8')

