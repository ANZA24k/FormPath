"""Deterministic tests + explicit in-memory SDK double. Not a GenVM integration test."""
import copy
import hashlib
import importlib.util
import json
import pathlib
import sys
import types
import unittest

ROOT = pathlib.Path(__file__).resolve().parents[1]

class Return:
    def __init__(self, value):
        self.calldata = value

class Runtime:
    response = None
    answers = []
    calls = 0
    independent_override = None

runtime = Runtime()
def exec_prompt(prompt):
    runtime.calls += 1
    if runtime.answers:
        return runtime.answers.pop(0)
    return json.dumps({"mapping": "MATCH", "coverage": "COMPLETE",
        "quote": "An email contact is required for every eligible registration.",
        "reason": "The model faithfully translates the complete scoped policy."})

def run_nondet(leader, validator):
    proposed = leader()
    if runtime.independent_override is not None:
        proposed = runtime.independent_override
    if not validator(Return(proposed)):
        raise ValueError("Consensus disagreement")
    return proposed

gl = types.SimpleNamespace(
    Contract=object,
    public=types.SimpleNamespace(write=lambda fn: fn, view=lambda fn: fn),
    message=types.SimpleNamespace(sender_address="0x" + "1" * 40),
    vm=types.SimpleNamespace(Return=Return, run_nondet_unsafe=run_nondet),
    eq_principle=types.SimpleNamespace(strict_eq=lambda fn: fn()),
    nondet=types.SimpleNamespace(
        exec_prompt=exec_prompt,
        web=types.SimpleNamespace(get=lambda url: runtime.response)))
stub = types.ModuleType("genlayer")
stub.gl, stub.TreeMap, stub.u256 = gl, dict, int
stub.__all__ = ["gl", "TreeMap", "u256"]
sys.modules["genlayer"] = stub
spec = importlib.util.spec_from_file_location("contract", ROOT / "contracts/form_path.py")
c = importlib.util.module_from_spec(spec)
spec.loader.exec_module(c)

def fixture(name="compliant"):
    return json.loads((ROOT / ("fixtures/" + name + ".json")).read_text())

URL = "https://raw.githubusercontent.com/ANZA24k/FormPath/" + "a" * 40 + "/fixtures/compliant.json"

class ContractTests(unittest.TestCase):
    def setUp(self):
        gl.message.sender_address = "0x" + "1" * 40
        runtime.answers, runtime.calls, runtime.independent_override = [], 0, None
        self.contract = c.FormPath.__new__(c.FormPath)
        self.contract.cases, self.contract.receipts = {}, {}
        self.contract.__init__()
        self.raw = (ROOT / "fixtures/compliant.json").read_bytes()
        self.sha = hashlib.sha256(self.raw).hexdigest()
        runtime.response = types.SimpleNamespace(body=self.raw, status_code=200)

    def submitted(self):
        self.contract.create_review("review-one", "Workshop", URL, self.sha, len(self.raw))
        self.contract.lock_review("review-one")
        self.contract.submit_evidence("review-one")

    def test_exhaustive_compliant(self):
        result = c.analyze(fixture())
        self.assertEqual(result["states"], 6)
        self.assertEqual(result["finding_count"], 0)
        self.assertEqual(result["outcomes"], {"ACCEPT": 2, "REJECT": 4, "CYCLE": 0})
        self.assertTrue(all(x["passed"] for x in result["scenarios"]))

    def test_exclusion(self):
        result = c.analyze(fixture("inconsistent"))
        self.assertIn("UNJUSTIFIED_EXCLUSION", [f["code"] for f in result["findings"]])

    def test_hidden_required(self):
        result = c.analyze(fixture("hidden-required"))
        self.assertIn("HIDDEN_REQUIRED_FIELD", [f["code"] for f in result["findings"]])

    def test_missing_required_condition(self):
        b = fixture()
        b["fields"][1]["required"] = []
        self.assertIn("REQUIRED_FIELD_MISMATCH", [f["code"] for f in c.analyze(b)["findings"]])

    def test_cycle_is_recorded(self):
        b = fixture()
        b["nodes"][0]["yes"] = "adult-check"
        self.assertEqual(c.analyze(b)["outcomes"]["CYCLE"], 2)

    def test_unreachable_node(self):
        b = fixture()
        b["nodes"].append({"id": "unused", "condition": [[]], "yes": "ACCEPT", "no": "REJECT"})
        self.assertIn("UNREACHABLE_NODE", [f["code"] for f in c.analyze(b)["findings"]])

    def test_dangling_node_rejected(self):
        b = fixture()
        b["nodes"][0]["yes"] = "missing"
        with self.assertRaises(ValueError):
            c.analyze(b)

    def test_duplicate_fields_rejected(self):
        b = fixture()
        b["fields"].append(copy.deepcopy(b["fields"][0]))
        with self.assertRaises(ValueError):
            c.validate(b)

    def test_missing_domain_state_required(self):
        b = fixture()
        b["fields"][0]["values"].remove("__MISSING__")
        with self.assertRaises(ValueError):
            c.validate(b)

    def test_numeric_values_rejected(self):
        b = fixture()
        b["fields"][0]["values"][0] = 1
        with self.assertRaises(ValueError):
            c.validate(b)

    def test_expression_unknown_value(self):
        b = fixture()
        b["nodes"][0]["condition"][0][0]["equals"] = "possibly"
        with self.assertRaises(ValueError):
            c.validate(b)

    def test_state_space_cap(self):
        b = fixture()
        for i in range(7):
            b["fields"].append({"id": "field"+str(i), "values": ["yes", "__MISSING__"], "required": [], "visible": [[]]})
        with self.assertRaises(ValueError):
            c.validate(b)

    def test_policy_quotation_grounding(self):
        b = fixture()
        b["policy"]["eligibility"][0]["quote"] = "This is not in the published policy"
        with self.assertRaises(ValueError):
            c.validate(b)

    def test_duplicate_json_keys(self):
        with self.assertRaises(ValueError):
            c.parse('{"a": 1, "a": 2}')

    def test_unknown_schema_key(self):
        b = fixture()
        b["eval"] = "run this"
        with self.assertRaises(ValueError):
            c.validate(b)

    def test_source_url_allowlist(self):
        bad = [URL.replace("raw.githubusercontent.com", "localhost"), URL.replace("a"*40, "main"),
               URL+"?token=x", URL.replace("https:", "http:"), URL.replace("/fixtures/", "/../")]
        for url in bad:
            with self.assertRaises(ValueError):
                c.source_valid(url, self.sha, len(self.raw))

    def test_byte_length_and_hash(self):
        self.contract.create_review("review-one", "Workshop", URL, self.sha, len(self.raw)+1)
        self.contract.lock_review("review-one")
        with self.assertRaises(ValueError):
            self.contract.submit_evidence("review-one")
        self.assertEqual(self.contract._case("review-one")["phase"], "LOCKED")

    def test_hash_tampering(self):
        self.contract.create_review("review-one", "Workshop", URL, "0"*64, len(self.raw))
        self.contract.lock_review("review-one")
        with self.assertRaises(ValueError):
            self.contract.submit_evidence("review-one")

    def test_owner_only_lock(self):
        self.contract.create_review("review-one", "Workshop", URL, self.sha, len(self.raw))
        gl.message.sender_address = "0x" + "2"*40
        with self.assertRaises(ValueError):
            self.contract.lock_review("review-one")

    def test_no_id_overwrite(self):
        self.submitted()
        with self.assertRaises(ValueError):
            self.contract.create_review("review-one", "Replacement", URL, self.sha, len(self.raw))

    def test_full_lifecycle_independent_review(self):
        self.submitted()
        self.contract.review("review-one")
        self.assertEqual(runtime.calls, 2, "Leader and validator must each execute the task")
        self.assertEqual(self.contract._case("review-one")["verdict"], "COMPLIANT")
        self.contract.challenge("review-one", "Please recheck the complete contact requirement.", "The contact field must remain visible.")
        self.assertEqual(self.contract._case("review-one")["verdict"], "INCONCLUSIVE")
        self.contract.adjudicate("review-one")
        r = self.contract._case("review-one")
        self.assertEqual(r["phase"], "ADJUDICATED")
        self.assertEqual(runtime.calls, 4)
        previous = "0"*64
        for i in range(r["receipt_count"]):
            receipt = json.loads(self.contract.get_receipt("review-one", i))
            self.assertEqual(receipt["previous"], previous)
            own = receipt.pop("hash")
            self.assertEqual(c.digest(receipt), own)
            previous = own
        self.assertEqual(previous, r["head"])

    def test_validator_rejects_substantive_disagreement(self):
        self.submitted()
        raw = {"mapping": "UNCLEAR", "coverage": "UNCLEAR", "quote": "The contact field must remain visible.", "reason": "The scope of this model needs additional clarification."}
        runtime.answers = [json.dumps(raw), exec_prompt("")]
        before = self.contract.cases["review-one"]
        with self.assertRaises(ValueError):
            self.contract.review("review-one")
        self.assertEqual(self.contract.cases["review-one"], before)

    def test_invalid_ai_quote_rejected(self):
        self.submitted()
        runtime.answers = [json.dumps({"mapping":"MATCH", "coverage":"COMPLETE", "quote":"Fabricated policy quote", "reason":"Unsupported model generated explanation."})]
        with self.assertRaises(ValueError):
            self.contract.review("review-one")

    def test_incomplete_mapping_is_never_compliant(self):
        d = c.analyze(fixture())
        self.assertEqual(c.verdict(d, {"mapping":"MATCH","coverage":"INCOMPLETE"}), "INCONCLUSIVE")
        self.assertEqual(c.verdict(d, {"mapping":"UNCLEAR","coverage":"COMPLETE"}), "INCONCLUSIVE")

    def test_mismatch_and_deterministic_findings(self):
        self.assertEqual(c.verdict(c.analyze(fixture()), {"mapping":"MISMATCH","coverage":"COMPLETE"}), "INCONSISTENT")
        self.assertEqual(c.verdict(c.analyze(fixture("hidden-required")), {"mapping":"MATCH","coverage":"COMPLETE"}), "INCONSISTENT")

    def test_challenge_ungrounded_quote(self):
        self.submitted()
        self.contract.review("review-one")
        with self.assertRaises(ValueError):
            self.contract.challenge("review-one", "A reasonable explanation with enough characters.", "Unpublished requirement")

    def test_challenge_once(self):
        self.submitted()
        self.contract.review("review-one")
        self.contract.challenge("review-one", "Recheck the contact requirement and its wording.", "The contact field must remain visible.")
        self.contract.adjudicate("review-one")
        with self.assertRaises(ValueError):
            self.contract.challenge("review-one", "Second challenge is not allowed for this case.", "The contact field must remain visible.")

    def test_lock_replay_and_receipt_bounds(self):
        self.submitted()
        with self.assertRaises(ValueError):
            self.contract.lock_review("review-one")
        with self.assertRaises(ValueError):
            self.contract.get_receipt("review-one", 99)

if __name__ == "__main__":
    unittest.main()
