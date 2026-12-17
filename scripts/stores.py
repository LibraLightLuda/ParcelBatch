"""Extract convenience stores from https://www.data.go.kr/data/15083033/fileData.do"""
import csv
import json
import re
import sys
import zipfile
from collections import Counter
from pathlib import Path


def extract(archive):
    for path in archive.namelist():
        if not path.lower().endswith(".csv"):
            continue
        with archive.open(path) as f:
            header = next(csv.reader([next(f).decode("utf-8-sig")]))
            fields = [header.index(k) for k in ("상권업종소분류코드", "상호명", "지점명", "도로명주소", "법정동명")]
            for raw in f:
                if b"G20405" not in raw:
                    continue
                record = next(csv.reader([raw.decode("utf-8")]))
                code, shop, branch, address, dong = [record[i] for i in fields]
                if code != "G20405" or not address:
                    continue
                name = re.sub(r"\s+", "", shop + branch)
                match = re.match(r"^(씨유(?:CU)?|CU(?:씨유)?|지에스(?:GS)?(?:25|이십오)?|GS(?:25)?)(?:편의점)?", name, re.I)
                if not match:
                    continue
                brand = "CU" if match[1].upper().startswith(("씨유", "CU")) else "GS25"
                name = re.sub(r"\([^)]*(?:자활센터|시니어클럽)[^)]*\)|\(\)", "", name[match.end():])
                name = re.sub(r"^(?:GS25|지에스25|씨유|CU)", "", name, flags=re.I)
                name = re.sub(r"^[(]([^()]+)[)]$", r"\1", name)
                if len(name) < 2 or name in ("리테일", "편의점", "직영점", "본사", "25") or re.search(r"\d{7}|[<>@]", name):
                    continue
                yield brand, name, address, dong


with zipfile.ZipFile(sys.argv[1]) as archive:
    stores = sorted(set(extract(archive)))
print(Counter(item[0] for item in stores))
if len(stores) < 30000:
    raise ValueError("Check coverage before publishing")
Path("public/stores.json").write_text(json.dumps(stores, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
