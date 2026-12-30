"""Packs the FINQA passages for the browser. Run: python tools/build_finqa_data.py ../repos/FINQA_rag_ft"""

import json
import sys
from pathlib import Path

repo = Path(sys.argv[1]).resolve()
sys.path.insert(0, str(repo))
from finqa import load_segments  # noqa: E402

rows = [[s.year, s.title, s.text] for s in load_segments(repo / "data")]
out = Path(__file__).resolve().parent.parent / "assets" / "finqa.json"
out.write_text(json.dumps(rows, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
print(len(rows), "passages,", out.stat().st_size // 1024, "KB")
