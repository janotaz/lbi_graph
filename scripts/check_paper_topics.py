#!/usr/bin/env python3
"""Validate paper_topics.csv against lbi_graph.csv and taxonomy.js; print coverage.

Usage: python3 scripts/check_paper_topics.py   (run from the repo root)
"""
import csv
import collections
import json
import sys

src = open("taxonomy.js", encoding="utf-8").read()
tax = json.loads(src[src.index("{"): src.rindex("}") + 1])
subareas = {s["code"] for a in tax["areas"] for s in a["children"]}

papers = {r["PMID"] for r in csv.DictReader(open("lbi_graph.csv", encoding="utf-8"))}
rows = list(csv.DictReader(open("paper_topics.csv", encoding="utf-8")))

errors = []
seen = collections.Counter(r["PMID"] for r in rows)
errors += [f"duplicate PMID {p}" for p, n in seen.items() if n > 1]
errors += [f"PMID {p} not in lbi_graph.csv" for p in seen if p not in papers]
errors += [f"PMID {p} missing from paper_topics.csv" for p in papers - seen.keys()]

per_code = collections.Counter()
unassigned = 0
for r in rows:
    codes = [c for c in r["topics"].split(";") if c]
    if not codes:
        unassigned += 1
        if r["confidence"]:
            errors.append(f"PMID {r['PMID']}: confidence set without topics")
        continue
    if r["confidence"] not in ("high", "low"):
        errors.append(f"PMID {r['PMID']}: confidence must be high or low")
    for c in codes:
        if c not in subareas:
            errors.append(f"PMID {r['PMID']}: unknown sub-area {c}")
        per_code[c] += 1

if errors:
    sys.exit("\n".join(errors))
low = sum(r["confidence"] == "low" for r in rows)
print(f"{len(rows)} papers, {unassigned} unassigned, {low} low-confidence")
for c in sorted(subareas):
    print(f"  {c}: {per_code[c]}")
