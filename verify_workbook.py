"""Independently compare the saved workbook to its two TSV inputs. Standard library."""
import csv
from pathlib import Path
import sys
from xml.etree import ElementTree as ET
from zipfile import ZipFile

base = Path(sys.argv[1] if len(sys.argv) > 1 else "sample")
main = "{http://schemas.openxmlformats.org/spreadsheetml/2006/main}"
rel = "{http://schemas.openxmlformats.org/officeDocument/2006/relationships}id"


def require(test, message):
    if not test:
        raise ValueError(message)


def cell_text(cell):
    require(cell.find(main + 'f') is None, "Unexpected formula")
    if cell.get("t") == "inlineStr":
        return "".join(t.text or "" for t in cell.iter(main + "t"))
    require(cell.get("t") in (None, "n"), "Unexpected cell type")
    return cell.findtext(main + "v", "")


def verify():
    with ZipFile(base / "review.xlsx") as z:
        require(sum(f.file_size for f in z.infolist()) < 25_000_000, "Unexpected file size")
        require(z.testzip() is None, "ZIP check failed")
        require(not any(n.endswith("vbaProject.bin") or "externalLinks/" in n for n in z.namelist()), "Unexpected part")
        tabs = ET.fromstring(z.read("xl/workbook.xml")).find(main + "sheets")
        references = {r.get("Id"): r.get("Target") for r in ET.fromstring(z.read("xl/_rels/workbook.xml.rels"))}
        require([tab.get("name") for tab in tabs] == ["Queue", "Source"], "Wrong sheets")
        for tab, file in zip(tabs, ["ledger.tsv", "evidence.tsv"]):
            target = references[tab.get(rel)]
            target = target.lstrip("/") if target.startswith("/") else "xl/" + target
            xml = ET.fromstring(z.read(target))
            with (base / file).open(encoding="utf-8", newline="") as inp:
                want = list(csv.reader(inp, delimiter="\t"))
            sheet = xml.find(main + "sheetData")
            require(len(sheet) == len(want), "Row count differs")
            for idx, (row, expected) in enumerate(zip(sheet, want), start=1):
                require(len(row) == len(expected), f"Wrong columns on row {idx}")
                for col, cell in enumerate(row):
                    ref = f"{chr(65 + col)}{idx}"
                    require(cell.get("r") == ref and cell_text(cell) == expected[col], f"Mismatch at {file} {ref}")
            require(xml.find(main + "autoFilter") is not None, "Missing filter")
            print(f"{tab.get('name')} matches {file} at all {sum(map(len, want))} cells including headers.")


if __name__ == "__main__":
    verify()
