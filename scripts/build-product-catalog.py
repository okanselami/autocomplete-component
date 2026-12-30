"""Build a deterministic ABO subset and a browser-compatible embedding index.

Run in an isolated Python 3.13 environment with numpy==2.3.4,
onnxruntime==1.23.2 and tokenizers==0.22.1. No paid model calls.
"""
import argparse
import collections
import gzip
import hashlib
import itertools
import json
from pathlib import Path
import tarfile
import time
import urllib.request

import numpy as np
import onnxruntime as ort
from tokenizers import Tokenizer

SOURCE = 'https://amazon-berkeley-objects.s3.amazonaws.com/'
MODEL = 'Xenova/paraphrase-multilingual-MiniLM-L12-v2'
REVISION = '2c4055b12046f11709e9df2c122e59ffbdc2f900'


def download(url, target):
    if target.exists():
        return
    target.parent.mkdir(parents=True, exist_ok=True)
    temporary = target.with_suffix(target.suffix + '.part')
    print(f'Downloading {target.name}', flush=True)
    urllib.request.urlretrieve(url, temporary)
    temporary.replace(target)


def values(record, field):
    return [entry['value'] for entry in record.get(field, [])
            if entry.get('language_tag', 'en_US') == 'en_US' and entry.get('value')]


def build(args):
    cache = args.cache
    output = args.output
    output.mkdir(parents=True, exist_ok=True)
    archive = cache / 'abo-listings.tar'
    download(SOURCE + 'archives/abo-listings.tar', archive)
    download(SOURCE + 'LICENSE-CC-BY-4.0.txt', output / 'LICENSE-CC-BY-4.0.txt')
    groups = collections.defaultdict(list)
    seen = set()
    with tarfile.open(archive) as source:
        for member in source:
            if not member.isfile() or not member.name.endswith('.json.gz'):
                continue
            with gzip.open(source.extractfile(member), 'rt', encoding='utf-8') as rows:
                for row in rows:
                    record = json.loads(row)
                    names = values(record, 'item_name')
                    image_id = record.get('main_image_id')
                    if not names or not image_id or record['item_id'] in seen:
                        continue
                    name = names[0].strip()
                    # Include English catalog entries; retain only one product record per ID.
                    seen.add(record['item_id'])
                    category = ' / '.join(values(record, 'product_type')) or 'OTHER'
                    features = values(record, 'bullet_point')
                    attributes = [*values(record, 'brand'), *values(record, 'color'), *values(record, 'material')]
                    description = '. '.join(dict.fromkeys([*attributes, *features, *values(record, 'product_description')]))[:700]
                    item = {'sourceId': record['item_id'], 'name': name, 'description': description,
                            'category': category.replace('_', ' ').title(),
                            'image': f'https://m.media-amazon.com/images/I/{image_id}._AC_UL320_.jpg',
                            'url': f'https://www.amazon.com/dp/{record["item_id"]}'}
                    groups[category].append(item)
    # Round robin across product types avoids filling the demo with a dominant category.
    queues = [iter(sorted(items, key=lambda item: hashlib.sha256(item['sourceId'].encode()).hexdigest()))
              for _, items in sorted(groups.items())]
    chosen = []
    for row in itertools.zip_longest(*queues):
        chosen.extend(item for item in row if item is not None)
        if len(chosen) >= args.count:
            break
    chosen = chosen[:args.count]
    if len(chosen) != args.count:
        raise ValueError(f'Only {len(chosen)} suitable products found')
    for index, item in enumerate(chosen):
        item['id'] = index + 1
    (output / 'products.json').write_text(json.dumps(chosen, ensure_ascii=False, separators=(',', ':')) + '\n')
    print(f'Selected {len(chosen)} products across {len(set(x["category"] for x in chosen))} types', flush=True)
    model_path = cache / 'model_quantized.onnx'
    tokenizer_path = cache / 'tokenizer.json'
    for file, target in [('onnx/model_quantized.onnx', model_path), ('tokenizer.json', tokenizer_path)]:
        download(f'https://huggingface.co/{MODEL}/resolve/{REVISION}/{file}', target)
    tokenizer = Tokenizer.from_file(str(tokenizer_path))
    tokenizer.enable_truncation(max_length=128)
    tokenizer.enable_padding()
    options = ort.SessionOptions()
    options.intra_op_num_threads = 4
    options.inter_op_num_threads = 1
    session = ort.InferenceSession(str(model_path), sess_options=options, providers=['CPUExecutionProvider'])
    input_names = {item.name for item in session.get_inputs()}
    embeddings = np.memmap(output / 'embeddings.f32', dtype='<f4', mode='w+', shape=(len(chosen), 384))
    started = time.monotonic()
    for start in range(0, len(chosen), args.batch):
        items = chosen[start:start + args.batch]
        # Keep this format identical to the browser worker's document embeddings.
        encoded = tokenizer.encode_batch([f'{item["name"]}. {item["description"]}' for item in items])
        fields = {'input_ids': np.array([x.ids for x in encoded], dtype=np.int64),
                  'attention_mask': np.array([x.attention_mask for x in encoded], dtype=np.int64),
                  'token_type_ids': np.array([x.type_ids for x in encoded], dtype=np.int64)}
        hidden = session.run(None, {name: fields[name] for name in input_names})[0]
        mask = fields['attention_mask'][..., None].astype(np.float32)
        pooled = (hidden * mask).sum(axis=1) / np.maximum(mask.sum(axis=1), 1)
        pooled /= np.maximum(np.linalg.norm(pooled, axis=1, keepdims=True), 1e-12)
        embeddings[start:start + len(items)] = pooled
        if start % (args.batch * 10) == 0:
            print(f'Embedded {start + len(items)}/{len(chosen)} in {time.monotonic() - started:.1f}s', flush=True)
    embeddings.flush()
    files = {name: {'bytes': (output / name).stat().st_size,
                    'sha256': hashlib.sha256((output / name).read_bytes()).hexdigest()}
             for name in ['products.json', 'embeddings.f32']}
    manifest = {'version': 1, 'count': len(chosen), 'dimensions': 384, 'dtype': 'float32-le',
                'model': MODEL, 'revision': REVISION, 'quantization': 'q8', 'pooling': 'mean',
                'normalize': True, 'maxLength': 128, 'source': SOURCE + 'archives/abo-listings.tar',
                'sourceSha256': hashlib.sha256(archive.read_bytes()).hexdigest(),
                'license': 'CC-BY-4.0', 'files': files,
                'categories': dict(sorted(collections.Counter(x['category'] for x in chosen).items()))}
    (output / 'manifest.json').write_text(json.dumps(manifest, indent=2) + '\n')
    print(json.dumps({'completed': len(chosen), 'seconds': time.monotonic() - started, 'files': files}), flush=True)


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('--count', type=int, default=10000)
    parser.add_argument('--batch', type=int, default=32)
    parser.add_argument('--cache', type=Path, default=Path.home() / '.cache' / 'autocomplete-abo')
    parser.add_argument('--output', type=Path, default=Path('public/data/abo'))
    build(parser.parse_args())
