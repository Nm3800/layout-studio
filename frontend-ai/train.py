"""Reproduce the adapter and its held-out command test on a BF16 CUDA GPU."""
import argparse
import json
import math
import os
from pathlib import Path
import random

os.environ.setdefault('HF_HUB_OFFLINE', '1')
import torch
from peft import LoraConfig, get_peft_model
from transformers import AutoTokenizer, AutoModelForCausalLM
from examples import BASE, REV, SYSTEM, examples, HOLDOUT

HERE = Path(__file__).resolve().parent


def prompt(tok, system, cmd):
    return tok.apply_chat_template([dict(role='system', content=system), dict(role='user', content=cmd)],
                                   tokenize=True, add_generation_prompt=True)


@torch.inference_mode()
def evaluate(model, tok):
    model.eval()
    out = []
    for start in range(0, len(HOLDOUT), 7):
        group = HOLDOUT[start:start+7]
        prompts = [prompt(tok, SYSTEM, cmd) for cmd, _ in group]
        size = max(map(len, prompts))
        ids = torch.tensor([[tok.pad_token_id]*(size-len(p))+p for p in prompts], device='cuda')
        answer = model.generate(input_ids=ids, attention_mask=ids.ne(tok.pad_token_id).long(), do_sample=False,
                                max_new_tokens=40, use_cache=True, pad_token_id=tok.pad_token_id)
        for (cmd, expected), response in zip(group, tok.batch_decode(answer[:,size:], skip_special_tokens=True)):
            try:
                parsed = json.loads(response)
            except ValueError:
                parsed = response
            out.append(dict(command=cmd, expected=expected, response=parsed, correct=parsed==expected))
    print('Exact match', sum(row['correct'] for row in out), '/', len(out))
    return out


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--base', required=True)
    ap.add_argument('--out', type=Path, default=HERE/'adapter')
    ap.add_argument('--batch', type=int, default=10)
    ap.add_argument('--epochs', type=int, default=2)
    args = ap.parse_args()
    seed = 8531
    torch.manual_seed(seed)
    rng = random.Random(seed)
    rows = examples()
    assert not set(x for _, x, _ in rows).intersection(x for x,_ in HOLDOUT)
    print('Training examples', len(rows), torch.cuda.get_device_name())
    tok = AutoTokenizer.from_pretrained(args.base, local_files_only=True)
    data = []
    for system, cmd, target in rows:
        src = prompt(tok, system, cmd)
        dst = tok.encode(target, add_special_tokens=False) + [tok.eos_token_id]
        data.append((src+dst, [-100]*len(src)+dst))
    data.sort(key=lambda t:len(t[0]))
    batches = [data[i:i+args.batch] for i in range(0, len(data), args.batch)]
    base = AutoModelForCausalLM.from_pretrained(args.base, torch_dtype=torch.bfloat16, local_files_only=True,
                                                attn_implementation='sdpa').to('cuda')
    before = evaluate(base, tok)
    model = get_peft_model(base, LoraConfig(r=16, lora_alpha=32, target_modules=['q_proj','k_proj','v_proj','o_proj'],
                                            lora_dropout=0., bias='none', task_type='CAUSAL_LM'))
    params = [p for p in model.parameters() if p.requires_grad]
    model.print_trainable_parameters()
    core = model.get_base_model()
    optim = torch.optim.AdamW(params, lr=0.00025)
    losses = []
    total = args.epochs * len(batches)
    for epoch in range(args.epochs):
        model.train()
        rng.shuffle(batches)
        for batch in batches:
            n = len(losses) + 1
            lr = 0.00025 * min(n/10,1.) * (0.55+0.45*math.cos(math.pi*n/total))
            optim.param_groups[0]['lr'] = lr
            size = max(len(x) for x,y in batch)
            ids = torch.tensor([x+[tok.pad_token_id]*(size-len(x)) for x,y in batch], device='cuda')
            labels = torch.tensor([y+[-100]*(size-len(y)) for x,y in batch], device='cuda')[:,1:]
            valid = labels.ne(-100)
            optim.zero_grad(set_to_none=True)
            # Right padding never precedes a target. Project just the supervised tokens.
            hidden = core.model(input_ids=ids, use_cache=False).last_hidden_state
            logits = core.lm_head(hidden[:,:-1][valid])
            loss = torch.nn.functional.cross_entropy(logits.float(), labels[valid])
            loss.backward()
            torch.nn.utils.clip_grad_norm_(params, 1.0, error_if_nonfinite=True)
            optim.step()
            losses.append(loss.item())
            del logits, loss, hidden
            if n==1 or n%20==0 or n==total:
                print(f'{n}/{total} loss={sum(losses[-20:])/min(n,20):.4f} GPU {torch.cuda.max_memory_allocated()/1e9:.2f}GB')
    model.peft_config['default'].base_model_name_or_path = BASE
    model.peft_config['default'].revision = REV
    model.save_pretrained(args.out, safe_serialization=True, save_embedding_layers=False)
    (args.out/'README.md').write_text(f'# Layout Studio · 中文前端改稿 LoRA\n\n基座 [{BASE}](https://huggingface.co/{BASE}/tree/{REV})。仅用于生成 Layout Studio 编辑动作。训练数据和复现步骤见上级目录。\n', encoding='utf8')
    after = evaluate(model, tok)
    report = dict(base=BASE, revision=REV, examples=len(rows), seed=seed, epochs=args.epochs, batch=args.batch,
                  steps=total, trainable=sum(p.numel() for p in params), last20_loss=sum(losses[-20:])/20,
                  heldout=len(after), before=sum(r['correct'] for r in before), after=sum(r['correct'] for r in after),
                  results=[dict(r, baseline=b['response']) for b,r in zip(before,after)])
    (args.out/'evaluation.json').write_text(json.dumps(report, ensure_ascii=False, indent=2)+'\n', encoding='utf8')


if __name__ == '__main__':
    main()
