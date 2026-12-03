"""Extract licensed public benchmark aggregates; no prompts or responses are redistributed."""
import argparse
import ast
import csv
import hashlib
import io
import json
import math
from pathlib import Path
from urllib.request import urlopen

ROOT = Path(__file__).resolve().parents[1]
SOURCE = (
    "https://raw.githubusercontent.com/MichiganNLP/language-energy-divide/"
    "aea8e554f6db03bfbacd5580da9d7c2ef120d4d8/results/"
    "belebele_canonical_Qwen3-8B_0shot.csv"
)
SHA256 = "824c47bbc6a4f0f928daf4d101913ac0a7b77eced3beeabf82b6d3049ae3b5d7"


def ingest(raw: bytes) -> dict:
    if hashlib.sha256(raw).hexdigest() != SHA256:
        raise ValueError("Upstream CSV checksum does not match the pinned dataset")
    rows = []
    for item in csv.DictReader(io.StringIO(raw.decode("utf-8"), newline="")):
        evaluated, completed, strict, lenient = (
            int(item[key]) for key in (
                "num_evaluated", "completed", "num_correct_strict", "num_correct_lenient"
            )
        )
        devices = ast.literal_eval(item["whole_gpu_energy_J"])
        joules = float(devices["0"])
        if (
            set(devices) != {"0"} or not math.isfinite(joules) or joules <= 0
            or not 0 <= strict <= lenient <= evaluated or not evaluated == completed == 900
        ):
            raise ValueError("Unexpected meter or scoring record")
        rows.append({
            "id": item["language"], "name": item["language_name"],
            "attempts": evaluated, "strict": strict, "lenient": lenient, "joules": joules,
        })
    if len(rows) != 122 or len({row["id"] for row in rows}) != len(rows):
        raise ValueError("Expected 122 distinct language runs")
    return {"source": SOURCE, "source_sha256": SHA256, "rows": rows}


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--csv", type=Path, help="cached upstream CSV (same checksum check)")
    args = parser.parse_args()
    if args.csv:
        payload = args.csv.read_bytes()
    else:
        with urlopen(SOURCE, timeout=30) as response:
            payload = response.read(200_000)
    out = ROOT / "demo/data/belebele.json"
    out.write_text(json.dumps(ingest(payload), ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(out.relative_to(ROOT))
