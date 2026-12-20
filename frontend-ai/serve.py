"""Loopback DeepSeek gateway. Local inference is optional and lazy. No request logs."""
import argparse
import json
import os
import secrets
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Lock
from time import time

from examples import BASE, REV, SYSTEM
from planner import design, direct_design, design_skill, PlanError

HERE = Path(__file__).resolve().parent
MODEL = 'layout-studio-frontend'
PORT = 8765
busy = Lock()
direct_busy = Lock()


def load(base):
    import torch
    from peft import PeftModel
    from transformers import AutoTokenizer, AutoModelForCausalLM
    device = 'cuda' if torch.cuda.is_available() else 'cpu'
    dtype = (torch.bfloat16 if torch.cuda.is_bf16_supported() else torch.float16) if device == 'cuda' else torch.float32
    tok = AutoTokenizer.from_pretrained(base, local_files_only=True)
    core = AutoModelForCausalLM.from_pretrained(base, torch_dtype=dtype, local_files_only=True,
                                                attn_implementation='sdpa').to(device)
    model = PeftModel.from_pretrained(core, HERE/'adapter', local_files_only=True).eval()

    @torch.inference_mode()
    def generate(text):
        messages = [{'role':'system','content':SYSTEM},{'role':'user','content':text}]
        ids = tok.apply_chat_template(messages, tokenize=True, add_generation_prompt=True, return_tensors='pt').to(device)
        response = model.generate(input_ids=ids, attention_mask=torch.ones_like(ids), do_sample=False,
                                  max_new_tokens=72, pad_token_id=tok.pad_token_id)
        answer = tok.decode(response[0,ids.shape[1]:], skip_special_tokens=True)
        try:
            obj = json.loads(answer)
            if not isinstance(obj,dict):
                raise ValueError
        except ValueError:
            answer = '{"unknown":true}'
        return answer
    return device, generate


class Handler(BaseHTTPRequestHandler):
    def log_message(self, *args):
        pass

    def setup(self):
        super().setup()
        self.connection.settimeout(20)

    def allowed(self):
        origin = self.headers.get('Origin')
        hosts = [f'127.0.0.1:{PORT}', f'localhost:{PORT}']
        if self.headers.get('Host') not in hosts or origin not in (None,'null', *('http://'+s for s in hosts)):
            self.send_error(403)
            return False
        return True

    def send(self, data, status=200):
        html = isinstance(data,bytes)
        body = data if html else json.dumps(data,ensure_ascii=False).encode()
        self.send_response(status)
        self.send_header('Content-Type', ('text/html' if html else 'application/json')+'; charset=utf-8')
        self.send_header('Content-Length', str(len(body)))
        self.send_header('Cache-Control','no-store')
        self.send_header('X-Frame-Options','DENY')
        origin = self.headers.get('Origin')
        if origin:
            self.send_header('Access-Control-Allow-Origin',origin)
            self.send_header('Vary','Origin')
            self.send_header('Access-Control-Allow-Headers','Content-Type, Authorization, X-Studio-Session')
            self.send_header('Access-Control-Allow-Methods','POST, GET, OPTIONS')
            self.send_header('Access-Control-Allow-Private-Network','true')
        self.end_headers()
        try:
            self.wfile.write(body)
        except (ConnectionError, TimeoutError):
            pass

    def do_OPTIONS(self):
        if self.allowed():
            self.send({})

    def do_GET(self):
        if not self.allowed():
            return
        if self.path == '/health':
            self.send(dict(ok=True,model=MODEL,device=self.server.device,version=3,hybrid=self.server.local_ready,
                           direct=True,skill='frontend-design'))
        elif self.path == '/v1/models':
            self.send(dict(object='list', data=[dict(id=MODEL,object='model',owned_by='local')]))
        elif self.path in ('/', '/design', '/index-standalone.html'):
            html = (HERE.parent/'index-standalone.html').read_bytes()
            # A per-process nonce, never the API key. Only this same-origin page may use the environment.
            ready = 'yes' if os.environ.get('DEEPSEEK_API_KEY','').strip() else 'no'
            local = 'yes' if self.server.local_ready else 'no'
            meta = f'<meta name="studio-session" content="{self.server.session}" data-deepseek="{ready}" data-local="{local}">'
            self.send(html.replace(b'<head>', b'<head>'+meta.encode(), 1))
        else:
            self.send({},404)

    def do_POST(self):
        if not self.allowed():
            return
        studio = self.path in ('/v1/studio/edit','/v1/studio/design')
        if not studio and self.path != '/v1/chat/completions':
            return self.send({},404)
        try:
            size = int(self.headers.get('Content-Length',0))
            if not 0 < size <= (65536 if studio else 12288) or self.headers.get_content_type() != 'application/json':
                raise ValueError
            req = json.loads(self.rfile.read(size))
            if not isinstance(req,dict):
                raise ValueError
            if studio:
                return self.edit(req, self.path == '/v1/studio/design')
            if req.get('model') != MODEL or req.get('stream'):
                raise ValueError
            msg = req['messages'][-1]
            cmd = msg['content']
            if msg['role'] != 'user' or not isinstance(cmd,str) or not 0 < len(cmd.strip()) <= 512:
                raise ValueError
        except (ValueError,TypeError,KeyError,AttributeError,IndexError):
            return self.send({'error':'Invalid model or message'},400)
        if not self.server.local_ready:
            return self.send({'error':'本机 LoRA 未安装，请运行 start-ai.cmd --lora'},503)
        if not busy.acquire(False):
            return self.send({'error':'Busy'},429)
        try:
            content = self.server.generate(cmd.strip())
        except Exception:
            return self.send({'error':'Local inference failed'},500)
        finally:
            busy.release()
        self.send(dict(id=f'local-{time():.6f}', model=MODEL, object='chat.completion', created=int(time()),
                       choices=[dict(index=0,finish_reason='stop',message=dict(role='assistant',content=content))]))

    def edit(self, req, direct):
        header = self.headers.get('Authorization','')
        if header.startswith('Bearer '):
            key = header[7:].strip()
        elif (self.headers.get('Origin') == 'http://'+self.headers['Host'] and
              self.headers.get('X-Studio-Session') == self.server.session):
            key = os.environ.get('DEEPSEEK_API_KEY','').strip()
        else:
            return self.send({'error':'请刷新本机编辑器以更新会话，或在设置中手动配置密钥'},403)
        if not key:
            return self.send({'error':'请在前端助手设置中填写 DeepSeek API Key'},401)
        if not direct and not self.server.local_ready:
            return self.send({'error':'本机 LoRA 未安装，请选择 DeepSeek 直连'},503)
        lock = direct_busy if direct else busy
        if not lock.acquire(False):
            return self.send({'error':'已有生成任务，请稍后重试'},429)
        try:
            result = direct_design(req,key) if direct else design(req,self.server.generate,key)
            self.send(result)
        except PlanError as e:
            self.send({'error':str(e)},e.status)
        except Exception:
            self.send({'error':'生成失败，画布未改动'},500)
        finally:
            lock.release()


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('--base', type=Path, default=HERE.parent/'.local-ai'/'qwen-coder')
    parser.add_argument('--open', action='store_true', help='Open the editor when ready')
    parser.add_argument('--download', action='store_true', help='Download the pinned base model only if missing')
    args = parser.parse_args()
    if args.open:
        import webbrowser
        import http.client
        conn = http.client.HTTPConnection('127.0.0.1',PORT,timeout=1)
        try:
            conn.request('GET','/health')
            status = json.loads(conn.getresponse().read(512))
            if status.get('model') == MODEL and status.get('direct') and (not args.download or status.get('hybrid')):
                webbrowser.open(f'http://127.0.0.1:{PORT}/')
                raise SystemExit(0)
            if status.get('model') == MODEL:
                raise SystemExit('Stop the existing Layout Studio service before switching versions.')
        except (OSError, ValueError, AttributeError, http.client.HTTPException):
            pass
        finally:
            conn.close()
    files = ['model.safetensors','config.json','tokenizer.json','tokenizer_config.json','generation_config.json']
    if args.download and any(not (args.base/item).is_file() for item in files):
        from huggingface_hub import snapshot_download
        snapshot_download(BASE,revision=REV,local_dir=args.base,allow_patterns=['*.json','*.txt','LICENSE','model.safetensors'])
    design_skill()
    os.environ['HF_HUB_OFFLINE'] = '1'
    with ThreadingHTTPServer(('127.0.0.1',PORT),Handler) as server:
        server.session = secrets.token_urlsafe(32)
        from importlib.util import find_spec
        server.local_ready = (all((args.base/item).is_file() for item in files)
                              and (HERE/'adapter'/'adapter_model.safetensors').is_file()
                              and all(find_spec(lib) for lib in ('torch','transformers','peft')))
        server.device = 'idle'
        def lazy_generate(command):
            server.device, server.generate = load(args.base)
            return server.generate(command)
        server.generate = lazy_generate
        print('DeepSeek direct + frontend-design ready. LoRA loads on demand only.', flush=True)
        print(f'Ready ({server.device})   http://127.0.0.1:{PORT}/   Ctrl+C to stop',flush=True)
        if args.open:
            webbrowser.open(f'http://127.0.0.1:{PORT}/')
        try:
            server.serve_forever()
        except KeyboardInterrupt:
            pass
