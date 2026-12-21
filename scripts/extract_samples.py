"""Convert the sample plan workbooks into JSON the app and tests read.

Usage: python scripts/extract_samples.py <Sample_Plans folder>
Writes data/plans/<ID>.json (plan facts, design, census, design review)
and data/answer-key.json (expected results from 00_Overview_and_Answer_Key.xlsx).
All sample data is synthetic.
"""
import datetime as dt
import json
import os
import sys

import openpyxl

SRC = sys.argv[1]
OUT = os.path.join(os.path.dirname(__file__), "..", "data")

# Facts the generator used that are not columns in the census.
FLAGS = {
    "R1": dict(safeHarbor=False), "R2": dict(safeHarbor=False),
    "R3": dict(safeHarbor=True, matchExempt=True),
    "R4": dict(safeHarbor=True, crossTested=True), "R5": dict(safeHarbor=False),
    "H1": dict(selfInsured=False), "H2": dict(selfInsured=True), "H3": dict(selfInsured=False),
    "H4": dict(selfInsured=False), "H5": dict(selfInsured=True),
}


def clean(v):
    if isinstance(v, (dt.datetime, dt.date)):
        return v.strftime("%Y-%m-%d")
    return v


def rows(ws):
    data = list(ws.iter_rows(values_only=True))
    head = [h for h in data[0] if h is not None]
    return [dict(zip(head, map(clean, r))) for r in data[1:] if r and r[0] is not None]


def main():
    os.makedirs(os.path.join(OUT, "plans"), exist_ok=True)
    key = openpyxl.load_workbook(os.path.join(SRC, "00_Overview_and_Answer_Key.xlsx"), data_only=True)
    index = {r["Plan_ID"]: r for r in rows(key["Plan_Index"])}
    answers = [
        dict(planId=r["Plan_ID"], test=r["Test"], metric=r["HCE_or_Metric"], nhce=r["NHCE"], limit=r["Limit"], result=r["Result"])
        for r in rows(key["Expected_Results_All"])
    ]
    with open(os.path.join(OUT, "answer-key.json"), "w") as f:
        json.dump(answers, f, indent=1)

    for folder, kind in (("Retirement_Plans", "retirement"), ("Healthcare_Plans", "health")):
        for name in sorted(os.listdir(os.path.join(SRC, folder))):
            if not name.endswith(".xlsx"):
                continue
            pid = name.split("_")[0]
            wb = openpyxl.load_workbook(os.path.join(SRC, folder, name), data_only=True)
            readme = {r["Item"]: r["Detail"] for r in rows(wb["README"])}
            plan = dict(
                id=pid, name=readme["Plan"], kind=kind, planYear=2026,
                employer=readme.get("Employer (fictitious)"), type=readme["Type"],
                design=index[pid]["Design"], **FLAGS[pid],
                provisions=rows(wb["Plan_Design"]),
                designReview=rows(wb["Design_Review"]) if "Design_Review" in wb.sheetnames else [],
                census=rows(wb["Census"]),
                source="sample",
            )
            with open(os.path.join(OUT, "plans", pid + ".json"), "w") as f:
                json.dump(plan, f, separators=(",", ":"))
            print(pid, len(plan["census"]), "employees")


if __name__ == "__main__":
    main()
