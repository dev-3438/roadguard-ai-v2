# RDD2022 real-photo smoke-test fixture

- File: `China_Drone_000008.jpg` (unaltered source photo, 512×512, 78,638 bytes).
- SHA-256: `a9754681705e659d7ba568ce813d40029bf4bb8cdd24bca88df510cb94bd3b46`.
- Original creators: Deeksha Arya, Hiroya Maeda, Sanjay Kumar Ghosh, Durga Toshniwal, Yoshihide Sekimoto and contributing institutions. RDD2022: A multi-national image dataset for automatic Road Damage Detection (2022), https://arxiv.org/abs/2209.08538.
- Official project: https://github.com/sekilab/RoadDamageDetector.
- Retrieved from an **unofficial** reformatted redistribution by dronefreak, whose publisher describes a two-hop conversion of official VOC annotations to YOLO and a 70/15/15 re-split. This is their `test` split, NOT the official hidden-label challenge test set. Its historical upstream conversion/split was not independently audited.
- Pinned source: https://huggingface.co/datasets/dronefreak/RDD2022/resolve/e26867b906e9f74b7b45b5da77e0bed0e3fd9f7e/data/images/test/shard_000/China_Drone_000008.jpg.
- Publisher-converted label: same revision, `data/labels/test/shard_000/China_Drone_000008.txt`. It contains one D10 annotation, not two confirmed defects. Model results preserve overlapping D00/D10 hypotheses; predictions are not ground truth.
- Licence: **CC BY-SA 4.0**, https://creativecommons.org/licenses/by-sa/4.0/. Keep attribution and share-alike terms for image adaptations. Original image pixels were not changed here. `docs/evidence/phase3/real-inference-overlay.jpg` is an adaptation adding actual prediction boxes and warning text; it carries the same image licence and attribution.
- This is an offline verification fixture, not a user submission, location report or evidence of Indian-road accuracy. Do not infer GPS, physical crack size, depth or maintenance priority from it.
