# Amazon Berkeley Objects attribution

Product data and images © Amazon.com.

Dataset and benchmark contributors: Matthieu Guillaumin, Thomas Dideriksen,
Kenan Deng, Himanshu Arora, Arnab Dhua, Xi (Brian) Zhang, Tomas Yago-Vicente,
Jasmine Collins, Shubham Goel, and Jitendra Malik.

Source: https://amazon-berkeley-objects.s3.amazonaws.com/index.html
License: Creative Commons Attribution 4.0 International (CC BY 4.0).
See LICENSE-CC-BY-4.0.txt in this directory.

Modifications for this demo: selected 10,000 English-language product records
with catalog images, deduplicated product IDs, sampled round-robin across product
types, shortened descriptions to 700 characters, and generated a normalized
384-dimensional embedding index. Product names, descriptions and source product
types reflect historical catalog metadata. Product types can be broad or noisy.
No price, availability or current stock claims are made.

Images are loaded on demand from Amazon's image CDN, whose URLs can become
unavailable. Missing images leave product names and descriptions usable.
This demo is independent of Amazon and does not imply endorsement.

Reproduction and provenance are recorded in scripts/build-product-catalog.py
and manifest.json, including source and output checksums, model revision,
quantization, pooling, vector format and tokenizer length.

Dataset citation:
Collins et al. (2022), "ABO: Dataset and Benchmarks for Real-World 3D Object
Understanding", CVPR.
