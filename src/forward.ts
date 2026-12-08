/**
 * docketclock core: a forwarding client for the hosted
 * MCP server at https://federalcourtdeadlines.com/api/mcp.
 *
 * No data of the upstream service lives on this machine.
 * tools/list is answered from the literal definitions
 * below, which reproduce a live capture of the upstream
 * server word for word (name, title where captured,
 * description and inputSchema exactly as captured). A
 * tools/call travels upstream over a streamable-HTTP
 * JSON-RPC session: an initialize POST, a
 * notifications/initialized POST, then the tools/call
 * POST, carrying the Mcp-Session-Id response header on
 * later requests when the upstream issues one. The
 * session opens lazily on the first forwarded call and
 * is reused for the client's lifetime.
 *
 * The endpoint is pinned to https://federalcourtdeadlines.com/api/mcp
 * and may be replaced with the DOCKETCLOCK_MCP_URL
 * environment variable (that override is a labelled
 * reconstruction). The registry record declares NO
 * headers on the remote: no auth header is ever sent,
 * under any environment.
 *
 * A successful upstream result is returned exactly as
 * received, isError flag and extra fields included.
 * Failures — an upstream JSON-RPC error, a non-2xx
 * status, a body that cannot be parsed, or a fetch
 * that throws or times out — become an isError result
 * whose text begins with `docketclock error:` (that
 * rendering is a labelled reconstruction). Replies may
 * be plain JSON or SSE (`data:` lines); the JSON-RPC
 * message whose id matches the request wins.
 */
import type {
  FetchFn,
  FetchResponseLike,
  ForwardDeps,
  ToolArgs,
  ToolDef,
  ToolResult,
} from "./types.js";

export const VERSION = "0.1.0";

export const DEFAULT_ENDPOINT_URL = "https://federalcourtdeadlines.com/api/mcp";

export const DEFAULT_TIMEOUT_MS = 30000;

export const PROTOCOL_VERSION = "2025-03-26";

/* ------------------------------------------------------------------ */
/* Tool definitions (tools/list literals, verbatim from the live       */
/* capture in harness/fixtures/federalcourtdeadlines-tools.json;        */
/* generated programmatically by parsing and re-serialising the        */
/* fixture JSON, never retyped)                                        */
/* ------------------------------------------------------------------ */

export const TOOL_DEFS: ToolDef[] = [
  {
    "description": "Compute one federal civil deadline under the Federal Rules of Civil Procedure, FRAP 4 or 28 U.S.C. 1446 and 1447, from the date of the event the rule counts from. Counts under FRCP 6(a) (FRAP 26(a) for an appeal), rolls off weekends and legal holidays in the direction the rule requires, and adds 3 days under Rule 6(d) or FRAP 26(c) only when that rule reaches the period and the method of service calls for it. Returns the due date under the prevailing reading and, when the readings differ, the earliest date (safe for a party computing its own deadline) and the latest date (the floor for arguing someone else was late), with every open question, the rule text, the authority and the countersign status. A deadline a district court's own local rules set is returned by federal_local_deadline.",
    "inputSchema": {
      "type": "object",
      "properties": {
        "rule": {
          "type": "string",
          "enum": [
            "fed-frcp-4m",
            "fed-frcp-4d1F",
            "fed-frcp-12a1Ai",
            "fed-frcp-12a1Aii",
            "fed-frcp-12a2",
            "fed-frcp-12a3",
            "fed-frcp-12a4A",
            "fed-frcp-12a4B",
            "fed-frcp-15a1A",
            "fed-frcp-15a1B",
            "fed-frcp-15a3",
            "fed-frcp-38b1",
            "fed-frcp-16b2",
            "fed-frcp-26f1",
            "fed-frcp-26a1C",
            "fed-frcp-26a1D",
            "fed-frcp-26a2Di",
            "fed-frcp-26a2Dii",
            "fed-frcp-26a3B-disclosures",
            "fed-frcp-26a3B-objections",
            "fed-frcp-33b2",
            "fed-frcp-34b2A-served",
            "fed-frcp-34b2A-early",
            "fed-frcp-36a3",
            "fed-frcp-45d2B",
            "fed-frcp-56b",
            "fed-frcp-72a",
            "fed-frcp-72b2-objections",
            "fed-frcp-72b2-response",
            "fed-frcp-50b",
            "fed-frcp-50d",
            "fed-frcp-52b",
            "fed-frcp-59b",
            "fed-frcp-59c",
            "fed-frcp-59d",
            "fed-frcp-59e",
            "fed-frcp-54d2Bi",
            "fed-frcp-60c1",
            "fed-frcp-62a",
            "fed-frap-4a1A",
            "fed-frap-4a1B",
            "fed-frap-4a3",
            "fed-frap-4a4",
            "fed-frap-4a5",
            "fed-frap-4a6",
            "fed-usc-1446b1",
            "fed-usc-1446b2BC",
            "fed-usc-1446b3",
            "fed-usc-1446c1",
            "fed-usc-1447c",
            "fed-frcp-81c2",
            "fed-frcp-6c1",
            "fed-frcp-6c2"
          ],
          "description": "The rule row to compute. Each id names the rule and subdivision: fed-frcp-4m (FRCP 4(m), after the complaint is filed); fed-frcp-4d1F (FRCP 4(d)(1)(F), after the request was sent); fed-frcp-12a1Ai (FRCP 12(a)(1)(A)(i), after being served with the summons and complaint); fed-frcp-12a1Aii (FRCP 12(a)(1)(A)(ii), after the request for a waiver was sent); fed-frcp-12a2 (FRCP 12(a)(2), after service on the United States attorney); fed-frcp-12a3 (FRCP 12(a)(3), after service on the officer or employee or service on the United States attorney, whichever is later); fed-frcp-12a4A (FRCP 12(a)(4)(A), after notice of the court's action); fed-frcp-12a4B (FRCP 12(a)(4)(B), after the more definite statement is served); fed-frcp-15a1A (FRCP 15(a)(1)(A), after serving it); fed-frcp-15a1B (FRCP 15(a)(1)(B), after service of a responsive pleading or 21 days after service of a motion under Rule 12(b), (e), or (f), whichever is earlier); fed-frcp-15a3 (FRCP 15(a)(3), after service of the amended pleading); fed-frcp-38b1 (FRCP 38(b)(1), after the last pleading directed to the issue is served); fed-frcp-16b2 (FRCP 16(b)(2), the earlier of 90 days after any defendant has been served with the complaint or 60 days after any defendant has appeared); fed-frcp-26f1 (FRCP 26(f)(1), at least 21 days before a scheduling conference is to be held or a scheduling order is due under Rule 16(b)); fed-frcp-26a1C (FRCP 26(a)(1)(C), after the parties' Rule 26(f) conference); fed-frcp-26a1D (FRCP 26(a)(1)(D), after being served or joined); fed-frcp-26a2Di (FRCP 26(a)(2)(D)(i), at least 90 days before the date set for trial or for the case to be ready for trial); fed-frcp-26a2Dii (FRCP 26(a)(2)(D)(ii), after the other party's disclosure); fed-frcp-26a3B-disclosures (FRCP 26(a)(3)(B), at least 30 days before trial); fed-frcp-26a3B-objections (FRCP 26(a)(3)(B), Within 14 days after they are made); fed-frcp-33b2 (FRCP 33(b)(2), after being served with the interrogatories); fed-frcp-34b2A-served (FRCP 34(b)(2)(A), after being served); fed-frcp-34b2A-early (FRCP 34(b)(2)(A), after the parties' first Rule 26(f) conference); fed-frcp-36a3 (FRCP 36(a)(3), within 30 days after being served); fed-frcp-45d2B (FRCP 45(d)(2)(B), 14 days after the subpoena is served); fed-frcp-56b (FRCP 56(b), until 30 days after the close of all discovery); fed-frcp-72a (FRCP 72(a), after being served with a copy); fed-frcp-72b2-objections (FRCP 72(b)(2), after being served with a copy of the recommended disposition); fed-frcp-72b2-response (FRCP 72(b)(2), after being served with a copy); fed-frcp-50b (FRCP 50(b), after the entry of judgment); fed-frcp-50d (FRCP 50(d), after the entry of the judgment); fed-frcp-52b (FRCP 52(b), after the entry of judgment); fed-frcp-59b (FRCP 59(b), after the entry of judgment); fed-frcp-59c (FRCP 59(c), after being served); fed-frcp-59d (FRCP 59(d), after the entry of judgment); fed-frcp-59e (FRCP 59(e), after the entry of the judgment); fed-frcp-54d2Bi (FRCP 54(d)(2)(B)(i), after the entry of judgment); fed-frcp-60c1 (FRCP 60(c)(1), after the entry of the judgment or order or the date of the proceeding); fed-frcp-62a (FRCP 62(a), for 30 days after its entry); fed-frap-4a1A (FRAP 4(a)(1)(A), after entry of the judgment or order appealed from); fed-frap-4a1B (FRAP 4(a)(1)(B), after entry of the judgment or order appealed from); fed-frap-4a3 (FRAP 4(a)(3), after the date when the first notice was filed); fed-frap-4a4 (FRAP 4(a)(4), from the entry of the order disposing of the last such remaining motion); fed-frap-4a5 (FRAP 4(a)(5)(A)(i), no later than 30 days after the time prescribed by this Rule 4(a) expires); fed-frap-4a6 (FRAP 4(a)(6), after the date when its order to reopen is entered); fed-usc-1446b1 (28 U.S.C. 1446(b)(1), after the receipt by the defendant, through service or otherwise, of a copy of the initial pleading); fed-usc-1446b2BC (28 U.S.C. 1446(b)(2)(B)-(C), after receipt by or service on that defendant of the initial pleading or summons described in paragraph (1)); fed-usc-1446b3 (28 U.S.C. 1446(b)(3), after receipt by the defendant, through service or otherwise, of a copy of an amended pleading, motion, order or other paper); fed-usc-1446c1 (28 U.S.C. 1446(c)(1), more than 1 year after commencement of the action); fed-usc-1447c (28 U.S.C. 1447(c), after the filing of the notice of removal under section 1446(a)); fed-frcp-81c2 (FRCP 81(c)(2), receipt of the initial pleading; service of the summons for an initial pleading on file; filing of the notice of removal); fed-frcp-6c1 (FRCP 6(c)(1), before the time specified for the hearing); fed-frcp-6c2 (FRCP 6(c)(2), before the hearing)."
        },
        "trigger_date": {
          "type": "string",
          "pattern": "^\\d{4}-\\d{2}-\\d{2}$",
          "description": "Required, except on fed-frcp-26f1 when defendant_served_date is given. The date of the event the rule counts from, in the rule's own words above: the date of service, entry, filing, the conference, or for a period counted backward the date of the later event (trial, a hearing, the scheduling conference). For a removal row, the date of receipt by the defendant, through service or otherwise, as 28 U.S.C. 1446(b) puts it, never a mailing date plus 3."
        },
        "defendant_served_date": {
          "type": "string",
          "pattern": "^\\d{4}-\\d{2}-\\d{2}$",
          "description": "FRCP 26(f)(1) only, when neither the scheduling conference date nor the date the scheduling order is due is known: the date any defendant was served with the complaint. Rule 16(b)(2) is then computed first and the conference date counted back from it, in one reading. trigger_date and second_trigger_date are ignored."
        },
        "defendant_appeared_date": {
          "type": "string",
          "pattern": "^\\d{4}-\\d{2}-\\d{2}$",
          "description": "FRCP 26(f)(1) only, with defendant_served_date: the date any defendant appeared, if known."
        },
        "second_trigger_date": {
          "type": "string",
          "pattern": "^\\d{4}-\\d{2}-\\d{2}$",
          "description": "A second date, for a row that compares two periods: FRCP 12(a)(3) the other service date; 15(a)(1)(B) the service date of the other paper; 15(a)(3) the date the response to the original pleading was due; 16(b)(2) the date any defendant appeared; 26(f)(1) the other anchor; FRAP 4(a)(3) entry of the judgment or order; 1446(b)(1) service of summons; 81(c)(2) receipt of the initial pleading."
        },
        "third_trigger_date": {
          "type": "string",
          "pattern": "^\\d{4}-\\d{2}-\\d{2}$",
          "description": "A third date, used only by FRCP 81(c)(2): service of the summons for an initial pleading on file."
        },
        "service_method": {
          "type": "string",
          "enum": [
            "5b2C-mail",
            "5b2D-clerk",
            "5b2F-consented-other",
            "5b2E-electronic",
            "5b2A-handing",
            "5b2B-leaving"
          ],
          "description": "How the paper that starts the period was served, under FRCP 5(b)(2). Only mail, leaving it with the clerk and other consented means add 3 days, and only on a period that runs after being served: 5b2C-mail = Mail (Rule 5(b)(2)(C)); 5b2D-clerk = Leaving it with the clerk (Rule 5(b)(2)(D)); 5b2F-consented-other = Other means you consented to in writing (Rule 5(b)(2)(F)); 5b2E-electronic = The court's electronic-filing system or other consented electronic means (Rule 5(b)(2)(E)): adds nothing; 5b2A-handing = Handing it to the person (Rule 5(b)(2)(A)): adds nothing; 5b2B-leaving = Leaving it at the office or home (Rule 5(b)(2)(B)): adds nothing."
        },
        "frap_delivery": {
          "type": "string",
          "enum": [
            "served-electronically",
            "delivered-on-proof-date",
            "other"
          ],
          "description": "For an appeal period that runs after being served: how the paper was delivered, under FRAP 26(c). served-electronically = Served electronically: adds nothing; delivered-on-proof-date = Delivered on the date stated in the proof of service: adds nothing; other = Any other service: adds 3 days (FRAP 26(c))."
        },
        "district": {
          "type": "string",
          "description": "Optional. The CM/ECF id of the district court, such as casd (S.D. Cal.), cacd (C.D. Cal.), nysd (S.D.N.Y.) or dcd (D.D.C.). Adds the time the last day ends where the court states it, the notes for that district, and the Ninth Circuit notes for California districts. For a district whose local rules this site applies (federal_local_deadline accepts it), it also adds that court's local rule notes and the days its posted schedule closes the court; for any other district the answer says its local rules are not applied."
        },
        "compliance_date": {
          "type": "string",
          "pattern": "^\\d{4}-\\d{2}-\\d{2}$",
          "description": "FRCP 45(d)(2)(B) only, required there: the date for compliance stated in the subpoena."
        },
        "compliance_time": {
          "type": "string",
          "pattern": "^([01]\\d|2[0-3]):[0-5]\\d$",
          "description": "FRCP 45(d)(2)(B) only, required there: the time for compliance stated in the subpoena, 24-hour HH:MM."
        },
        "reason": {
          "type": "integer",
          "minimum": 1,
          "maximum": 6,
          "description": "FRCP 60(c)(1) only, required there: the reason under Rule 60(b), 1 to 6. Reasons 1 to 3 have a one-year outer limit; reasons 4 to 6 have no fixed date."
        },
        "outside_district": {
          "type": "boolean",
          "description": "FRCP 4(d)(1)(F) and 12(a)(1)(A)(ii): true when the waiver request was sent to the defendant outside any judicial district of the United States."
        },
        "us_party": {
          "type": "boolean",
          "description": "FRAP 4(a)(3), 4(a)(4) and 4(a)(5): true when one of the parties is the United States, a United States agency, or an officer or employee in one of the four categories FRAP 4(a)(1)(B) lists, which makes the appeal period 60 days."
        }
      },
      "required": [
        "rule"
      ],
      "additionalProperties": false
    },
    "name": "federal_deadline",
    "title": "Federal civil deadline for one rule"
  },
  {
    "description": "List the legal holidays for a year under FRCP 6(a)(6) and FRAP 26(a)(6): the eleven days in 5 U.S.C. 6103(a), the Friday observed for a Saturday holiday (5 U.S.C. 6103(b)(1)), the Monday observed for a Sunday holiday (Executive Order 11582), and the days the President closed the executive branch. These are the days a federal deadline rolls off. Each observed or closure day says which reading treats it as a legal holiday and that the point is not settled. State holidays are not applied.",
    "inputSchema": {
      "type": "object",
      "properties": {
        "year": {
          "type": "integer",
          "minimum": 2024,
          "maximum": 2030,
          "description": "Four-digit year, 2024 to 2030."
        }
      },
      "required": [
        "year"
      ],
      "additionalProperties": false
    },
    "name": "federal_legal_holidays",
    "title": "Federal legal holidays for a year"
  },
  {
    "description": "Count a period stated in days from a date under FRCP 6(a) or FRAP 26(a): leave out the trigger day, count every day, and if the last day is a weekend or legal holiday roll to the next open day (or, for a period counted backward before an event, to the preceding one). Optionally adds 3 days under FRCP 6(d) or FRAP 26(c) after the roll, for a period that runs after being served. Returns the due date under the prevailing reading, and the earliest and latest dates when observed or closure days make the readings differ. Use this for a period no specific rule row covers, such as one set by a court order. With court_open_days, counts only days a district court is open instead, for a local rule that states its period that way.",
    "inputSchema": {
      "type": "object",
      "properties": {
        "date": {
          "type": "string",
          "pattern": "^\\d{4}-\\d{2}-\\d{2}$",
          "description": "The date of the event the period counts from. That day itself is not counted."
        },
        "days": {
          "type": "integer",
          "minimum": -365,
          "maximum": 365,
          "description": "How many days: calendar days, or with court_open_days only days the court is open. Negative counts backward, for a period measured before an event. Not zero."
        },
        "court_open_days": {
          "type": "boolean",
          "description": "Optional, FRCP only, and only with a district whose local rules this site applies (federal_local_deadline accepts it): true counts only days that court is open, skipping weekends, legal holidays and the days its posted schedule closes the court. The last day counted is a day the court is open, so it is not rolled. Not with service_method."
        },
        "regime": {
          "type": "string",
          "enum": [
            "frcp",
            "frap"
          ],
          "description": "frcp (default) counts under FRCP 6(a), for the district court; frap counts under FRAP 26(a), for an appeal."
        },
        "service_method": {
          "type": "string",
          "enum": [
            "5b2C-mail",
            "5b2D-clerk",
            "5b2F-consented-other",
            "5b2E-electronic",
            "5b2A-handing",
            "5b2B-leaving"
          ],
          "description": "FRCP only, and only when the period runs after being served: how the paper was served under Rule 5(b)(2). Mail, leaving it with the clerk and other consented means add 3 days under Rule 6(d); the rest add nothing. 5b2C-mail = Mail (Rule 5(b)(2)(C)); 5b2D-clerk = Leaving it with the clerk (Rule 5(b)(2)(D)); 5b2F-consented-other = Other means you consented to in writing (Rule 5(b)(2)(F)); 5b2E-electronic = The court's electronic-filing system or other consented electronic means (Rule 5(b)(2)(E)): adds nothing; 5b2A-handing = Handing it to the person (Rule 5(b)(2)(A)): adds nothing; 5b2B-leaving = Leaving it at the office or home (Rule 5(b)(2)(B)): adds nothing."
        },
        "frap_delivery": {
          "type": "string",
          "enum": [
            "served-electronically",
            "delivered-on-proof-date",
            "other"
          ],
          "description": "FRAP only, and only when the period runs after being served: how the paper was delivered. \"other\" adds 3 days under FRAP 26(c). served-electronically = Served electronically: adds nothing; delivered-on-proof-date = Delivered on the date stated in the proof of service: adds nothing; other = Any other service: adds 3 days (FRAP 26(c))."
        },
        "district": {
          "type": "string",
          "description": "Optional. The CM/ECF id of the district court, such as casd, cacd, nysd or dcd. Adds the notes for that district and the Ninth Circuit notes for California districts. Required with court_open_days."
        }
      },
      "required": [
        "date",
        "days"
      ],
      "additionalProperties": false
    },
    "name": "federal_count_days",
    "title": "Count a federal period in days"
  },
  {
    "description": "Compute a deadline a federal district court's own local rules set, for the districts whose local rules this site applies: a motion, an opposition or a reply counted back from the hearing date, and the court's other periods the rules fix. Give the rule as the court's own citation or a row id; rule \"list\" returns the district's rows and the date each counts from. Counts under FRCP 6(a) and the court's computation rule, applies the days the court's posted schedule closes it and the court's own mail rule, and returns the due date under the prevailing reading with the earliest and latest dates where the readings differ, the federal date a local rule replaces, the time of day where the rule sets one, the court's notes, the rule text and the countersign status. A district this site does not cover returns the districts it does.",
    "inputSchema": {
      "type": "object",
      "properties": {
        "district": {
          "type": "string",
          "description": "Required. The CM/ECF id of the district court, such as \"casd\". Only districts whose local rules this site applies are accepted; any other id returns the list of those that are."
        },
        "rule": {
          "type": "string",
          "description": "Required. The row to compute: a row id from the list, the court's own citation as its local rules print it (for example \"CivLR 7.1.e.1\"), matched without regard to case, or \"list\" for every row this site computes for the district. A citation that names more than one row returns those rows and computes nothing; an unknown one returns the district's citations."
        },
        "trigger_date": {
          "type": "string",
          "pattern": "^\\d{4}-\\d{2}-\\d{2}$",
          "description": "Required unless rule is \"list\". The date the row counts from, in the row's own words (the list gives them): for a motion, opposition or reply, the hearing date; for an earliest-hearing row, the date the papers will be filed."
        },
        "second_trigger_date": {
          "type": "string",
          "pattern": "^\\d{4}-\\d{2}-\\d{2}$",
          "description": "Only on a row that asks for a second date (the list says which): the other date of a row that takes the later of two periods, or the date a federal rule's own period counts from."
        },
        "service_method": {
          "type": "string",
          "enum": [
            "5b2C-mail",
            "5b2D-clerk",
            "5b2F-consented-other",
            "5b2E-electronic",
            "5b2A-handing",
            "5b2B-leaving"
          ],
          "description": "How the paper was served, under FRCP 5(b)(2), on a row whose date depends on it (the list says which). A local rule's own extra days for mail, or Rule 6(d)'s 3 days, are added only where that rule reaches the row and the method calls for it: 5b2C-mail = Mail (Rule 5(b)(2)(C)); 5b2D-clerk = Leaving it with the clerk (Rule 5(b)(2)(D)); 5b2F-consented-other = Other means you consented to in writing (Rule 5(b)(2)(F)); 5b2E-electronic = The court's electronic-filing system or other consented electronic means (Rule 5(b)(2)(E)): adds nothing; 5b2A-handing = Handing it to the person (Rule 5(b)(2)(A)): adds nothing; 5b2B-leaving = Leaving it at the office or home (Rule 5(b)(2)(B)): adds nothing."
        },
        "schedule": {
          "type": "boolean",
          "description": "Optional. true returns every paper of the briefing schedule the row belongs to, for the one hearing date in trigger_date, with the dates under FRCP 6(c) alone beside them."
        }
      },
      "required": [
        "district",
        "rule"
      ],
      "additionalProperties": false
    },
    "name": "federal_local_deadline",
    "title": "Deadline under a district court's local rules"
  }
];

export const TOOL_NAMES = TOOL_DEFS.map((t) => t.name);

/** Whether `name` belongs to the captured surface. */
export function isKnownTool(name: string): boolean {
  return TOOL_NAMES.includes(name);
}

/* ------------------------------------------------------------------ */
/* Forwarding client                                                   */
/* ------------------------------------------------------------------ */

function errorResult(detail: string): ToolResult {
  return {
    content: [{ type: "text", text: `docketclock error: ${detail}` }],
    isError: true,
  };
}

function rpcErrorMessage(error: unknown): string {
  if (error !== null && typeof error === "object") {
    const message = (error as { message?: unknown }).message;
    if (typeof message === "string" && message !== "") return message;
    return JSON.stringify(error);
  }
  return String(error);
}

/**
 * Read a JSON-RPC response body, tolerating SSE framing.
 * Returns the message whose id matches `expectedId` when
 * present, otherwise the last parseable message, otherwise
 * null when nothing in the body parses.
 */
export function parseRpcBody(
  text: string,
  expectedId?: number,
): Record<string, unknown> | null {
  const trimmed = text.trim();
  if (trimmed === "") return null;
  const candidates: Record<string, unknown>[] = [];
  const tryPush = (payload: string): void => {
    try {
      const parsed: unknown = JSON.parse(payload);
      if (parsed !== null && typeof parsed === "object" && !Array.isArray(parsed)) {
        candidates.push(parsed as Record<string, unknown>);
      }
    } catch {
      // Not a JSON payload; skip this candidate.
    }
  };
  if (trimmed.includes("data:")) {
    for (const line of trimmed.split("\n")) {
      const t = line.trim();
      if (!t.startsWith("data:")) continue;
      const payload = t.slice("data:".length).trim();
      if (payload !== "" && payload !== "[DONE]") tryPush(payload);
    }
  } else {
    tryPush(trimmed);
  }
  if (candidates.length === 0) return null;
  if (expectedId !== undefined) {
    const match = candidates.find((c) => c.id === expectedId);
    if (match !== undefined) return match;
  }
  return candidates[candidates.length - 1];
}

async function defaultFetch(
  url: string,
  init?: {
    method?: string;
    headers?: Record<string, string>;
    body?: string;
    signal?: AbortSignal;
  },
): Promise<FetchResponseLike> {
  return fetch(url, init) as unknown as FetchResponseLike;
}

/**
 * A forwarding client holding a single upstream session,
 * opened lazily on first use and reused from then on
 * (for the process lifetime in the MCP server, or for a
 * single invocation in the CLI).
 */
export class DocketclockClient {
  private readonly deps: ForwardDeps;
  private sessionId: string | null = null;
  private ready = false;
  private sessionPromise: Promise<void> | null = null;
  private idCounter = 0;

  constructor(deps: ForwardDeps = {}) {
    this.deps = deps;
  }

  private fetchFn(): FetchFn {
    return this.deps.fetchFn ?? defaultFetch;
  }

  private endpointUrl(): string {
    if (this.deps.url && this.deps.url.trim() !== "") return this.deps.url.trim();
    const raw = (this.deps.env ?? process.env).DOCKETCLOCK_MCP_URL;
    if (raw && raw.trim() !== "") return raw.trim();
    return DEFAULT_ENDPOINT_URL;
  }

  private timeoutMs(): number {
    if (typeof this.deps.timeoutMs === "number" && this.deps.timeoutMs > 0) {
      return this.deps.timeoutMs;
    }
    return DEFAULT_TIMEOUT_MS;
  }

  private nextId(): number {
    this.idCounter += 1;
    return this.idCounter;
  }

  private async post(
    body: unknown,
    withSession: boolean,
  ): Promise<FetchResponseLike> {
    // The registry record declares NO headers on the remote:
    // no Authorization (or any other auth) header is ever sent.
    const headers: Record<string, string> = {
      "Content-Type": "application/json",
      Accept: "application/json, text/event-stream",
    };
    if (withSession && this.sessionId !== null) {
      headers["Mcp-Session-Id"] = this.sessionId;
    }
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), this.timeoutMs());
    try {
      return await this.fetchFn()(this.endpointUrl(), {
        method: "POST",
        headers,
        body: JSON.stringify(body),
        signal: controller.signal,
      });
    } finally {
      clearTimeout(timer);
    }
  }

  private async ensureSession(): Promise<void> {
    if (this.ready) return;
    if (this.sessionPromise === null) {
      this.sessionPromise = (async () => {
        const initId = this.nextId();
        const initRes = await this.post(
          {
            jsonrpc: "2.0",
            id: initId,
            method: "initialize",
            params: {
              protocolVersion: PROTOCOL_VERSION,
              capabilities: {},
              clientInfo: { name: "docketclock", version: VERSION },
            },
          },
          false,
        );
        const sessionId = initRes.headers.get("mcp-session-id");
        if (sessionId) this.sessionId = sessionId;
        const initText = await initRes.text();
        const initParsed = parseRpcBody(initText, initId);
        if (initParsed !== null && initParsed.error) {
          throw new Error(rpcErrorMessage(initParsed.error));
        }
        if (initRes.status < 200 || initRes.status >= 300) {
          throw new Error(`HTTP ${initRes.status}`);
        }
        if (initParsed === null && initText.trim() !== "") {
          throw new Error("malformed response");
        }
        const initializedRes = await this.post(
          { jsonrpc: "2.0", method: "notifications/initialized" },
          true,
        );
        try {
          await initializedRes.text();
        } catch {
          // Nothing needed from the notification response body.
        }
        this.ready = true;
      })();
    }
    try {
      await this.sessionPromise;
    } catch (err) {
      this.sessionPromise = null;
      this.sessionId = null;
      throw err;
    }
  }

  /** Forward one tool call; upstream failures come back as isError results. */
  async callTool(name: string, args: ToolArgs): Promise<ToolResult> {
    try {
      await this.ensureSession();
    } catch (err) {
      return errorResult(err instanceof Error ? err.message : String(err));
    }

    const callId = this.nextId();
    let callRes: FetchResponseLike;
    try {
      callRes = await this.post(
        {
          jsonrpc: "2.0",
          id: callId,
          method: "tools/call",
          params: { name, arguments: args ?? {} },
        },
        true,
      );
    } catch (err) {
      return errorResult(
        `request failed: ${err instanceof Error ? err.message : String(err)}`,
      );
    }

    const parsed = parseRpcBody(await callRes.text(), callId);
    if (parsed !== null && parsed.error) {
      return errorResult(rpcErrorMessage(parsed.error));
    }
    if (callRes.status < 200 || callRes.status >= 300) {
      return errorResult(`HTTP ${callRes.status}`);
    }
    if (parsed === null) return errorResult("malformed response");
    const result = parsed.result as ToolResult | undefined;
    if (result === undefined || result === null || typeof result !== "object") {
      return errorResult("malformed response");
    }
    // Hand the upstream result back exactly as received.
    return result;
  }
}

/** Build a forwarding client; tests inject a fake fetch and env through deps. */
export function createClient(deps: ForwardDeps = {}): DocketclockClient {
  return new DocketclockClient(deps);
}

/** One-shot helper: a fresh client for a single call (the CLI path). */
export async function callTool(
  name: string,
  args: ToolArgs,
  deps: ForwardDeps = {},
): Promise<ToolResult> {
  return new DocketclockClient(deps).callTool(name, args);
}
