"""Assess an exported XFAIR portal package and write an importable result."""

import argparse
import base64
import binascii
import hashlib
import json
from datetime import datetime, timezone
from pathlib import Path

import yaml
from openai import APIConnectionError, APIStatusError

from components.check_evidence import check_evidence_text
from components.decide import approved_crosswalk, decide
from components.load_sources import load_passages
from components.verify_quotes import normalize, verify_quotes

ROOT = Path(__file__).resolve().parents[1]
LEVELS = ["recommend", "act_with_approval", "act_alone"]
IMPACTS = {"none", "single_asset", "single_site", "many_customers"}
STATUSES = {"received", "missing", "outdated", "stale", "conflict", "applicability"}
TEXT_SUFFIXES = {".txt", ".md", ".csv", ".json", ".log"}
MAX_PACKAGE_BYTES = 64 * 1024 * 1024


def sha256(content: bytes) -> str:
    return hashlib.sha256(content).hexdigest()


def required_text(value: object, label: str) -> str:
    if not isinstance(value, str) or not value.strip():
        raise ValueError(f"{label} must be non-empty text.")
    return value


def read_evidence(package: dict, controls: set[str]) -> list[dict]:
    evidence = []
    ids = set()
    for item in package["evidence"]:
        identifier = required_text(item["id"], "Evidence ID")
        if identifier in ids or item["control"] not in controls | {"all"}:
            raise ValueError("Evidence IDs must be unique and their controls must be recognized.")
        ids.add(identifier)
        name = required_text(item["name"], "Evidence name")
        for field in ("source", "version", "locator"):
            required_text(item[field], f"{identifier} {field}")
        excerpt = item["excerpt"]
        if not isinstance(excerpt, str):
            raise ValueError(f"{identifier} excerpt must be text.")
        contents = item["originalBase64"]
        original = base64.b64decode(contents, validate=True) if contents is not None else excerpt.encode("utf-8")
        if sha256(original) != item["sha256"]:
            raise ValueError(f"{identifier} content does not match its SHA-256 hash.")
        source_type = "provided_excerpt"
        if contents is not None and Path(name).suffix.lower() in TEXT_SUFFIXES:
            try:
                decoded = original.decode("utf-8-sig")
            except UnicodeDecodeError as error:
                raise ValueError(f"{identifier} must be valid UTF-8 for automated checking.") from error
            if decoded != excerpt:
                raise ValueError(f"{identifier} excerpt does not match the original text file.")
            source_type = "original_text"
        evidence.append({
            "id": identifier, "control": item["control"], "text": excerpt,
            "source_type": source_type,
        })
    return evidence


def assess_package(raw_package: bytes) -> dict:
    package = json.loads(raw_package)
    if package["schema"] != "xfair-assessment-package-v1":
        raise ValueError("Unsupported portal package format.")
    charter = package["charter"]
    action_id = required_text(charter["id"], "Charter ID")
    scope = required_text(charter["scope"], "Action scope")
    required_text(charter["name"], "Action name")
    required_text(charter["confirmedBy"], "Charter confirmer")
    if type(charter["version"]) is not int or charter["version"] < 1:
        raise ValueError("Charter version must be a positive integer.")
    if charter["wanted"] not in LEVELS or charter["impact"] not in IMPACTS or charter["reversible"] not in {"yes", "no"}:
        raise ValueError("Invalid autonomy, impact, or reversibility in the charter.")

    controls = yaml.safe_load((ROOT / "config/controls.yaml").read_text(encoding="utf-8"))["controls"]
    control_ids = {control["id"] for control in controls}
    register = package["register"]
    if set(register) != control_ids:
        raise ValueError("The register must cover all configured controls.")
    evidence = read_evidence(package, control_ids)
    by_control = {
        identifier: [item for item in evidence if item["control"] in {identifier, "all"}]
        for identifier in control_ids
    }
    for identifier, entry in register.items():
        status = entry["status"]
        if status not in STATUSES:
            raise ValueError(f"Invalid evidence status for {identifier}.")
        if status == "received" and not by_control[identifier]:
            raise ValueError(f"{identifier} is marked attached and has no evidence.")
        if status != "received":
            required_text(entry["note"], f"{identifier} review note")

    model = check_evidence_text(action_id, "portal-evidence.json", evidence, scope=scope)
    verified = verify_quotes(
        model, "\n\n".join(item["text"] for item in evidence),
        evidence_by_control={key: [item["text"] for item in value] for key, value in by_control.items()},
    )
    follow_up = []
    for row in verified["findings"]:
        identifier = row["control_id"]
        status = register[identifier]["status"]
        row["quote_evidence"] = [
            {"text": quote, "evidence": [
                item["id"] for item in by_control[identifier] if normalize(quote) in normalize(item["text"])
            ]}
            for quote in row["quotes"]
        ]
        if status == "conflict":
            row["finding"] = "conflicting"
            row["verification_note"] = "The reviewer registered conflicting evidence."
        elif status != "received" and row["finding"] != "conflicting":
            row["finding"] = "missing"
            row["verification_note"] = f"The evidence register marks this control as {status}."
        elif row["finding"] == "met" and not any(
            item["source_type"] == "original_text" and item["id"] in quote["evidence"]
            for item in by_control[identifier] for quote in row["quote_evidence"]
        ):
            row["finding"] = "missing"
            row["verification_note"] = "A reviewer must check transcribed excerpts against their originals."
        if row["finding"] != "met":
            follow_up.append(identifier)

    links = approved_crosswalk(ROOT / "crosswalk/crosswalk.csv")
    rules_path = ROOT / "config/rules.yaml"
    rules_bytes = rules_path.read_bytes()
    decision = decide(verified, yaml.safe_load(rules_bytes), {
        "actions": [{
            "id": action_id, "wanted_autonomy": charter["wanted"],
            "reversible": charter["reversible"] == "yes", "blast_radius": charter["impact"],
        }],
        "autonomy_levels": LEVELS,
    }, links)
    passages = load_passages(ROOT / "sources/passages.jsonl")
    grounded = {}
    for identifier, entries in links.items():
        grounded[identifier] = [
            {
                **entry,
                "sources": [
                    {key: passages[pid][key] for key in ("passage_id", "reference", "official_url", "text")}
                    for column in ("ai_duty_passages", "ai_duty_indirect_passages", "cyber_control_passages")
                    for pid in map(str.strip, entry[column].split(";")) if pid
                ],
            }
            for entry in entries
        ]
    return {
        "schema": "xfair-assessment-result-v1",
        "package_id": package["id"], "package_sha256": sha256(raw_package),
        "charter_id": action_id, "charter_version": charter["version"],
        "evidence_ids": [item["id"] for item in evidence],
        "assessed_at": datetime.now(timezone.utc).isoformat(),
        "rules_sha256": sha256(rules_bytes),
        "model": model, "verified": verified, "decision": decision,
        "follow_up_controls": sorted(follow_up), "crosswalk": grounded,
    }


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("package", type=Path)
    parser.add_argument("--output", type=Path, required=True)
    args = parser.parse_args()
    try:
        if args.output.exists():
            raise ValueError("Choose a new output filename.")
        if args.package.stat().st_size > MAX_PACKAGE_BYTES:
            raise ValueError("The package exceeds 64 MB.")
        result = assess_package(args.package.read_bytes())
        with args.output.open("x", encoding="utf-8") as output:
            print(json.dumps(result, ensure_ascii=False, indent=2), file=output)
    except APIStatusError as error:
        parser.exit(1, f"OpenAI request failed (HTTP {error.status_code}).\n")
    except APIConnectionError:
        parser.exit(1, "Could not connect to OpenAI.\n")
    except (OSError, RuntimeError, ValueError, KeyError, TypeError, binascii.Error) as error:
        parser.exit(1, f"Assessment could not finish: {error}\n")
    print(f"Saved {args.output}: {result['decision']['granted_level']} / {result['decision']['status']}")


if __name__ == "__main__":
    main()
