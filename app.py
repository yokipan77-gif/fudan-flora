"""python app.py 启动本地导览，同时提供资料检索与审核接口。"""
import argparse, webbrowser, threading
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from know import *
import agent

class Guide(SimpleHTTPRequestHandler):
    def __init__(self,*args,**kw):
        super().__init__(*args,directory=str(WEB),**kw)
    def reply(self,data,code=200):
        body=json.dumps(data,ensure_ascii=False).encode('utf-8')
        self.send_response(code)
        self.send_header('Content-type','application/json;charset=utf-8')
        self.send_header('Cache-Control','no-store')
        self.send_header('Content-Length',str(len(body)))
        self.end_headers();self.wfile.write(body)
    def do_GET(self):
        if self.path=='/api/state':self.reply(dict(stats=stats(),models=models(),notes=notes()))
        else:super().do_GET()
    def do_POST(self):
        host=self.headers.get('Host','')
        if host!=f'127.0.0.1:{self.server.server_port}' or self.headers.get('Origin','http://'+host)!='http://'+host or self.headers.get_content_type()!='application/json':
            self.reply({'error':'需要本地页面'},403);return
        try:
            size=int(self.headers.get('Content-Length',0))
            if not 0<size<=6000000:raise ValueError('文件过大或为空')
            d=json.loads(self.rfile.read(size))
            if not isinstance(d,dict):raise ValueError('请使用 JSON 对象')
            if self.path=='/api/ask':
                month=d.get('month',4)
                if isinstance(month,str) and month.isdecimal():month=int(month)
                result=agent.ask(d['q'],month)
            elif self.path=='/api/photo':result=agent.identify(d['image'])
            elif self.path=='/api/submit':result=submit(d)
            elif self.path=='/api/review':result=review(d)
            else:self.send_error(404);return
            self.reply(result)
        except (KeyError,TypeError,ValueError) as e:self.reply({'error':str(e)},400)
        except Exception as e:
            print(repr(e));self.reply({'error':'模型响应异常，请重试或切换到图鉴。'},503)
if __name__=='__main__':
    ap=argparse.ArgumentParser();ap.add_argument('--port',type=int,default=8765);ap.add_argument('--no-open',action='store_true')
    opts=ap.parse_args()
    init()
    try:httpd=ThreadingHTTPServer(('127.0.0.1',opts.port),Guide)
    except OSError:httpd=ThreadingHTTPServer(('127.0.0.1',0),Guide)
    url=f'http://127.0.0.1:{httpd.server_port}/?db=1'
    print('复旦草木志',url,flush=True)
    if not opts.no_open: threading.Timer(.5,lambda:webbrowser.open(url)).start()
    httpd.serve_forever()
