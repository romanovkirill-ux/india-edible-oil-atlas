#!/usr/bin/env python3
"""Extract audited edible-oil cells from the unchanged official HCES A10S XLSX.

Usage: python normalize_hces.py --input-xlsx originalA10S.xlsx --out-dir DIR
Requires Python 3.10+ and openpyxl. No network access or model calibration.
"""
from __future__ import annotations

import argparse
import csv
import hashlib
import json
from collections import Counter
from pathlib import Path

import openpyxl

SOURCE_URL = "https://mospi.gov.in/sites/default/files/publication_reports/HCES-23-24/TableA10S-State.xlsx"
SOURCE_SHA256 = "e75eb08ab7c056a56a05e1ef379fba55b943e26b1432e89ab387b08f96053211"
REPORT_URL = "https://www.mospi.gov.in/sites/default/files/publication_reports/Final_Report_HCES_2023-24L.pdf"
SHEET = "Table A10S"
PERIOD = "2023-24 (August 2023-July 2024)"
# Keep both the published other-oils subtotal and its components. They must
# never be added together: 095 is the parent of 180 and 185.
CATEGORIES = [
    ("189", "edible_oil_total", "total", None),
    ("184", "refined_oils_group", "component", "189"),
    ("181", "mustard", "component", "189"),
    ("182", "groundnut", "component", "189"),
    ("183", "coconut", "component", "189"),
    ("188", "pds_unspecified_oil", "component", "189"),
    ("095", "other_oils_subtotal", "subtotal", "189"),
    ("180", "vanaspati_margarine", "component", "095"),
    ("185", "other_oils_component", "component", "095"),
    ("075", "free_unspecified_oil", "component", "189"),
]


def numeric(value):
    if isinstance(value, (int, float)) and not isinstance(value, bool):
        return value, "published_numeric"
    if value == "##":
        return None, "not_collected_source_marker"
    if value == "-":
        return None, "not_estimated_source_marker"
    if value is None:
        return None, "missing_source_cell"
    raise ValueError(f"Unexpected source value: {value!r}")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    here = Path(__file__).resolve().parent
    parser.add_argument("--input-xlsx", "--source", dest="source", type=Path, required=True,
                        help="Unchanged official XLSX; its SHA256 is checked before extraction")
    parser.add_argument("--out-dir", "--output-dir", dest="output_dir", type=Path, default=here,
                        help="Directory for the rebuilt CSV, JSON, metadata and checksum")
    args = parser.parse_args()
    digest = hashlib.sha256(args.source.read_bytes()).hexdigest()
    if digest != SOURCE_SHA256:
        raise ValueError(f"Source changed: expected {SOURCE_SHA256}; got {digest}")
    workbook = openpyxl.load_workbook(args.source, read_only=True, data_only=True)
    sheet = workbook[SHEET]
    headers = {f"{letter}2": sheet[f"{letter}2"].value for letter in "ABCDEFGH"}
    headers.update({f"{letter}3": sheet[f"{letter}3"].value for letter in "GH"})
    if headers["E2"] != "Quantity per person per 30 days*":
        raise ValueError("Unexpected quantity header")

    wanted = {code for code, *_ in CATEGORIES}
    territories = []
    found = {}
    footnotes = {}
    for row_number, values in enumerate(sheet.iter_rows(values_only=True), 1):
        sector, territory = values[:2]
        if sector in ("Rural", "Urban") and isinstance(territory, str):
            if territory not in territories:
                territories.append(territory)
            code = str(values[2]).zfill(3)
            if code in wanted:
                key = (sector, territory, code)
                if key in found:
                    raise ValueError(f"Duplicate source observation: {key}")
                found[key] = (row_number, values)
        elif isinstance(sector, str) and sector.startswith(("Note:", "2.", "3.")):
            footnotes[f"A{row_number}"] = sector.rstrip()
    unit_cell = next(key for key, text in footnotes.items() if "Quantity is in Kgs" in text)

    records = []
    for territory in territories:
        for sector in ("Rural", "Urban"):
            for code, category, role, parent in CATEGORIES:
                item = found.get((sector, territory, code))
                row_number, values = item if item else (None, (None,) * 8)
                quantity, quantity_status = numeric(values[4])
                value, value_status = numeric(values[5])
                if item is None:
                    quantity_status = value_status = "not_listed_in_source"
                record = {
                    "survey_period": PERIOD,
                    "sector": sector,
                    "territory": territory.strip(),
                    "territory_source": territory,
                    "territory_scope": "national" if territory == "All-India" else "state_or_union_territory",
                    "item_code": code,
                    "category": category,
                    "aggregation_role": role,
                    "parent_item_code": parent,
                    "item_description_source": values[3],
                    "quantity_kg_per_person_30_days": quantity,
                    "expenditure_inr_per_person_30_days": value,
                    "estimated_reporting_households_hundreds": values[6],
                    "sample_reporting_households": values[7],
                    "observation_status": "published_row" if item else "not_listed_in_source",
                    "quantity_status": quantity_status,
                    "value_status": value_status,
                    "quantity_source_raw": values[4],
                    "value_source_raw": values[5],
                    "source_file": args.source.name,
                    "source_sheet": SHEET,
                    "source_row": row_number,
                    "source_sector_cell": f"A{row_number}" if item else None,
                    "source_territory_cell": f"B{row_number}" if item else None,
                    "source_item_code_cell": f"C{row_number}" if item else None,
                    "source_item_description_cell": f"D{row_number}" if item else None,
                    "source_quantity_cell": f"E{row_number}" if item else None,
                    "source_value_cell": f"F{row_number}" if item else None,
                    "source_estimated_reporting_households_cell": f"G{row_number}" if item else None,
                    "source_sample_reporting_households_cell": f"H{row_number}" if item else None,
                    "source_quantity_header_cell": "E2",
                    "source_quantity_header": headers["E2"],
                    "source_unit_note_cell": unit_cell,
                }
                records.append(record)

    if len(territories) != 37 or len(records) != 740:
        raise ValueError("Unexpected territory/category coverage")
    if any(record["observation_status"] != "published_row" for record in records if record["item_code"] == "189"):
        raise ValueError("Expected an official total for every territory-sector pair")

    metadata = {
        "dataset": "HCES 2023-24, official Table A10S, edible-oil extract",
        "original_filename": "TableA10S-State.xlsx",
        "source_file": args.source.name,
        "source_url": SOURCE_URL,
        "source_sha256": digest,
        "downloaded_on": "2026-12-13",
        "report_url": REPORT_URL,
        "table_link_location": "Appendix A, printed page AI, PDF page 150",
        "questionnaire_location": "FDQ Q6.6, Appendix D23, PDF page 195",
        "sampling_reference_url": "https://microdata.gov.in/NADA/index.php/catalog/237",
        "survey_period": PERIOD,
        "source_sheet": SHEET,
        "source_table_title_cell": "A1",
        "source_table_title": sheet["A1"].value,
        "source_headers_by_cell": headers,
        "source_footnotes_by_cell": footnotes,
        "quantity_unit": "kg per person per 30 days",
        "questionnaire_recall_days_for_edible_oil": 7,
        "value_unit": "INR per person per 30 days",
        "value_imputation_version": "A10S, without imputed value of free welfare items; raw quantity is retained where published",
        "territories_including_india": len(territories),
        "state_and_union_territory_count": len(territories) - 1,
        "sector_count": 2,
        "categories_per_territory_sector": len(CATEGORIES),
        "normalized_record_count": len(records),
        "published_oil_rows": len(found),
        "inserted_null_rows": len(records) - len(found),
        "source_territory_names": territories,
        "normalization": [
            "No geography merge or mapping to the atlas legacy geometry was performed.",
            "Only surrounding whitespace is removed in territory; territory_source preserves the original label, including Uttrakhand spelling.",
            "All-India is an official aggregate, not a thirty-seventh state.",
            "Absent item rows become JSON null / CSV NULL, not zero; absence is not interpreted as zero consumption.",
            "Published numeric zeros are preserved; quantity precision is the source rounding, not a proof of exact zero.",
            "Source ## and - markers are preserved in raw fields, with normalized numeric values null and explicit statuses.",
            "095 is the subtotal of 180 and 185. Do not add a subtotal to its own components or sum 189 with component items.",
            "184 groups sunflower, soyabean, palm and other refined oils. It is not a sunflower estimate.",
            "188 and 075 classify distribution channels without a separate botanical oil type.",
            "No rural/urban weighting, annualization, population multiplication or extrapolation to 2025 is performed.",
        ],
    }
    args.output_dir.mkdir(parents=True, exist_ok=True)
    json_path = args.output_dir / "hces-2023-24-edible-oils.json"
    json_path.write_text(json.dumps({"metadata": metadata, "records": records}, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    csv_path = args.output_dir / "hces-2023-24-edible-oils.csv"
    with csv_path.open("w", encoding="utf-8", newline="") as handle:
        writer = csv.DictWriter(handle, fieldnames=list(records[0]))
        writer.writeheader()
        writer.writerows({key: "NULL" if value is None else value for key, value in record.items()} for record in records)
    (args.output_dir / "source-metadata.json").write_text(json.dumps(metadata, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    (args.output_dir / "originalA10S.sha256").write_text(f"{digest}  {args.source.name}\n", encoding="utf-8")
    print(json.dumps({"records": len(records), "published_rows": len(found), "null_rows": len(records) - len(found), "quantity_status_counts": Counter(record["quantity_status"] for record in records), "source_sha256": digest}, ensure_ascii=False))


if __name__ == "__main__":
    main()
