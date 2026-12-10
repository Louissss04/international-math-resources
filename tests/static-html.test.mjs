import assert from "node:assert/strict";
import { readFile, readdir, stat } from "node:fs/promises";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

const testDirectory = path.dirname(fileURLToPath(import.meta.url));
const outputDirectory = path.resolve(testDirectory, "../outputs/mathpath-static");

test("static SUMaC limits its academic update to recommendations and preserves source and deadline boundaries", async () => {
  const data = await loadStaticData();
  const sumac = data.projects.find((project) => project.id === "sumac");
  assert.equal(sumac.lastVerified, "2026-12-01");
  assert.equal(sumac.status, "conflict");
  const scope = sumac.sections.find((section) => section.id === "academic-preparation-current");
  assert.ok(scope);
  assert.match(scope.intro.en, /not newly imposed eligibility thresholds/);
  const rows = scope.tables[0].rows;
  assert.match(rows.find((row) => row.cells[0].en === "Program I: proofs and foundations").cells[1].en, /induction, contradiction and contrapositive proofs/);
  assert.match(rows.find((row) => row.cells[0].en === "Program I: typical admitted background").cells[1].en, /typical background, not a uniform score cutoff or mandatory course checklist/);
  assert.match(rows.find((row) => row.cells[0].en === "Program I: competition experience").cells[1].en, /Prior mathematics-competition participation is not required for Program I/);
  assert.match(rows.find((row) => row.cells[0].en === "Program II: deeper preparation").cells[1].en, /Group-theory experience is recommended but explicitly not required/);
  for (const row of rows) assert.deepEqual(row.sourceIds, ["sumac-academics-2026"]);
  assert.match(scope.tables[0].note.en, /Summer Institutes, a different program requiring a separate application/);
  assert.match(scope.tables[0].note.en, /Its deadlines do not apply to SUMaC/);
  const application = sumac.dates.find((date) => date.id === "sumac-2027-application");
  assert.equal(application.date, "2027-01-07");
  assert.equal(application.time, "23:59");
  assert.equal(application.timezone, "America/Los_Angeles");
  assert.ok(!sumac.dates.some((date) => date.date === "2027-03-04" || date.endDate === "2027-03-04"), "another Stanford program's deadline must not enter SUMaC's calendar");
  const historical = sumac.sections.find((section) => section.id === "academics");
  assert.match(historical.title.en, /2026 Program I \/ II Course Record/);
  assert.match(historical.intro.en, /prior 2026 course-content record is retained/);
  assert.match(historical.tables[0].note.en, /earlier 2026 summary framed proof experience/);
  assert.match(historical.tables[0].note.en, /No comparable historical official text was available/);
  assert.match(historical.tables[0].note.en, /does not establish uniform hard thresholds for that cycle/);
  assert.doesNotMatch(historical.tables[0].note.en, /Both require proof experience/);
  const costs = sumac.sections.find((section) => section.id === "cost-aid-2027").tables[0].rows;
  assert.equal(costs.find((row) => row.cells[0].en === "Online-cohort conflict").status, "conflict");
  assert.match(costs.find((row) => row.cells[0].en === "Online-cohort conflict").cells[1].en, /85 online students and the homepage states 64/);
  assert.equal(costs.find((row) => row.cells[0].en === "Deposit-refund conflict").status, "conflict");
  const sourceById = new Map(data.sources.map((source) => [source.id, source]));
  assert.equal(sourceById.get("sumac-academics-2026").verifiedAt, "2026-12-01");
  for (const id of ["sumac-overview-2026", "sumac-admissions-2026", "sumac-tuition-2027", "sumac-financial-aid-2027", "sumac-application-questions-2027", "sumac-international-2027"]) {
    assert.equal(sourceById.get(id).verifiedAt, "2026-11-27", `${id} must not inherit the academic update date`);
  }
  for (const id of ["sumac-aid-2026", "sumac-online-2026", "sumac-international"]) {
    assert.equal(sourceById.get(id).verifiedAt, "2026-08-04", `${id} was not reread in this academic check`);
  }
  const resourceSource = await readFile(path.resolve(testDirectory, "../app/data/learning-resources-programs.ts"), "utf8");
  const academicRecord = resourceSource.match(/id: "sumac-academic-tracks",[\s\S]*?\n  },/)?.[0];
  assert.ok(academicRecord);
  assert.match(academicRecord, /verifiedAt: "2026-12-01"/);
  assert.match(resourceSource, /const VERIFIED_AT = "2026-08-04"/);
  const html = await readRoute("/summer/sumac", data);
  assert.match(html, /id="academic-preparation-current"/);
  assert.match(visibleText(html), /Prior mathematics-competition participation is not required for Program I/);
  assert.match(visibleText(html), /Group-theory experience is recommended but explicitly not required/);
  assert.doesNotMatch(visibleText(html), /2027-03-04|March 4, 2027/);
});

test("static SSP confirms the 2027 age and fee while preserving future-opening, aid and deadline boundaries", async () => {
  const data = await loadStaticData();
  const ssp = data.projects.find((project) => project.id === "ssp");
  assert.ok(ssp);
  assert.equal(ssp.cycle, "2027");
  assert.equal(ssp.status, "pending");
  assert.equal(ssp.lastVerified, "2026-12-08");
  assert.ok(ssp.eligibilityTags.includes("age-16-18"));
  assert.ok(!ssp.eligibilityTags.includes("age-15-18"));
  const eligibility = ssp.facts.find((fact) => fact.label.en === "Eligibility");
  assert.match(eligibility.value.en, /current high-school juniors and at least 16 but under 19 throughout the program/);
  assert.match(eligibility.value.en, /Sophomores are ineligible/);
  assert.match(eligibility.value.zh, /满\s*16\s*岁.{0,12}未满\s*19\s*岁/);
  for (const sourceId of ["ssp-getting-started-2026", "ssp-faq-2026"]) {
    assert.ok(eligibility.sourceIds.includes(sourceId));
  }
  const opening = ssp.dates.find((date) => date.id === "ssp-2027-open");
  assert.equal(opening.date, "2027-01-04");
  assert.equal(opening.time, "10:00");
  assert.equal(opening.timezone, "America/New_York");
  assert.equal(opening.status, "confirmed");
  assert.match(opening.note.en, /future opening, not an already-open application/);
  const deadline = ssp.dates.find((date) => date.id === "ssp-2027-application-deadline");
  assert.equal(deadline.date, "TBD");
  assert.equal(deadline.status, "pending");
  assert.equal(deadline.time, undefined);
  assert.equal(deadline.timezone, undefined);
  assert.match(deadline.note.en, /early December 2026/);
  for (const [id, date] of [
    ["ssp-2026-open", "2025-12-31"],
    ["ssp-2026-international", "2026-01-29"],
    ["ssp-2026-domestic", "2026-02-19"],
    ["ssp-2026-international-decisions", "2026-03-15"],
    ["ssp-2026-domestic-decisions", "2026-04-15"],
    ["ssp-2026-program-range", "2026-06-08"],
  ]) {
    const historical = ssp.dates.find((item) => item.id === id);
    assert.equal(historical.date, date);
    assert.equal(historical.status, "historical");
  }
  const application = ssp.sections.find((section) => section.id === "application-2027");
  const deadlineRows = application.tables[0].rows.filter((row) => row.cells[0].en.endsWith("deadline months"));
  assert.equal(deadlineRows.length, 3);
  for (const [track, sourceId] of [["Biochemistry", "ssp-biochemistry-2026"], ["Astrophysics", "ssp-astrophysics-2026"], ["Bacterial Genomics", "ssp-bacterial-genomics-2026"]]) {
    const row = deadlineRows.find((entry) => entry.cells[0].en === `${track} deadline months`);
    assert.ok(row);
    assert.deepEqual(row.sourceIds, [sourceId]);
    assert.match(row.cells[1].en, /January 2027 for international applications and February 2027 for domestic applications, by month only/);
    assert.match(row.cells[1].en, /Exact dates, times and time zones are not stated/);
    assert.match(row.cells[1].en, /not extrapolated to other tracks/);
    assert.match(row.cells[1].zh, /国际申请\s*2027\s*年\s*1\s*月、本土申请\s*2027\s*年\s*2\s*月/);
  }
  const cellBiology = application.tables[0].rows.find((row) => row.cells[0].en === "Cell Biology deadline months — provisional");
  assert.ok(cellBiology);
  assert.equal(cellBiology.status, "conflict");
  assert.deepEqual(cellBiology.sourceIds, ["ssp-cell-biology-2026", "ssp-home"]);
  assert.match(cellBiology.cells[1].en, /January 2027 for international applications and February 2027 for domestic applications, by month only/);
  assert.match(cellBiology.cells[1].en, /confirm that Cell Biology is offered in 2027/);
  assert.match(cellBiology.cells[1].zh, /先确认\s*2027\s*是否开设细胞生物方向/);
  const tests = application.tables[0].rows.find((row) => row.cells[0].en === "2027 standardized and English tests");
  assert.match(tests.cells[1].en, /International applicants must include English-proficiency test scores/);
  assert.match(tests.cells[1].en, /do not specify accepted tests, minimum scores or exemptions/);
  assert.match(tests.cells[1].en, /PSAT, ACT\/SAT and AP scores are not collected or considered/);
  assert.match(application.tables[0].note.en, /AI permission is not inferred/);
  assert.match(application.tables[0].note.en, /2026 evaluation study and random assignment remain historical only/);
  const aidRows = ssp.sections.find((section) => section.id === "cost-aid-2027").tables[0].rows;
  const fee = aidRows.find((row) => row.cells[0].en === "Full 2027 fee");
  assert.equal(fee.status, "confirmed");
  assert.deepEqual(fee.sourceIds, ["ssp-aid-2026"]);
  assert.match(fee.cells[1].en, /US\$12,200 for the five-week residential program/);
  assert.match(fee.cells[1].en, /tuition, room, board, supplies, and local field trips and transportation/);
  assert.match(fee.cells[1].zh, /12,200\s*美元/);
  assert.doesNotMatch(fee.cells[1].en, /US\$11,800|not yet published/i);
  const income = aidRows.find((row) => row.cells[0].en === "Income reference, not a guarantee").cells[1].en;
  assert.match(income, /approximately US\$140,000 or less/);
  assert.match(income, /does not guarantee a free place for a Chinese family/);
  const china = ssp.sections.find((section) => section.id === "china-path-2027").bullets.map((bullet) => bullet.en).join(" ");
  assert.match(china, /at least 16 on the first day and still under 19 on the last day/);
  assert.match(china, /Being 15 when applying is not itself disqualifying/);
  assert.match(china, /English-medium schooling is not assumed to grant an exemption/);
  assert.match(china, /international deadline is unpublished/);
  assert.match(china, /The Astrophysics, Biochemistry and Bacterial Genomics pages list January 2027 as the international deadline month/);
  assert.match(china, /The Cell Biology page also lists January 2027, but applicants in China considering it should first confirm that the track is offered/);
  assert.match(china, /should not assume a month-end cutoff or apply that month to other tracks/);
  assert.match(china, /US\$12,200/);
  const track = ssp.facts.find((fact) => fact.label.en === "2027 research-track clarification");
  assert.equal(track.status, "conflict");
  assert.match(track.value.en, /does not establish that synthetic chemistry replaces cell biology in 2027/);
  const oldSelection = ssp.sections.find((section) => section.id === "application-selection");
  assert.ok(oldSelection.tables[0].rows.some((row) => row.cells[0].en === "2026 lottery"));
  const oldCost = ssp.sections.find((section) => section.id === "cost-aid");
  assert.match(oldCost.title.en, /2026 Cost and Aid — Historical/);
  const oldFee = oldCost.tables[0].rows.find((row) => row.cells[0].en === "Maximum program fee");
  assert.match(oldFee.cells[1].en, /US\$11,800/);
  assert.match(oldFee.cells[1].zh, /11,800\s*美元/);
  assert.doesNotMatch(oldFee.cells[1].en, /US\$12,200/);
  const sourceById = new Map(data.sources.map((source) => [source.id, source]));
  assert.equal(sourceById.get("ssp-aid-2026").verifiedAt, "2026-12-03");
  assert.equal(sourceById.get("ssp-aid-2026").url, "https://ssp.org/fees-financial-aid/");
  assert.equal(sourceById.get("ssp-astrophysics-2026").verifiedAt, "2026-12-06");
  assert.equal(sourceById.get("ssp-astrophysics-2026").url, "https://ssp.org/astrophysics/");
  assert.equal(sourceById.get("ssp-bacterial-genomics-2026").verifiedAt, "2026-12-07");
  assert.equal(sourceById.get("ssp-bacterial-genomics-2026").url, "https://ssp.org/bacterial-genomics/");
  assert.equal(sourceById.get("ssp-cell-biology-2026").verifiedAt, "2026-12-08");
  assert.equal(sourceById.get("ssp-cell-biology-2026").url, "https://ssp.org/cell-biology/");
  for (const id of ["ssp-faq-2026", "ssp-getting-started-2026", "ssp-biochemistry-2026"]) {
    assert.equal(sourceById.get(id).verifiedAt, "2026-12-04");
  }
  for (const id of ["ssp-home", "ssp-application-2026"]) {
    assert.equal(sourceById.get(id).verifiedAt, "2026-11-30");
  }
  for (const id of ["ssp-research-tracks", "ssp-evaluation-2026", "ssp-interest-2027"]) {
    assert.equal(sourceById.get(id).verifiedAt, "2026-08-04", `${id} must not inherit a date from an unread source`);
  }
  const html = await readRoute("/summer/ssp", data);
  assert.match(visibleText(html), /2027-01-04 10:00/);
  assert.match(visibleText(html), /applications are not open yet/);
  assert.match(visibleText(html), /International applicants must include English-proficiency test scores/);
  assert.match(visibleText(html), /current high-school juniors and at least 16 but under 19 throughout the program/);
  assert.match(visibleText(html), /Biochemistry deadline months/);
  assert.match(visibleText(html), /Astrophysics deadline months/);
  assert.match(visibleText(html), /Bacterial Genomics deadline months/);
  assert.match(visibleText(html), /Cell Biology deadline months — provisional/);
  assert.doesNotMatch(visibleText(html), /current high-school juniors and at least 15 but under 19/);
  assert.match(visibleText(html), /US\$12,200/);
  assert.match(visibleText(html), /2026 Cost and Aid — Historical/);
  assert.match(visibleText(html), /US\$11,800/);
  const aidCard = html.match(/<article\b[^>]*data-resource-id="ssp-financial-aid-guide"[^>]*>[\s\S]*?<\/article>/)?.[0];
  assert.ok(aidCard);
  assert.match(visibleText(aidCard), /US\$12,200 fee for the 2027 five-week residential program/);
  const resourceSource = await readFile(path.resolve(testDirectory, "../app/data/learning-resources-programs.ts"), "utf8");
  for (const [id, pattern] of [
    ["ssp-getting-started", /age 16–18 throughout/],
    ["ssp-admissions-faq", /at least 16 but under 19 throughout the program/],
  ]) {
    const card = html.match(new RegExp(`<article\\b[^>]*data-resource-id="${id}"[^>]*>[\\s\\S]*?<\\/article>`))?.[0];
    assert.ok(card);
    assert.match(visibleText(card), pattern);
    const record = resourceSource.match(new RegExp(`id: "${id}",[\\s\\S]*?\\n  },`))?.[0];
    assert.ok(record);
    assert.match(record, /verifiedAt: "2026-12-04"/);
  }
  const aidRecord = resourceSource.match(/id: "ssp-financial-aid-guide",[\s\S]*?\n  },/)?.[0];
  assert.ok(aidRecord);
  assert.match(aidRecord, /verifiedAt: "2026-12-03"/);
  assert.doesNotMatch(visibleText(html), /full 2027 fee in December|the full fee in December/);
});

test("static AP AB records 2026 FRQ and scoring-guide index scope without refreshing unrelated courses or sources", async () => {
  const data = await loadStaticData();
  const ab = data.projects.find((project) => project.id === "ap-calculus-ab");
  assert.equal(ab.lastVerified, "2026-11-28");
  const scope = ab.sections.find((section) => section.id === "ap-calculus-ab-materials-2026-update");
  assert.ok(scope);
  const text = scope.paragraphs.map((paragraph) => paragraph.en).join(" ");
  for (const pattern of [
    /2026 section lists FRQs and Scoring Guidelines/,
    /does not list that year's sample responses, commentary or scoring statistics\/distributions/,
    /without opening linked PDFs, the BC index or re-verifying the exam format/,
    /check date is not a file publication date/,
    /no conclusion is drawn about BC or 2027 materials/,
  ]) assert.match(text, pattern);
  for (const id of ["ap-calculus-bc", "ap-precalculus", "ap-statistics"]) {
    const project = data.projects.find((record) => record.id === id);
    assert.equal(project.lastVerified, "2026-11-09", `${id} must not inherit the AB materials check date`);
    assert.equal(project.sections.some((section) => section.id === scope.id), false);
  }
  const sourceById = new Map(data.sources.map((source) => [source.id, source]));
  const abSource = sourceById.get("ap-ab-past-questions");
  assert.equal(abSource.verifiedAt, "2026-11-28");
  assert.equal(abSource.url, "https://apcentral.collegeboard.org/courses/ap-calculus-ab/exam/past-exam-questions");
  assert.match(abSource.note.en, /Linked PDFs were not opened/);
  assert.equal(sourceById.get("ap-bc-past-questions").verifiedAt, "2026-08-04");
  assert.equal(sourceById.get("ap-calculus-ced-2026").verifiedAt, "2026-08-05");
  const html = await readRoute("/courses/ap-calculus-ab", data);
  assert.match(html, /id="ap-calculus-ab-materials-2026-update"/);
  assert.match(visibleText(html), /2026 section lists FRQs and Scoring Guidelines/);
  const resources = await readRoute("/resources", data);
  const card = resources.match(/<article\b[^>]*data-resource-id="lr-ap-calculus-ab-released-frq"[^>]*>[\s\S]*?<\/article>/)?.[0];
  assert.ok(card);
  assert.match(visibleText(card), /2026 FRQs and Scoring Guidelines/);
  assert.match(visibleText(card), /Only the index was checked, not its linked PDFs/);
});

test("static HMMT adds only the November 2026 directory inventory and preserves prior records", async () => {
  const data = await loadStaticData();
  const hmmt = data.projects.find((project) => project.id === "hmmt");
  assert.equal(hmmt.lastVerified, "2026-11-28");
  assert.ok(hmmt.sourceIds.includes("hmmt-november-2026-archive-301"));
  const materials = hmmt.sections.find((section) => section.id === "official-materials");
  assert.match(materials.bullets[0].en, /General, Theme, Team, Guts and Integration Bee/);
  assert.match(materials.bullets[0].en, /short and extended results/);
  assert.match(materials.bullets[0].en, /not PDF or result bodies/);
  assert.match(materials.bullets[0].en, /no new award boundary is inferred/);
  const history = hmmt.sections.find((section) => section.id === "hmmt-materials-verification-history");
  assert.match(history.paragraphs[0].en, /not presented as a same-day organizer release/);
  assert.match(history.paragraphs[0].en, /Tournament dates on the homepage are unchanged/);
  const sourceById = new Map(data.sources.map((source) => [source.id, source]));
  const directory = sourceById.get("hmmt-november-2026-archive-301");
  assert.equal(directory.url, "https://www.hmmt.org/www/archive/301");
  assert.equal(directory.verifiedAt, "2026-11-28");
  assert.match(directory.note.en, /General, Theme, Team, Guts and Integration Bee/);
  assert.match(directory.note.en, /short and extended results/i);
  assert.match(directory.note.en, /not the PDFs or result bodies/);
  assert.equal(sourceById.get("hmmt-schedule-season30").verifiedAt, "2026-11-04");
  for (const id of ["hmmt-november-2026-friday-brochure", "hmmt-november-2026-tournament-brochure"]) {
    assert.equal(sourceById.get(id).verifiedAt, "2026-11-04");
  }
  assert.ok(!data.thresholds.some((record) => record.sourceIds?.includes(directory.id)), "an unread result link must not become a score boundary");
  const html = await readRoute("/competitions/hmmt", data);
  assert.match(html, /href="https:\/\/www\.hmmt\.org\/www\/archive\/301"/);
  assert.match(html, /href="https:\/\/www\.hmmt\.org\/www\/archive\/291"/);
  assert.match(visibleText(html), /Official November 2025 complete archive/);
  assert.match(visibleText(html), /November coverage is now recorded through 1998–2026/);
  assert.match(visibleText(html), /no score boundaries are derived/);
});

test("static SUMaC preserves 2027 application, aid and conflict scopes alongside 2026 history", async () => {
  const data = await loadStaticData();
  const sumac = data.projects.find((project) => project.id === "sumac");
  assert.ok(sumac, "SUMaC is missing from the static payload");
  assert.equal(sumac.cycle, "2027");
  assert.equal(sumac.status, "conflict");
  assert.equal(sumac.lastVerified, "2026-12-01");
  assert.ok(!sumac.eligibilityTags.includes("age-15-plus"), "an unconfirmed current age minimum must not remain a filter tag");
  const eligibility = sumac.facts.find((fact) => fact.label.en === "2027 eligibility");
  assert.match(eligibility.value.en, /Grade 10 or 11/);
  assert.match(eligibility.value.en, /18 or older during the program cannot attend residential/);
  assert.match(eligibility.value.en, /neither the old 2026 rule nor its absence establishes a lowered current age threshold/);

  const application = sumac.dates.find((date) => date.id === "sumac-2027-application");
  assert.equal(application.date, "2027-01-07");
  assert.equal(application.time, "23:59");
  assert.equal(application.timezone, "America/Los_Angeles");
  assert.equal(application.status, "confirmed");
  assert.deepEqual(application.sourceIds, ["sumac-admissions-2026", "sumac-application-questions-2027"]);
  for (const [id, date] of [["sumac-2027-aid-pfs", "2027-01-14"], ["sumac-2027-aid-documents", "2027-01-21"]]) {
    const aid = sumac.dates.find((item) => item.id === id);
    assert.equal(aid.date, date);
    assert.equal(aid.status, "confirmed");
    assert.equal(aid.time, undefined, `${id} must not invent a cutoff time`);
    assert.equal(aid.timezone, undefined, `${id} must not inherit the academic application time zone`);
    assert.deepEqual(aid.sourceIds, ["sumac-financial-aid-2027"]);
  }
  for (const [id, date, endDate] of [
    ["sumac-2027-online-1", "2027-06-14", "2027-07-02"],
    ["sumac-2027-online-2", "2027-07-05", "2027-07-23"],
    ["sumac-2027-residential", "2027-06-20", "2027-07-16"],
  ]) {
    const session = sumac.dates.find((item) => item.id === id);
    assert.equal(session.date, date);
    assert.equal(session.endDate, endDate);
    assert.equal(session.status, "confirmed");
  }
  for (const [id, date, endDate] of [
    ["sumac-2026-application", "2026-02-02"],
    ["sumac-2026-aid-pfs", "2026-02-09"],
    ["sumac-2026-aid-documents", "2026-02-16"],
    ["sumac-2026-offer", "2026-04-17"],
    ["sumac-2026-online-1", "2026-06-15", "2026-07-03"],
    ["sumac-2026-online-2", "2026-07-06", "2026-07-24"],
    ["sumac-2026-residential", "2026-06-21", "2026-07-17"],
  ]) {
    const historical = sumac.dates.find((item) => item.id === id);
    assert.equal(historical.date, date);
    assert.equal(historical.endDate, endDate);
    assert.equal(historical.status, "historical");
  }
  const costs = sumac.sections.find((section) => section.id === "cost-aid-2027");
  const rows = costs.tables.flatMap((table) => table.rows);
  assert.match(rows.find((row) => row.cells[0].en === "Online tuition").cells[1].en, /US\$3,865/);
  assert.match(rows.find((row) => row.cells[0].en === "Residential tuition").cells[1].en, /US\$9,220/);
  const cohort = rows.find((row) => row.cells[0].en === "Online-cohort conflict");
  assert.equal(cohort.status, "conflict");
  assert.match(cohort.cells[1].en, /85 online students and the homepage states 64/);
  const refund = rows.find((row) => row.cells[0].en === "Deposit-refund conflict");
  assert.equal(refund.status, "conflict");
  assert.match(refund.cells[1].en, /exception for insufficient aid/);
  assert.match(refund.cells[1].en, /not refundable at any point/);
  assert.match(refund.cells[1].en, /neither statement is assumed to override the other/);
  assert.match(sumac.facts.find((fact) => fact.label.en === "2026 cost").value.en, /US\$3,750 online and US\$8,950 residential/);
  const sourceById = new Map(data.sources.map((source) => [source.id, source]));
  for (const [id, suffix] of [
    ["sumac-tuition-2027", "sumac-tuition"],
    ["sumac-financial-aid-2027", "sumac-financial-aid"],
    ["sumac-application-questions-2027", "sumac-questions-application"],
    ["sumac-international-2027", "sumac-questions-international-applicants"],
  ]) {
    assert.ok(sumac.sourceIds.includes(id));
    assert.equal(sourceById.get(id).url, `https://sumac.spcs.stanford.edu/${suffix}`);
    assert.equal(sourceById.get(id).verifiedAt, "2026-11-27");
  }
  const html = await readRoute("/summer/sumac", data);
  const text = visibleText(html);
  assert.match(text, /January 7, 2027 at 11:59 pm Pacific Time/);
  assert.match(text, /PFS is due January 14 and documents January 21/);
  assert.match(text, /aid body does not specify either precise cutoff time or time zone/);
  assert.match(text, /2026 Formats and Schedules — Historical/);
  assert.match(text, /2026 Cost and Aid — Historical/);
  assert.match(text, /Obtain written clarification before payment/);
  const faq = html.match(/<article\b[^>]*data-resource-id="sumac-application-questions"[^>]*>[\s\S]*?<\/article>/)?.[0];
  assert.ok(faq, "static SUMaC current FAQ resource is missing");
  assert.match(faq, /href="https:\/\/sumac\.spcs\.stanford\.edu\/sumac-questions-application"/);
  assert.doesNotMatch(faq, /href="https:\/\/sumac\.spcs\.stanford\.edu\/questions-application"/);
  assert.match(visibleText(faq), /old path was not read and is not deemed broken/);
});

test("static Yau mathematics aggregates cite dated originals without inventing global totals", async () => {
  const data = await loadStaticData();
  const yau = data.projects.find((project) => project.id === "yau-high-school-math-award");
  assert.equal(yau.lastVerified, "2026-12-09");
  const sourceById = new Map(data.sources.map((source) => [source.id, source]));
  for (const [id, notice] of [
    ["research-yau-2026-global-finalists-consolidated", "67"],
    ["research-yau-2026-mainland-regional-awards", "68"],
  ]) {
    assert.ok(yau.sourceIds.includes(id));
    assert.equal(sourceById.get(id).url, `https://www.yau-awards.com/show-86-${notice}.html`);
    assert.equal(sourceById.get(id).verifiedAt, "2026-11-26");
    assert.match(sourceById.get(id).appliesTo, /published November 23, 2026/);
  }
  assert.equal(sourceById.get("research-yau-global-finalists-2026").verifiedAt, "2026-11-13");
  assert.equal(sourceById.get("research-yau-overseas-finalists-2026").verifiedAt, "2026-11-19");
  for (const id of ["yau-math-2026-public-review", "yau-math-2026-asia-public-review", "yau-math-2026-north-america-public-review"]) {
    assert.equal(yau.dates.find((date) => date.id === id).status, "historical");
  }
  const final = yau.dates.find((date) => date.id === "yau-math-2026-final");
  assert.equal(final.date, "2026-12-05");
  assert.equal(final.endDate, "2026-12-06");
  assert.equal(final.status, "historical");
  assert.match(final.note.en, /not the time or venue of each team's defense/);
  const ceremonySource = sourceById.get("research-yau-2026-global-final-ceremony");
  assert.ok(yau.sourceIds.includes(ceremonySource.id));
  assert.equal(ceremonySource.url, "https://www.tsinghua.edu.cn/info/1177/129784.htm");
  assert.equal(ceremonySource.verifiedAt, "2026-12-09");
  assert.match(ceremonySource.appliesTo, /December 6, 2026 ceremony.*published December 8, 2026/);
  const ceremony = yau.dates.find((date) => date.id === "yau-math-2026-award-ceremony");
  assert.equal(ceremony.date, "2026-12-06");
  assert.equal(ceremony.status, "historical");
  assert.deepEqual(ceremony.sourceIds, [ceremonySource.id]);
  assert.match(ceremony.note.en, /publication date is not the event date/);
  const results = yau.sections.find((section) => section.id === "global-final-results-2026");
  const table = results.tables[0];
  for (const [label, patterns] of [
    ["Entries and global finalists", [/2,275 teams from more than 700 schools/, /87 teams advanced/, /not a Mathematics finalist count/]],
    ["Overall award outcome", [/75 awards/, /not a Mathematics discipline award count/, /Noether Mathematics Gold is not the Mathematics discipline Gold Award/]],
  ]) {
    const row = table.rows.find((item) => item.cells[0].en === label);
    assert.deepEqual(row.sourceIds, [ceremonySource.id]);
    for (const pattern of patterns) assert.match(row.cells[1].en, pattern);
  }
  assert.match(table.note.en, /no full Mathematics discipline award list, counts by medal level, or numerical cutoffs/);
  assert.match(table.note.en, /neither changes registration rules nor replaces the existing AI policy/);
  const html = await readRoute("/research/yau-high-school-mathematics-award", data);
  assert.match(html, /id="global-final-results-2026"/);
  assert.match(html, /href="https:\/\/www\.tsinghua\.edu\.cn\/info\/1177\/129784\.htm"/);
  const text = visibleText(html);
  for (const pattern of [/12 First Prize; 17 Second Prize projects/, /not Gold, Silver, or Bronze awards at the global final/, /Do not treat 12 as the worldwide mathematics total/, /their original review windows have now ended/]) assert.match(text, pattern);
  assert.doesNotMatch(text, /名单与论文仍处于公示期|The list and reports remain under public review/);
});

test("static PRIMES preserves elapsed dates and routes withdrawn materials to current status", async () => {
  const data = await loadStaticData();
  const mit = data.projects.find((project) => project.id === "mit-primes");
  const guide = data.projects.find((project) => project.id === "research-start");
  assert.equal(mit.lastVerified, "2026-11-25");
  assert.equal(guide.lastVerified, "2026-11-25");
  const application = mit.dates.find((date) => date.id === "mit-primes-2027-application-deadline");
  assert.equal(application.date, "2026-11-02");
  assert.equal(application.status, "historical");
  const recommendation = mit.dates.find((date) => date.id === "mit-primes-2027-recommendation-deadline");
  assert.equal(recommendation.date, "2026-11-06");
  assert.equal(recommendation.status, "conflict");
  assert.match(recommendation.note.en, /does not permit late submission/);
  for (const id of ["mit-primes-apply-2027", "research-mit-primes-apply"]) {
    const source = data.sources.find((source) => source.id === id);
    assert.equal(source.verifiedAt, "2026-11-25");
    assert.equal(source.url, "https://math.mit.edu/research/highschool/primes/program/apply.html");
  }
  assert.equal(data.sources.find((source) => source.id === "research-mit-primes-faq").verifiedAt, "2026-08-05");
  for (const route of ["/research/start", "/research/mit-primes"]) {
    const html = await readRoute(route, data);
    const text = visibleText(html);
    assert.match(text, /placeholders/);
    assert.match(text, /not a reopening announcement|not a new deadline, extension/);
    assert.doesNotMatch(text, /The 2027 application is open and the entrance problem set is linked|2027 申请已开放，入口题可从官网取得|Meet November 6 and ask/);
    assert.doesNotMatch(html, /href="https:\/\/math\.mit\.edu\/research\/highschool\/primes\/materials\/2027\/entpro27\.pdf"/);
  }
  const text = visibleText(await readRoute("/research/mit-primes", data));
  assert.match(text, /official status explanation, not a problem download/);
  assert.match(text, /old PDF.*not reverified|has not reverified the file/);
});

test("static CMO separates the 2026 final awards, October review, and still-unverified contest dates", async () => {
  const data = await loadStaticData();
  const cmo = data.projects.find((project) => project.id === "cmo");
  assert.equal(cmo.lastVerified, "2026-12-08");
  const sourceById = new Map(data.sources.map((source) => [source.id, source]));
  const source = sourceById.get("cms-cmo");
  assert.equal(source.url, "https://www.cms.org.cn/competition/NationalMiddleSchoolMathematicsWinterCamp.html");
  assert.equal(source.verifiedAt, "2026-11-23");
  assert.equal(sourceById.get("cmo-portal").verifiedAt, "2026-08-04");
  assert.match(source.note.zh, /本次仅核验并修复公告入口/);
  assert.match(source.note.en, /verification date is not a policy publication date/);
  const notice = sourceById.get("cms-cmo-2026-participant-notice");
  assert.equal(notice.url, "https://www.cms.org.cn/article/1526.html");
  assert.equal(notice.verifiedAt, "2026-11-23");
  assert.match(notice.appliesTo, /published on 14 October 2026/);
  assert.match(notice.note.en, /no direct roster file or WeChat article link/);
  assert.ok(cmo.sourceIds.includes(notice.id));
  assert.equal(cmo.status, "pending");
  const dates = new Map(cmo.dates.map((date) => [date.id, date]));
  const contest = dates.get("cmo-2026-date");
  assert.equal(contest.date, "TBD");
  assert.equal(contest.status, "pending");
  assert.match(contest.note.en, /not an unpublished 2026 roster, an unheld contest or open registration/);
  assert.match(contest.note.en, /does not establish that all other official entries lack contest dates/);
  const review = dates.get("cmo-2026-participant-review");
  assert.equal(review.date, "2026-10-14");
  assert.equal(review.endDate, "2026-10-21");
  assert.equal(review.status, "historical");
  assert.equal(review.region.en, "China");
  assert.equal(review.time, undefined);
  assert.equal(review.timezone, undefined);
  assert.deepEqual(review.sourceIds, [notice.id]);
  assert.match(review.note.en, /student's own script already submitted by the regional committee for national review/);
  const awards = sourceById.get("cms-cmo-2026-awards");
  assert.equal(awards.url, "https://www.cms.org.cn/upload/file/2026/1205/1796472569_f9488c86796ac05d.xlsx");
  assert.equal(awards.verifiedAt, "2026-12-08");
  assert.match(awards.note.en, /706 award entries: 259 First Prize, 301 Second Prize and 146 Third Prize/);
  assert.match(awards.note.en, /does not give individual raw scores, award cutoffs, contest dates, a host location or a national training-team roster/);
  const awardRelease = dates.get("cmo-2026-awards-published");
  assert.equal(awardRelease.date, "2026-12-04");
  assert.equal(awardRelease.status, "confirmed");
  assert.equal(awardRelease.time, undefined);
  assert.ok(awardRelease.sourceIds.includes(awards.id));
  assert.ok(cmo.sourceIds.includes(awards.id));
  const html = await readRoute("/competitions/cmo", data);
  const text = visibleText(html);
  assert.ok(html.includes(`href="${awards.url}"`));
  assert.match(text, /一等奖 259 条、二等奖 301 条、三等奖 146 条/);
  assert.match(text, /Award counts and row order cannot establish score cutoffs/);
  assert.match(html, /href="https:\/\/www\.cms\.org\.cn\/competition\/NationalMiddleSchoolMathematicsWinterCamp\.html"/);
  assert.doesNotMatch(html, /href="https:\/\/www\.cms\.org\.cn\/Home\/comp\/comp\/cid\/13\.html"/);
  assert.match(text, /a broken link does not establish event cancellation/);
  assert.match(text, /Specific current-cycle notices require separate verification/);
  assert.match(text, /not a new policy published on November 23 or an open registration or appeal opportunity/);
  assert.match(text, /not individual names in the WeChat roster/);
  assert.doesNotMatch(text, /latest current-edition entries.*remained the 2025 CMO roster|尚未公布比赛日期、承办地和营员名单/);
});

test("static BMO1 separates 2026 UK paper-score cutoffs from SMC and mainland-China qualification", async () => {
  const data = await loadStaticData();
  const rows = data.thresholds.filter((row) => row.projectId === "bmo1" && row.year === "2026");
  const ukRows = rows.filter((row) => row.sitting === "UKMT published cutoffs");
  const expected = [
    ["Merit cutoff", "11"], ["Distinction cutoff", "24"],
    ["Bronze medal cutoff", "35"], ["Silver medal cutoff", "40"], ["Gold medal cutoff", "46"],
    ["BMO2 Year 13 cutoff", "35"], ["BMO2 Year 12 cutoff", "35"],
    ["BMO2 Year 11 cutoff", "32"], ["BMO2 Year 10 and below cutoff", "32"],
  ];
  assert.equal(ukRows.length, expected.length);
  for (const [metric, value] of expected) {
    const row = ukRows.find((item) => item.metric.en === metric);
    assert.equal(row?.value, value, metric);
    assert.equal(row?.maxScore, "60", metric);
    assert.equal(row?.status, "confirmed", metric);
    assert.deepEqual(row?.sourceIds, ["ukmt-bmo1-awards"], metric);
  }
  const mainland = rows.find((row) => row.sitting === "Mainland China");
  assert.deepEqual([mainland?.value, mainland?.maxScore, mainland?.sourceIds], ["7", "60", ["aseeder-bmo-china"]]);
  const smc = rows.find((row) => row.sitting === "SMC qualification");
  assert.deepEqual([smc?.value, smc?.maxScore, smc?.sourceIds], ["101", "125", ["ukmt-smc-awards"]]);

  const bmo1 = data.projects.find((project) => project.id === "bmo1");
  assert.equal(bmo1.lastVerified, "2026-12-10");
  const sources = new Map(data.sources.map((source) => [source.id, source]));
  assert.equal(sources.get("ukmt-bmo1-awards")?.verifiedAt, "2026-12-10");
  assert.equal(sources.get("bmos-bmo1-2026-paper")?.url, "https://bmos.ukmt.org.uk/home/bmo1-2027.pdf");
  const html = await readRoute("/competitions/bmo-1", data);
  assert.match(html, /id="bmo1-2026-uk-results"/);
  assert.match(html, /href="https:\/\/ukmt\.org\.uk\/senior-challenges\/british-maths-olympiad-round-1-awards"/);
  assert.match(html, /href="https:\/\/bmos\.ukmt\.org\.uk\/home\/bmo1-2027\.pdf"/);
});

test("static BMO2 preserves UK-only invitation and material dates without resolving the China conflict", async () => {
  const data = await loadStaticData();
  const comparison = visibleText(await readRoute("/competition-compare", data));
  assert.match(comparison, /Next published milestone/);
  assert.doesNotMatch(comparison, /Next contest date/);
  const runtime = await readFile(path.join(outputDirectory, "assets/static-site.js"), "utf8");
  assert.match(runtime, /Next published milestone/);
  assert.match(runtime, /localized\(dates\[0\]\.label\)/);
  const bmo2 = data.projects.find((project) => project.id === "bmo2");
  assert.equal(bmo2.lastVerified, "2026-12-10");
  assert.equal(bmo2.status, "conflict");
  const cutoffSection = bmo2.sections.find((section) => section.id === "bmo2-2027-uk-invitation-cutoffs");
  assert.ok(cutoffSection, "keep the published UK thresholds separate from Chinese qualification");
  assert.match(JSON.stringify(cutoffSection), /"ukmt-bmo1-awards"/);
  assert.match(JSON.stringify(cutoffSection), /中国/);
  const invitation = bmo2.facts.find((fact) => fact.label.en === "UK final invitations");
  assert.match(invitation.value.en, /around 100 qualifiers based on BMO1 results/);
  assert.match(invitation.value.en, /current formal invitations determine entry/);
  assert.ok(!bmo2.facts.some((fact) => fact.label.en === "Automatic entry"));
  const dates = new Map(bmo2.dates.map((date) => [date.id, date]));
  for (const [id, date] of [
    ["bmo2-2027-invitations", "2026-12-09"],
    ["bmo2-2027-school-paper", "2027-02-01"],
    ["bmo2-2027-public-paper", "2027-02-03"],
  ]) {
    assert.equal(dates.get(id).date, date);
    assert.equal(dates.get(id).timezone, "Europe/London");
    assert.equal(dates.get(id).status, "confirmed");
    assert.deepEqual(dates.get(id).sourceIds, ["ukmt-bmo2"]);
    assert.match(dates.get(id).region.en, /UKMT/);
  }
  assert.equal(dates.get("bmo2-2027-cn").date, "2027-01-21");
  assert.equal(dates.get("bmo2-2027-cn").status, "conflict");
  assert.equal(dates.get("bmo2-2027-cn-register").date, "2027-01-11");
  assert.equal(dates.get("bmo2-2027-upload").date, "TBD");
  assert.equal(dates.get("bmo2-2027-upload").status, "pending");
  assert.equal(dates.get("bmo2-2027-uk").time, "11:00–14:30");
  assert.equal(dates.get("bmo2-2027-uk").timezone, "Europe/London");
  assert.match(dates.get("bmo2-2027-uk").region.en, /Hilton London Metropole/);
  for (const id of ["bmo2-2027-accommodation-reply", "bmo2-2027-final-acceptance"]) {
    assert.equal(dates.get(id).date, "TBD");
    assert.equal(dates.get(id).status, "pending");
    assert.deepEqual(dates.get(id).sourceIds, ["ukmt-bmo-national-final-faq-2027"]);
  }
  const sourceById = new Map(data.sources.map((source) => [source.id, source]));
  assert.equal(sourceById.get("ukmt-bmo2").verifiedAt, "2026-11-22");
  assert.equal(sourceById.get("ukmt-bmo2-awards").verifiedAt, "2026-08-04");
  assert.equal(sourceById.get("ukmt-bmo-national-final-faq-2027").verifiedAt, "2026-11-22");
  assert.match(sourceById.get("ukmt-bmo-national-final-faq-2027").appliesTo, /version 1\.0, November 2026/);
  const text = visibleText(await readRoute("/competitions/bmo-2", data));
  assert.match(text, /not confirmation that invitations have been sent/);
  assert.match(text, /discretionary school entry is not available/);
  assert.match(text, /do not establish China-partner results dates, registration access or eligibility/);
  assert.match(text, /slightly over 100 UK-eligible students/);
  assert.match(text, /top-scoring students at UK schools who are not UK-eligible/);
  assert.match(text, /British nationality is therefore not the sole route/);
  assert.match(text, /no official marks or certificates and mark schemes will not be made available/);
  assert.match(text, /not a fixed permission to lift the embargo; wait for the actual official release/);
  assert.match(text, /exact deadline will be in the invitation/);
  assert.match(text, /January 2027 without publishing an exact date/);
  assert.match(text, /expects results within two weeks of the final; this is not a fixed publication date/);
  assert.doesNotMatch(text, /still needs a current invitation or a discretionary school entry/);
});

test("static SAT confirms June 2027 additional fees while preserving source and date verification scope", async () => {
  const data = await loadStaticData();
  const sat = data.projects.find((project) => project.id === "sat");
  assert.equal(sat.lastVerified, "2026-11-21");
  const currentFee = sat.facts.find((fact) => fact.label.en === "Current international registration fee");
  const additionalFees = sat.facts.find((fact) => fact.label.en === "Additional fees through June 2027");
  assert.equal(currentFee.status, "confirmed");
  assert.equal(additionalFees.status, "confirmed");
  assert.match(currentFee.value.en, /US\$111/);
  assert.match(currentFee.value.en, /base amounts are unchanged/);
  assert.match(additionalFees.value.en, /late cancellation US\$44/);
  assert.match(additionalFees.value.en, /covering spring 2027 sittings/);
  assert.match(additionalFees.value.zh, /适用至 2027 年 6 月/);
  assert.ok(!sat.facts.some((fact) => fact.label.en === "Spring 2027 fees"));
  const sourceById = new Map(data.sources.map((source) => [source.id, source]));
  assert.equal(sourceById.get("sat-international-fees").verifiedAt, "2026-11-21");
  assert.equal(sourceById.get("sat-structure").verifiedAt, "2026-08-04");
  assert.match(sourceById.get("sat-international-fees").note.en, /not a newly increased base amount/);
  const dates = new Map(sat.dates.map((date) => [date.id, date]));
  assert.equal(dates.get("sat-1-registration").status, "historical");
  assert.equal(dates.get("sat-1-exam").status, "historical");
  assert.equal(dates.get("sat-2-exam").status, "historical");
  assert.equal(dates.get("sat-5-exam").date, "2026-12-05");
  assert.equal(dates.get("sat-5-registration").date, "2026-11-20");
  assert.match(dates.get("sat-5-registration").note.en, /2026-11-24/);
  const text = visibleText(await readRoute("/assessments/sat", data));
  for (const pattern of [
    /Additional fees through June 2027/,
    /US\$68 test fee plus a US\$43 international fee totals US\$111/,
    /changing the test center US\$34; cancellation US\$34; late cancellation US\$44/,
    /not a guarantee of bookable centers or remaining seats/,
    /does not confirm bookable mainland-China seats/,
    /not an official policy publication date/,
  ]) assert.match(text, pattern);
  assert.doesNotMatch(text, /International fees through December 2026|has not published spring 2027 fees/);
});

test("static NTU ties the Gaokao-category deadline to the current 2027 official PDF", async () => {
  const data = await loadStaticData();
  const guide = data.destinationGuides.find((record) => record.id === "destination-singapore-undergraduate-mathematics");
  assert.equal(guide.lastVerified, "2026-11-21");
  const source = data.sources.find((record) => record.id === "sg-ntu-international-minimum-subjects-2027");
  assert.equal(source.verifiedAt, "2026-11-21");
  assert.match(source.url, /emsr_intnl\.pdf/);
  const text = visibleText(await readRoute("/destinations/singapore-undergraduate-mathematics-admissions", data));
  assert.match(text, /explicitly lists 15 October 2026–19 March 2027 for the PRC Gao Kao category/);
  assert.match(text, /no relaxation is inferred/);
  assert.match(text, /a good senior-high advanced Mathematics grade/);
});

test("static NTU qualification branches retain optional-test and no-guarantee boundaries", async () => {
  const data = await loadStaticData();
  const guide = data.destinationGuides.find((record) => record.id === "destination-singapore-undergraduate-mathematics");
  assert.equal(guide.lastVerified, "2026-11-21");
  const section = guide.sections.find((record) => record.id === "sg-ntu-current-gaokao-route");
  assert.equal(section.tables[0].rows.length, 3);
  const rows = section.tables[0].rows;
  assert.match(rows[0].cells[1].en, /80%.*CSSD/);
  assert.match(rows[1].cells[1].en, /within three days of release/);
  assert.match(rows[2].cells[1].en, /unable to sit Gaokao who have good High School Graduation results/);
  assert.match(rows[2].cells[1].en, /not a general opt-out waiver/);
  const bullets = section.bullets.map((record) => record.en).join(" ");
  assert.match(bullets, /at least five AP Tests, each scored 4 or 5/);
  assert.match(bullets, /either Gaokao results or Gao 1 and Gao 2 transcripts/);
  assert.match(bullets, /non-Engineering and non-Science programmes/);
  assert.match(bullets, /cannot stand alone/);
  const sourceById = new Map(data.sources.map((record) => [record.id, record]));
  assert.equal(sourceById.get("sg-ntu-gaokao-2027").url, "https://www.ntu.edu.sg/admissions/undergraduate/admissions/undergraduate/admission-guide/international-qualifications/prc-gaokao");
  assert.equal(sourceById.get("sg-ntu-gaokao-2027").verifiedAt, "2026-11-10");
  assert.notEqual(sourceById.get("sg-nus-gaokao-2026").verifiedAt, "2026-11-10");
  const html = await readRoute("/destinations/singapore-undergraduate-mathematics-admissions", data);
  assert.match(visibleText(html), /not establish an extension, reopening or reduction in mathematics prerequisites/);
});

test("static AP China warnings distinguish the elapsed original deadline from a new policy", async () => {
  const data = await loadStaticData();
  for (const id of ["ap-precalculus", "ap-calculus-ab", "ap-calculus-bc", "ap-statistics"]) {
    const project = data.projects.find((record) => record.id === id);
    assert.equal(project.lastVerified, id === "ap-calculus-ab" ? "2026-11-28" : "2026-11-09");
    const text = visibleText(await readRoute(`/courses/${id}`, data));
    assert.match(text, /报名缴费已截止|registration and payment have closed/i);
    assert.match(text, /12:00 noon Beijing time on 9 November 2026/);
    assert.match(text, /1 December|December 1/);
    assert.doesNotMatch(text, /student registration is open|subject confirmation are now open/);
  }
  const sourceById = new Map(data.sources.map((record) => [record.id, record]));
  assert.equal(sourceById.get("ap-china-registration-2027").verifiedAt, "2026-11-09");
  assert.notEqual(sourceById.get("ap-china-student-handbook-2027").verifiedAt, "2026-11-09");
});

test("static MTFC confirms submission deadlines without widening eligibility or AI permission", async () => {
  const data = await loadStaticData();
  const mtfc = data.projects.find((project) => project.id === "modeling-the-future-challenge");
  assert.equal(mtfc.lastVerified, "2026-12-06");
  for (const [id, day] of [
    ["mtfc-scenario-due-2026", "2026-12-07"],
    ["mtfc-project-report-due-2027", "2027-03-01"],
    ["mtfc-finals-materials-due-2027", "2027-04-05"],
  ]) {
    const submission = mtfc.dates.find((date) => date.id === id);
    assert.ok(submission, `missing MTFC deadline ${id}`);
    assert.equal(submission.date, day);
    assert.equal(submission.time, "12:00");
    assert.equal(submission.timezone, "America/Los_Angeles");
    assert.equal(submission.status, "confirmed");
    assert.ok(submission.sourceIds.includes("mtfc-rules-2026-27"));
    assert.ok(submission.sourceIds.includes("mtfc-timeline-2026-27"));
  }
  const deadline = mtfc.dates.find((date) => date.id === "mtfc-registration-close-2026");
  assert.equal(deadline.date, "2026-11-08");
  assert.equal(deadline.time, undefined);
  assert.equal(deadline.timezone, undefined);
  assert.equal(deadline.status, "conflict");
  assert.ok(deadline.sourceIds.includes("mtfc-registration-current"));
  assert.ok(deadline.sourceIds.includes("mtfc-ics-entry-2026-27"));
  assert.match(deadline.note.en, /November 8 at 23:59 Pacific/);
  assert.match(deadline.note.en, /November 7 at 23:59 PST/);
  assert.match(deadline.note.en, /Both show registration is closed/);
  assert.match(deadline.note.en, /does not establish the actual closure time/);
  const sourceById = new Map(data.sources.map((source) => [source.id, source]));
  for (const id of ["mtfc-rules-2026-27", "mtfc-registration-current", "mtfc-ics-entry-2026-27"]) {
    assert.equal(sourceById.get(id).verifiedAt, "2026-12-06");
  }
  assert.equal(sourceById.get("mtfc-timeline-2026-27").verifiedAt, "2026-08-25");
  const scenario = mtfc.sections.find((section) => section.id === "scenario-submission-2026-27");
  assert.ok(scenario);
  const scenarioTable = scenario.tables[0];
  for (const [label, statement] of [
    ["Closing time and team roster", /December 7, 2026 at noon Pacific, or December 8 at 04:00 in Beijing.*all team members must be registered and listed/],
    ["Scenario Quest Response", /electronically in ICS as a PDF or Microsoft Word document.*do not allow late Scenario Quest submissions/],
    ["Project Proposal", /require a Project Proposal; if the team advances, its later topic need not match that proposal/],
    ["Waivers", /Each team member and the team coach must submit a completed waiver form.*ICS Dashboard/],
  ]) {
    const row = scenarioTable.rows.find((entry) => entry.cells[0].en === label);
    assert.ok(row, `missing MTFC checklist row ${label}`);
    assert.match(row.cells[1].en, statement);
    assert.ok(row.sourceIds.includes("mtfc-rules-2026-27"));
  }
  assert.match(scenarioTable.note.en, /applies only to eligible registered teams/);
  assert.match(scenarioTable.note.en, /No ICS account was accessed/);
  const current = sourceById.get("mtfc-process-guide-2026");
  const historical = sourceById.get("mtfc-process-guide");
  assert.equal(current.url, "https://www.mtfchallenge.org/wp-content/uploads/2026/09/Actuarial-Process-Guide-2026.pdf");
  assert.match(current.note.en, /does not establish a new policy or a 2026 edition/);
  assert.match(current.note.en, /does not replace current eligibility, page-limit, or AI rules/);
  assert.match(historical.url, /2024\/07\/MTFC-Actuarial-Process-Guide-2024-FINAL-min\.pdf/);
  assert.equal(historical.kind, "official-archive");
  assert.match(historical.label.en, /historical 2024 link/);
  assert.match(sourceById.get("mtfc-registration-current").note.en, /No account or current challenge content was accessed/);
  assert.match(sourceById.get("mtfc-ics-entry-2026-27").note.en, /does not establish eligibility for students in every region/);
  const china = mtfc.facts.find((fact) => fact.label.en === "Access for students in China");
  assert.match(china.value.en, /attending ordinary schools in China who are neither U\.S\. citizens nor U\.S\. permanent residents have no formal entry route/);
  assert.match(china.value.en, /U\.S\. citizens or permanent residents studying in China may enter/);
  const ai = mtfc.sections.find((section) => section.id === "integrity-ai");
  const aiText = ai.bullets.map((bullet) => bullet.en).join(" ");
  for (const pattern of [
    /AI may assist preliminary Risk Infographic design and presentation layout based on the team's own report content/,
    /Unedited AI-generated slides may not be submitted directly/,
    /AI may not write presentation scripts or Q&A answers/,
    /AI may not generate, draft, edit, rewrite, or paraphrase the Scenario Response, Project Proposal, or Project Report/,
    /This does not relax the prohibitions/,
  ]) assert.match(aiText, pattern);
  const html = await readRoute("/modeling/modeling-the-future-challenge", data);
  const text = visibleText(html);
  assert.match(html, /id="scenario-submission-2026-27"/);
  assert.match(text, /Submit the Scenario Quest Response electronically in ICS as a PDF or Microsoft Word document/);
  assert.match(text, /Each team member and the team coach must submit a completed waiver form/);
  assert.match(text, /December 8 at 04:00 in Beijing/);
  assert.match(html, /data-resource-id="mtfc-actuarial-process-guide-current-resource"/);
  assert.match(html, /data-resource-id="mtfc-actuarial-process-guide-resource"/);
  assert.match(text, /account-only tasks are not presented as a public paper archive/);
  assert.match(text, /no account or current challenge content was accessed in this check/);
  assert.match(text, /metadata still names 2024/);
  const gaimme = await readRoute("/modeling/gaimme-school-modeling-project", data);
  assert.match(gaimme, /data-resource-id="mtfc-actuarial-process-guide-resource"/);
  assert.doesNotMatch(gaimme, /data-resource-id="mtfc-actuarial-process-guide-current-resource"/);
});

test("static League 2026 notice preserves historical review dates and unpublished scores", async () => {
  const data = await loadStaticData();
  const league = data.projects.find((project) => project.id === "china-league");
  assert.equal(league.lastVerified, "2026-11-04");
  const contest = league.dates.find((date) => date.id === "china-league-2026-date");
  assert.equal(contest.date, "TBD");
  assert.equal(contest.status, "pending");
  const review = league.dates.find((date) => date.id === "china-league-2026-first-prize-review");
  assert.equal(review.date, "2026-10-14");
  assert.equal(review.endDate, "2026-10-21");
  assert.equal(review.status, "historical");
  const text = visibleText(await readFile(path.join(outputDirectory, "competition-china-league.html"), "utf8"));
  assert.match(text, /2026 First Prize public-review window has ended/);
  assert.match(text, /no numerical cutoffs, recipient count or CMO selection roster/);
  assert.match(text, /not an unheld contest or open registration/);
  assert.doesNotMatch(text, /latest entry.*remains the 2025 First Prize roster/);
  const source = data.sources.find((record) => record.id === "cms-league-2026-first-prize-notice");
  assert.equal(source.url, "https://www.cms.org.cn/article/1525.html");
  assert.match(source.note.en, /not a new November announcement/);
});

test("static AMC pages link MAA's current potential-host list without implying open seats", async () => {
  for (const slug of ["amc-8", "amc-10", "amc-12"]) {
    const html = await readFile(path.join(outputDirectory, `competition-${slug}.html`), "utf8");
    const text = visibleText(html);
    assert.match(html, /docs\.google\.com\/spreadsheets\/d\/16mX4qHvr4EEQviRwxSq7JzE3baYCZcFgHYZvTQyPHDo/);
    assert.match(text, /MAA 2026–27 AMC public competition-site listing/);
    assert.match(text, /居住地 IGL/);
    if (slug === "amc-8") {
      assert.match(text, /Listing does not guarantee a place or provide individual registration/);
    } else {
      assert.match(text, /It is not individual registration or a deadline extension/);
      assert.match(text, /Additional-bundle deadlines are for registered sites/);
    }
  }
  assert.match(visibleText(await readFile(path.join(outputDirectory, "sources.html"), "utf8")), /Listing does not guarantee a place, extend a deadline or authorise cross-region entry/);
});

test("static HiMCM and MidMCM pages expose the official Summary Sheet template", async () => {
  for (const slug of ["himcm", "midmcm"]) {
    const html = await readFile(path.join(outputDirectory, `modeling-${slug}.html`), "utf8");
    const text = visibleText(html);
    assert.match(html, /contest\.comap\.org\/highschool\/contests\/himcm\/flyers\/HiMCM_Summary\.docx/);
    assert.match(text, /Official HiMCM \/ MidMCM Summary Sheet Word template/);
    assert.match(text, /Word file is not a substitute for the required PDF/);
  }
});

test("static HMMT November timetable preserves venues, EST and the February pending boundary", async () => {
  const data = await loadStaticData();
  const hmmt = data.projects.find((project) => project.id === "hmmt");
  assert.equal(hmmt.lastVerified, "2026-11-28");
  assert.equal(hmmt.facts.find((fact) => fact.label.en === "November detailed timetable")?.status, "confirmed");
  assert.equal(hmmt.facts.find((fact) => fact.label.en === "February detailed timetable")?.status, "pending");
  const html = await readFile(path.join(outputDirectory, "competition-hmmt.html"), "utf8");
  const text = visibleText(html);
  for (const pattern of [
    /November 2026 on-site schedule revised/,
    /November 6 · Assigned locations/,
    /17:00–22:00/,
    /07:45–08:30/,
    /14:50–16:35/,
    /18:00–18:55/,
    /EST \(UTC−05:00\)/,
    /Beijing is 13 hours ahead/,
    /Round slots include administration, not just working time/,
    /February 2027's detailed timetable remains pending/,
    /Self-proctoring and alternative testing times are not allowed/,
  ]) assert.match(text, pattern);
  assert.match(html, /https:\/\/www\.hmmt\.org\/www\/tournaments\/schedule/);
  assert.doesNotMatch(text, /current page shows an older example timetable only/);
});

test("static HMMT current arrivals exclude old HTML-only details while retaining their history", async () => {
  const data = await loadStaticData();
  const hmmt = data.projects.find((project) => project.id === "hmmt");
  const current = hmmt.sections.find((section) => section.id === "november-2026-timetable");
  const currentRows = current.tables[0].rows.map((row) => row.cells.map((cell) => cell.en).join(" | "));
  assert.match(currentRows.find((row) => row.includes("Friday events")), /November 6 · Assigned locations \| Friday events \| 17:00–22:00/);
  assert.match(currentRows.find((row) => row.includes("Awards")), /November 7 · Assigned locations \| Awards \| 18:00–18:55/);
  assert.doesNotMatch(currentRows.join(" "), /MIT Lobby 13|17:45–19:00|SC B\/C/);
  const friday = hmmt.dates.find((date) => date.id === "hmmt-november-friday-events");
  assert.ok(friday);
  assert.equal(friday.date, "2026-11-06");
  assert.equal(friday.region.en, "Assigned locations; EST");
  assert.match(friday.note.en, /17:00–22:00/);
  assert.equal(hmmt.dates.some((date) => date.id === "hmmt-november-early-registration"), false);
  const history = hmmt.sections.find((section) => section.id === "november-2026-schedule-history");
  assert.match(JSON.stringify(history), /17:45–19:00, MIT Lobby 13/);
  assert.match(JSON.stringify(history), /Harvard SC B\/C/);
  assert.match(history.intro.en, /not current arrival instructions/);
  const source = data.sources.find((record) => record.id === "hmmt-schedule-season30");
  assert.equal(source.verifiedAt, "2026-11-04");
  assert.match(source.note.en, /This does not establish cancellation/);
  const html = await readFile(path.join(outputDirectory, "competition-hmmt.html"), "utf8");
  assert.match(visibleText(html), /Do not choose either PDF's early-registration time\/location without organizer confirmation/);
  const calendar = await readFile(path.join(outputDirectory, "calendar.html"), "utf8");
  assert.match(calendar, /data-event-id="hmmt-november-friday-events"/);
  assert.doesNotMatch(calendar, /data-event-id="hmmt-november-early-registration"/);
  const sources = await readFile(path.join(outputDirectory, "sources.html"), "utf8");
  assert.match(visibleText(sources), /This does not establish cancellation/);
});

test("static HMMT records brochure conflicts without selecting a definitive early-registration slot", async () => {
  const data = await loadStaticData();
  const hmmt = data.projects.find((project) => project.id === "hmmt");
  const conflict = hmmt.facts.find((fact) => fact.label.en === "November early registration / brochure conflict");
  assert.equal(conflict?.status, "conflict");
  assert.deepEqual(new Set(conflict.sourceIds), new Set(["hmmt-november-2026-friday-brochure", "hmmt-november-2026-tournament-brochure"]));
  for (const pattern of [/17:45–19:00 in Lobby 13/, /18:00–19:00 in Lobby 10/, /do not match the 2026 calendar/, /Organizer clarification is pending/]) {
    assert.match(conflict.value.en, pattern);
  }
  assert.equal(hmmt.dates.find((date) => date.id === "hmmt-november-2026")?.date, "2026-11-07");
  assert.equal(hmmt.dates.some((date) => /early registration/i.test(date.label.en)), false);
  assert.doesNotMatch(JSON.stringify(hmmt.dates), /17:45–19:00|18:00–19:00|Lobby 13|Lobby 10/);
  for (const [id, filename] of [
    ["hmmt-november-2026-friday-brochure", "HMMT_November_2026_FNE_Brochure.pdf"],
    ["hmmt-november-2026-tournament-brochure", "HMMT_November_2026_Brochure.pdf"],
  ]) {
    const source = data.sources.find((record) => record.id === id);
    assert.equal(source?.url, `https://hmmt-archive.s3.amazonaws.com/brochures/${filename}`);
    assert.equal(source.verifiedAt, "2026-11-04");
    assert.ok(hmmt.sourceIds.includes(id));
  }
  const html = await readFile(path.join(outputDirectory, "competition-hmmt.html"), "utf8");
  const text = visibleText(html);
  for (const pattern of [
    /official brochures conflict on early registration/,
    /Friday November 7 and Saturday November 8/,
    /not new tournament dates or confirmed check-in instructions/,
    /not inherently conflicting/,
    /remains in the Friday brochure, not removed from every official source/,
  ]) assert.match(text, pattern);
  assert.match(html, /HMMT_November_2026_FNE_Brochure\.pdf/);
  assert.match(html, /HMMT_November_2026_Brochure\.pdf/);
});

test("static Yau mathematics dates distinguish semifinal and global-finalist public review", async () => {
  const data = await loadStaticData();
  const yau = data.projects.find((project) => project.id === "yau-high-school-math-award");
  assert.equal(yau.lastVerified, "2026-12-09");
  const dateById = new Map(yau.dates.map((item) => [item.id, item]));
  for (const [id, start, end] of [
    ["yau-math-2026-registration", "2026-07-01", "2026-09-15"],
    ["yau-math-2026-regional", "2026-10-01", "2026-11-08"],
    ["yau-math-2026-semifinal-public-review", "2026-10-28", "2026-11-03"],
    ["yau-math-2026-semifinal", "2026-11-07", "2026-11-08"],
    ["yau-math-2026-public-review", "2026-11-13", "2026-11-19"],
    ["yau-math-2026-asia-public-review", "2026-11-17", "2026-11-23"],
    ["yau-math-2026-north-america-public-review", "2026-11-19", "2026-11-25"],
    ["yau-math-2026-final", "2026-12-05", "2026-12-06"],
  ]) assert.deepEqual([dateById.get(id)?.date, dateById.get(id)?.endDate], [start, end], id);
  assert.equal(dateById.get("yau-math-2026-registration").status, "historical");
  assert.equal(yau.dates.some((item) => item.date === "2026-11-03" && item.endDate === "2026-11-10"), false);
  const html = await readFile(path.join(outputDirectory, "research-yau-high-school-mathematics-award.html"), "utf8");
  const text = visibleText(html);
  for (const pattern of [
    /On November 13 the organizer announced 72 mainland-China finalist teams/,
    /finalist teams must submit final reports and defense slides in English/,
    /November 5 semifinal list is not a global-finalist announcement/,
    /consolidated mainland-China semifinal list on November 5/,
    /calendar window alone does not establish finalist status/,
    /This is not a global-finalist announcement/,
    /Each team has 35 minutes: a 15-minute presentation and 20-minute Q&A/,
    /Students must attend in person or lose award eligibility/,
    /Near Zhejiang University's Zijingang Campus; not confirmed as on-campus/,
    /assigned days, times and precise venues await final regional notices/,
    /15 September, 24:00/,
    /no extension, late-entry, or reopening notice was found/,
  ]) assert.match(text, pattern);
  assert.match(html, /https:\/\/www\.yau-awards\.com\/show-86-63\.html/);
  assert.match(html, /https:\/\/www\.yau-awards\.com\/show-86-64\.html/);
  const listSource = data.sources.find((record) => record.id === "research-yau-semifinal-list-2026");
  assert.equal(listSource.url, "https://www.yau-awards.com/show-86-64.html");
  assert.match(listSource.note.en, /Published November 5, 2026/);
  const overseasSource = data.sources.find((record) => record.id === "research-yau-overseas-finalists-2026");
  assert.equal(overseasSource.url, "https://www.yau-awards.com/show-86-66.html");
  assert.equal(overseasSource.verifiedAt, "2026-11-19");
  assert.match(overseasSource.note.en, /Updated November 19, 2026/);
  assert.match(text, /Eleven Asian-region teams across all subjects, including two mathematics teams/);
  assert.match(text, /North[\s\S]*American review ran[\s\S]*November 19[\s\S]*25[\s\S]*24:00[\s\S]*Beijing time/i);
  assert.match(text, /does not extend the mainland-China November 13–19 review window or reopen registration/);
  assert.doesNotMatch(text, /no 2026 global-finalist notice was found/);
  const northAmerica = yau.sections.find((section) => section.id === "global-finalists-2026").tables[0].rows.find((row) => row.cells[0].en.startsWith("North America"));
  assert.equal(northAmerica.status, undefined);
  assert.match(northAmerica.cells[1].en, /4 teams/);
  assert.match(html, /https:\/\/www\.yau-awards\.com\/show-86-66\.html/);
  assert.equal(data.sources.find((record) => record.id === "research-yau-semifinals-2026").verifiedAt, "2026-11-02");
  assert.doesNotMatch(html, /href=["']https?:\/\/(?:www\.)?yau-awards\.science/);
});

test("static Noether 2026 page links the results and keeps award counts separate from cutoffs", async () => {
  const html = await readFile(path.join(outputDirectory, "competition-yau-noether-mathematics-award.html"), "utf8");
  const text = visibleText(html);
  assert.match(text, /2026 winners announced/);
  assert.match(text, /1 Gold, 4 Silver, 5 Bronze and 5 Merit/);
  assert.match(text, /Counts are taken from the list published on 26 October/);
  assert.match(text, /Raw scores and score cutoffs are not published/);
  assert.match(html, /yau-girls-contest\.tsinghua\.edu\.cn\/info\/1012\/1062\.htm/);
  assert.doesNotMatch(text, /eligibility review is under way|finalists will be notified/);
});

test("2026 SMC raw boundaries preserve years, progression eligibility and official paper links", async () => {
  const data = await loadStaticData();
  const rows = data.thresholds.filter((row) => row.projectId === "smc" && row.year === "2026");
  assert.equal(rows.length, 5);
  for (const [metric, value] of [["Bronze cutoff", "41"], ["Silver cutoff", "54"], ["Gold cutoff", "71"], ["Senior Kangaroo qualification cutoff", "71"], ["BMO1 qualification cutoff", "101"]]) {
    const row = rows.find((item) => item.metric.en === metric);
    assert.equal(row?.value, value, metric);
    assert.equal(row?.maxScore, "125", metric);
  }
  assert.equal(data.thresholds.find((row) => row.projectId === "smc" && row.year === "2025" && row.metric.en === "Gold cutoff")?.value, "72");
  for (const [project, value] of [["senior-kangaroo", "71"], ["bmo1", "101"]]) {
    const row = data.thresholds.find((item) => item.projectId === project && item.year === "2026" && item.sitting === "SMC qualification");
    assert.equal(row?.value, value);
    assert.equal(row?.maxScore, "125");
  }
  const html = await readFile(path.join(outputDirectory, "competition-smc.html"), "utf8");
  assert.match(visibleText(html), /UK schools only/);
  assert.match(html, /SMC_2026_Paper-2\.pdf/);
  assert.match(html, /SMC_2026_Solutions\.pdf/);
});

test("static COMC page distinguishes current materials, historical capacity and withdrawn release times", async () => {
  const html = await readFile(path.join(outputDirectory, "competition-comc.html"), "utf8");
  const text = visibleText(html);
  assert.match(text, /2026 registration closed/);
  assert.match(text, /Historical OWC snapshot/);
  assert.match(text, /Official 2026 English and Chinese papers added/);
  assert.match(text, /Earlier materials notice — historical/);
  assert.match(html, /https:\/\/cms\.math\.ca\/wp-content\/uploads\/2026\/11\/COMC-2026-Problems-en\.pdf/);
  assert.match(html, /https:\/\/cms\.math\.ca\/wp-content\/uploads\/2026\/11\/COMC-2026-Problems-zh\.pdf/);
  assert.match(text, /First capture is not a claimed publication date/);
  assert.doesNotMatch(text, /Registered schools: check your materials/);
  assert.match(text, /retained only as a historical record/);
  assert.match(text, /Contest complete; preliminary scores expected in December/);
  assert.match(text, /marking is underway at (?:several )?Canadian universities/i);
  assert.match(text, /Official solutions are not yet available/i);
  assert.match(text, /final results, raw-score boundaries and later invitations remain unpublished/);
  assert.match(text, /October 30 at 04:00 China Standard Time/);
  assert.match(text, /Canada's prepaid waybill/);
  assert.doesNotMatch(text, /School registration is open|Independent-student entry is now open|Schools in China can now register|The home page gives October 29 at 16:00 EDT/);
});

const requiredAssets = [
  "assets/site.css",
  "assets/data.js",
  "assets/static-site.js",
  "assets/engagement.js",
];

const trackRoutes = {
  competition: "competitions",
  modeling: "modeling",
  research: "research",
  summer: "summer",
  curriculum: "courses",
  assessment: "assessments",
};

const trackPrefixes = {
  competition: "competition",
  modeling: "modeling",
  research: "research",
  summer: "summer",
  curriculum: "course",
  assessment: "assessment",
};

const requiredCoreRoutes = [
  "/",
  "/catalog",
  "/programs",
  "/courses-tests",
  "/competitions",
  "/university-competitions",
  "/modeling",
  "/research",
  "/journals",
  "/summer",
  "/courses",
  "/assessments",
  "/destinations",
  "/universities",
  "/official-sites",
  "/syllabi",
  "/past-papers",
  "/competition-results",
  "/course-scores",
  "/assessment-scores",
  "/competition-calendar",
  "/course-calendar",
  "/assessment-calendar",
  "/competition-compare",
  "/course-compare",
  "/assessment-compare",
  "/planner",
  "/sources",
  "/resources",
];

function decodeEntities(value) {
  return value
    .replaceAll("&nbsp;", " ")
    .replaceAll("&amp;", "&")
    .replaceAll("&lt;", "<")
    .replaceAll("&gt;", ">")
    .replaceAll("&quot;", '"')
    .replaceAll("&#39;", "'")
    .replace(/&#(\d+);/g, (_, code) => String.fromCodePoint(Number(code)))
    .replace(/&#x([\da-f]+);/gi, (_, code) => String.fromCodePoint(Number.parseInt(code, 16)));
}

function visibleText(html) {
  return decodeEntities(
    html
      .replace(/<script\b[\s\S]*?<\/script>/gi, " ")
      .replace(/<style\b[\s\S]*?<\/style>/gi, " ")
      .replace(/<!--([\s\S]*?)-->/g, " ")
      .replace(/<[^>]+>/g, " ")
      .replace(/\s+/g, " ")
      .trim(),
  );
}

function attributeValues(html, element, attribute) {
  const values = [];
  const elementPattern = new RegExp(`<${element}\\b[^>]*>`, "gi");
  const attributePattern = new RegExp(`\\b${attribute}\\s*=\\s*(["'])(.*?)\\1`, "i");
  for (const match of html.matchAll(elementPattern)) {
    const attributeMatch = match[0].match(attributePattern);
    if (attributeMatch) values.push(decodeEntities(attributeMatch[2].trim()));
  }
  return values;
}

function tagAttribute(tag, name) {
  const escapedName = name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const match = tag.match(new RegExp(`\\b${escapedName}\\s*=\\s*(["'])(.*?)\\1`, "i"));
  return match ? decodeEntities(match[2].trim()) : undefined;
}

function calendarEntries(html) {
  return [...html.matchAll(/<article\b[^>]*>/gi)]
    .map((match) => match[0])
    .filter((tag) => tagAttribute(tag, "data-event-id"))
    .map((tag) => ({
      eventId: tagAttribute(tag, "data-event-id"),
      projectId: tagAttribute(tag, "data-project-id"),
      track: tagAttribute(tag, "data-track"),
      status: tagAttribute(tag, "data-status"),
      date: tagAttribute(tag, "data-date"),
      endDate: tagAttribute(tag, "data-end-date"),
      period: tagAttribute(tag, "data-calendar-period"),
    }));
}

function localDateString(value = new Date()) {
  const local = new Date(value.getTime() - value.getTimezoneOffset() * 60_000);
  return local.toISOString().slice(0, 10);
}

function isExternalReference(reference) {
  return /^[a-z][a-z\d+.-]*:/i.test(reference) || reference.startsWith("//");
}

function referencePath(reference) {
  const withoutFragment = reference.split("#", 1)[0];
  return withoutFragment.split("?", 1)[0];
}

function resolveLocalReference(sourceFile, reference) {
  const pathname = referencePath(reference);
  let decoded;
  try {
    decoded = decodeURIComponent(pathname);
  } catch {
    assert.fail(`${path.basename(sourceFile)} contains an invalid encoded path: ${reference}`);
  }

  const target = path.resolve(path.dirname(sourceFile), decoded.replaceAll("/", path.sep));
  const relativeToOutput = path.relative(outputDirectory, target);
  assert.ok(
    relativeToOutput === "" || (!relativeToOutput.startsWith("..") && !path.isAbsolute(relativeToOutput)),
    `${path.basename(sourceFile)} links outside the static export: ${reference}`,
  );
  return target;
}

function projectRoute(project) {
  const base = trackRoutes[project.track];
  assert.ok(base, `unknown project track '${project.track}' for ${project.id}`);
  return `/${base}/${project.slug}`;
}

function projectFile(project) {
  const prefix = trackPrefixes[project.track];
  assert.ok(prefix, `unknown project track '${project.track}' for ${project.id}`);
  return `${prefix}-${project.slug}.html`;
}

function journalRoute(journal) {
  return `/journals/${journal.slug}`;
}

function journalFile(journal) {
  return `journal-${journal.slug}.html`;
}

function assertUniqueIds(records, label) {
  const ids = records.map((record) => record.id);
  assert.equal(new Set(ids).size, ids.length, `${label} contains duplicate IDs`);
}

async function htmlInventory() {
  const entries = await readdir(outputDirectory, { withFileTypes: true });
  return entries
    .filter((entry) => entry.isFile() && entry.name.endsWith(".html"))
    .map((entry) => path.join(outputDirectory, entry.name))
    .sort();
}

let staticDataPromise;
async function loadStaticData() {
  staticDataPromise ??= (async () => {
    const file = path.join(outputDirectory, "assets/data.js");
    const source = (await readFile(file, "utf8")).trim();
    const match = source.match(/^window\.MATHPATH_DATA\s*=\s*([\s\S]*?)\s*;?$/);
    assert.ok(match, "assets/data.js is not a window.MATHPATH_DATA assignment");

    let data;
    try {
      data = JSON.parse(match[1]);
    } catch (error) {
      assert.fail(`assets/data.js does not contain valid JSON: ${error.message}`);
    }

    for (const key of ["projects", "journals", "sources", "thresholds", "syllabi", "destinationGuides", "admissionRequirements", "universityCompetitions"]) {
      assert.ok(Array.isArray(data[key]), `static payload is missing the ${key} array`);
    }
    assert.ok(data.routeMap && typeof data.routeMap === "object" && !Array.isArray(data.routeMap), "static payload is missing routeMap");
    return data;
  })();
  return staticDataPromise;
}

async function readRoute(route, data) {
  const file = data.routeMap[route];
  assert.ok(file, `routeMap is missing ${route}`);
  return readFile(path.join(outputDirectory, file), "utf8");
}

test("static payload has valid IDs, references and route records", async () => {
  const data = await loadStaticData();
  const projectIds = new Set(data.projects.map((project) => project.id));
  const sourceIds = new Set(data.sources.map((source) => source.id));

  assert.ok(data.projects.length > 0, "static payload has no project records");
  assert.ok(data.journals.length > 0, "static payload has no journal records");
  assert.ok(data.destinationGuides.length > 0, "static payload has no destination guides");
  assert.ok(data.admissionRequirements.length > 0, "static payload has no admission requirement records");
  assert.ok(data.universityCompetitions.length >= 39, "static payload must retain the current 39-record university-competition baseline");
  assertUniqueIds(data.projects, "projects");
  assertUniqueIds(data.journals, "journals");
  assertUniqueIds(data.sources, "sources");
  assertUniqueIds(data.thresholds, "thresholds");
  assertUniqueIds(data.syllabi, "syllabi");
  assertUniqueIds(data.destinationGuides, "destination guides");
  assertUniqueIds(data.admissionRequirements, "admission requirements");
  assertUniqueIds(data.universityCompetitions, "university competitions");
  assert.equal(new Set(data.projects.map((project) => project.slug)).size, data.projects.length, "project slugs must be unique");
  assert.equal(new Set(data.journals.map((journal) => journal.slug)).size, data.journals.length, "journal slugs must be unique");
  assert.equal(new Set([...data.projects.map((record) => record.id), ...data.journals.map((record) => record.id)]).size, data.projects.length + data.journals.length, "projects and journals must not share IDs");
  assert.equal(new Set(data.syllabi.map((syllabus) => syllabus.slug)).size, data.syllabi.length, "syllabus slugs must be unique");
  assert.equal(new Set(data.destinationGuides.map((guide) => guide.slug)).size, data.destinationGuides.length, "destination slugs must be unique");

  for (const project of data.projects) {
    assert.ok(trackRoutes[project.track], `${project.id} has unknown track ${project.track}`);
    for (const sourceId of project.sourceIds) {
      assert.ok(sourceIds.has(sourceId), `${project.id} refers to missing source ${sourceId}`);
    }
    for (const alert of project.alerts ?? []) {
      assert.ok(alert.title?.zh && alert.title?.en && alert.body?.zh && alert.body?.en, `${project.id} has an incomplete bilingual alert`);
      assert.ok(alert.sourceIds?.length > 0, `${project.id} has an unsourced alert`);
      for (const sourceId of alert.sourceIds) {
        assert.ok(sourceIds.has(sourceId), `${project.id} alert refers to missing source ${sourceId}`);
      }
    }
    for (const relatedId of project.relatedIds ?? []) {
      assert.ok(projectIds.has(relatedId), `${project.id} refers to missing related project ${relatedId}`);
    }
  }

  for (const journal of data.journals) {
    assert.ok(journal.topicTags.length > 0, `${journal.id} has no mathematics topic`);
    assert.ok(journal.articleTypes.length > 0, `${journal.id} has no article type`);
    assert.ok(journal.facts.length > 0 && journal.sections.length > 0, `${journal.id} has no detailed content`);
    assert.ok(journal.sourceIds.length > 0 && journal.links.length > 0, `${journal.id} has no official submission source`);
    for (const sourceId of journal.sourceIds) {
      assert.ok(sourceIds.has(sourceId), `${journal.id} refers to missing source ${sourceId}`);
    }
    for (const projectId of journal.relatedProjectIds ?? []) {
      assert.ok(projectIds.has(projectId), `${journal.id} refers to missing related project ${projectId}`);
    }
    for (const link of journal.links) {
      assert.match(link.url, /^https:\/\//i, `${journal.id} contains a non-HTTPS official link: ${link.url}`);
    }
  }

  for (const threshold of data.thresholds) {
    assert.ok(projectIds.has(threshold.projectId), `${threshold.id} refers to missing project ${threshold.projectId}`);
    for (const sourceId of threshold.sourceIds) {
      assert.ok(sourceIds.has(sourceId), `${threshold.id} refers to missing source ${sourceId}`);
    }
  }

  for (const syllabus of data.syllabi) {
    assert.ok(projectIds.has(syllabus.projectId), `${syllabus.id} refers to missing project ${syllabus.projectId}`);
    assert.ok(syllabus.sources.length > 0, `${syllabus.id} has no official source`);
    for (const source of syllabus.sources) {
      assert.match(source.url, /^https:\/\//i, `${syllabus.id} contains a non-HTTPS source: ${source.url}`);
    }
  }

  for (const guide of data.destinationGuides) {
    for (const sourceId of guide.sourceIds) {
      assert.ok(sourceIds.has(sourceId), `${guide.id} refers to missing source ${sourceId}`);
    }
    for (const projectId of guide.relatedProjectIds) {
      assert.ok(projectIds.has(projectId), `${guide.id} refers to missing related project ${projectId}`);
    }
  }

  for (const requirement of data.admissionRequirements) {
    assert.ok(requirement.institution?.zh && requirement.institution?.en, `${requirement.id} has no bilingual institution name`);
    assert.ok(requirement.countryCode, `${requirement.id} has no country code`);
    assert.ok(Array.isArray(requirement.programs) && requirement.programs.length > 0, `${requirement.id} has no programme`);
    assert.ok(requirement.applicableCycle?.zh && requirement.applicableCycle?.en, `${requirement.id} has no bilingual applicable cycle`);
    assert.ok(requirement.sourceIds.length > 0, `${requirement.id} has no source`);
    assert.ok(requirement.projectIds.length > 0 || requirement.examLabels?.length > 0, `${requirement.id} identifies neither a project nor an examination`);
    for (const projectId of requirement.projectIds) {
      assert.ok(projectIds.has(projectId), `${requirement.id} refers to missing project ${projectId}`);
    }
    for (const sourceId of requirement.sourceIds) {
      assert.ok(sourceIds.has(sourceId), `${requirement.id} refers to missing source ${sourceId}`);
      const source = data.sources.find((record) => record.id === sourceId);
      assert.notEqual(source?.kind, "secondary-archive", `${requirement.id} relies on a secondary archive instead of an official source`);
    }
  }

  for (const source of data.sources) {
    assert.match(source.url, /^https:\/\//i, `${source.id} contains a non-HTTPS URL: ${source.url}`);
  }

  assert.deepEqual(data.routeFiles, data.routeMap, "routeFiles and routeMap must describe the same export");
  const routeEntries = Object.entries(data.routeMap);
  assert.equal(new Set(routeEntries.map(([route]) => route)).size, routeEntries.length, "routeMap contains duplicate routes");
  assert.equal(new Set(routeEntries.map(([, file]) => file)).size, routeEntries.length, "routeMap maps multiple routes to the same HTML file");
  for (const [route, file] of routeEntries) {
    assert.match(route, /^\//, `routeMap contains a non-rooted route: ${route}`);
    assert.match(file, /^[^/\\]+\.html$/i, `routeMap target must be a flat HTML filename: ${file}`);
  }
});

test("publishes the 2027 AIME policy change with a China-specific boundary", async () => {
  const data = await loadStaticData();
  const aime = data.projects.find((project) => project.id === "aime");
  const amc10 = data.projects.find((project) => project.id === "amc10");
  const amc12 = data.projects.find((project) => project.id === "amc12");
  assert.ok(aime && amc10 && amc12, "AIME or AMC project record is missing");

  const currentAimeEvents = aime.dates.filter((item) => item.status !== "historical");
  assert.equal(currentAimeEvents.filter((item) => item.id === "aime-2027-us-window").length, 1, "2027 AIME must have one US/Canada testing-window record");
  assert.equal(currentAimeEvents.some((item) => item.id === "aime1-2027" || item.id === "aime2-2027"), false, "retired 2027 AIME I/II events remain in the calendar data");
  assert.ok(aime.alerts?.some((alert) => alert.body.zh.includes("中国境内") && alert.body.en.includes("studying in China")), "AIME lacks the China-specific policy warning");

  const aimeText = visibleText(await readRoute(projectRoute(aime), data));
  for (const phrase of ["Pearson", "100", "85", "13 岁", "中国境内", "one attempt"]) {
    assert.ok(aimeText.includes(phrase), `AIME page is missing '${phrase}'`);
  }
  assert.equal(aimeText.includes("AIME I 是主场"), false, "AIME page still presents AIME I as the current primary sitting");
  assert.equal(aimeText.includes("Invitees normally sit AIME I"), false, "AIME page still presents AIME I as the current primary sitting in English");

  const amc10Text = visibleText(await readRoute(projectRoute(amc10), data));
  const amc12Text = visibleText(await readRoute(projectRoute(amc12), data));
  assert.ok(amc10Text.includes("100") && amc10Text.includes("local IGL"), "AMC 10 page does not distinguish the fixed US/Canada score from international IGL policy");
  assert.ok(amc12Text.includes("85") && amc12Text.includes("local IGL"), "AMC 12 page does not distinguish the fixed US/Canada score from international IGL policy");
});

test("routeMap exactly matches the flat HTML export", async () => {
  const output = await stat(outputDirectory);
  assert.ok(output.isDirectory(), `missing static export directory: ${outputDirectory}`);
  const data = await loadStaticData();

  for (const route of requiredCoreRoutes) {
    assert.ok(data.routeMap[route], `routeMap is missing required route ${route}`);
  }

  for (const asset of requiredAssets) {
    const assetStats = await stat(path.join(outputDirectory, asset));
    assert.ok(assetStats.isFile(), `missing static asset: ${asset}`);
    assert.ok(assetStats.size > 0, `static asset is empty: ${asset}`);
  }

  const actualFiles = (await htmlInventory()).map((file) => path.basename(file)).sort();
  const expectedFiles = Object.values(data.routeMap).sort();
  assert.deepEqual(actualFiles, expectedFiles, "flat HTML inventory does not exactly match routeMap");

  const nestedHtml = [];
  async function inspectDirectory(directory) {
    for (const entry of await readdir(directory, { withFileTypes: true })) {
      const fullPath = path.join(directory, entry.name);
      if (entry.isDirectory()) await inspectDirectory(fullPath);
      if (entry.isFile() && entry.name.endsWith(".html") && directory !== outputDirectory) {
        nestedHtml.push(path.relative(outputDirectory, fullPath));
      }
    }
  }
  await inspectDirectory(outputDirectory);
  assert.deepEqual(nestedHtml, [], `HTML pages must be flat; nested pages found: ${nestedHtml.join(", ")}`);
});

test("does not publish internal maintenance material", async () => {
  const data = await loadStaticData();
  assert.equal(data.routeMap["/maintenance"], undefined, "maintenance route is public");
  const gitignore = await readFile(path.resolve(testDirectory, "../.gitignore"), "utf8");
  assert.match(gitignore, /^\/private\/$/m, "private maintenance files are no longer ignored");
  for (const name of ["maintenance.html", "mathpath-update-maintenance-prompt.md"]) {
    const exposed = await stat(path.join(outputDirectory, name)).catch(() => null);
    assert.equal(exposed, null, `${name} is present in the public export`);
  }
  for (const file of await htmlInventory()) {
    const html = await readFile(file, "utf8");
    assert.doesNotMatch(html, /href=["'][^"']*maintenance(?:\.html)?["']/i, `${path.basename(file)} links to internal maintenance material`);
    assert.doesNotMatch(visibleText(html), /维护说明|Annual Maintenance Sources|maintenance entry points/i, `${path.basename(file)} exposes maintenance instructions`);
  }
  for (const asset of requiredAssets) {
    const contents = await readFile(path.join(outputDirectory, asset), "utf8");
    assert.doesNotMatch(contents, /mathpath-update-maintenance-prompt|内部资料：国际升学数学资料库全站更新维护 Prompt|private[\\/]mathpath/i, `${asset} exposes internal maintenance material`);
  }
  for (const route of ["/", "/calendar", "/sources", "/official-sites"]) {
    assert.doesNotMatch(await readRoute(route, data), /data-academic-integrity=/, `${route} has an out-of-context integrity notice`);
  }
});

test("exports private feedback controls and the engagement runtime", async () => {
  for (const file of await htmlInventory()) {
    const html = await readFile(file, "utf8");
    const turnstileConfigured = /data-turnstile-site-key=/.test(html);
    assert.equal((html.match(/data-static-component=["']engagement["']/g) ?? []).length, 1, `${path.basename(file)} has the wrong engagement module count`);
    assert.match(html, /data-engagement-helpful/, `${path.basename(file)} has no helpful control`);
    assert.doesNotMatch(html, /data-engagement-(?:site-visits|page-views)/, `${path.basename(file)} exposes private traffic totals`);
    assert.match(html, /data-feedback-dialog/, `${path.basename(file)} has no feedback dialog`);
    assert.match(html, /src=["']assets\/engagement\.js["']/, `${path.basename(file)} does not load engagement.js`);
    assert.doesNotMatch(html, /data-feedback-list|\/(?:v1\/admin|admin\/api)|管理后台登录/, `${path.basename(file)} exposes an administrator control`);
    if (turnstileConfigured) {
      assert.match(html, /data-turnstile-like/, `${path.basename(file)} has no like challenge container`);
      assert.match(html, /data-turnstile-feedback/, `${path.basename(file)} has no feedback challenge container`);
      const turnstileScripts = attributeValues(html, "script", "src").filter((src) => src.includes("challenges.cloudflare.com/turnstile/"));
      assert.ok(turnstileScripts.length <= 1, `${path.basename(file)} repeats the Turnstile script`);
      if (turnstileScripts.length) {
        assert.equal(turnstileScripts[0], "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit", `${path.basename(file)} uses the wrong Turnstile script`);
      }
    } else {
      assert.doesNotMatch(html, /data-turnstile-(?:like|feedback)|challenges\.cloudflare\.com\/turnstile/, `${path.basename(file)} loads Turnstile without a site key`);
    }
  }
  const runtime = await readFile(path.join(outputDirectory, "assets/engagement.js"), "utf8");
  assert.match(runtime, /\/v1\/view/);
  assert.match(runtime, /\/v1\/like/);
  assert.match(runtime, /\/v1\/feedback/);
  assert.match(runtime, /freshTurnstileToken\("like", likeTurnstileContainer\)/, "likes do not request a fresh Turnstile token");
  assert.match(runtime, /freshTurnstileToken\("feedback", feedbackTurnstileContainer\)/, "feedback does not request a fresh Turnstile token");
  assert.match(runtime, /turnstileToken/, "Turnstile tokens are not sent to the Worker");
  assert.match(runtime, /appearance: "interaction-only"/, "Turnstile challenges are not interaction-only");
  assert.match(runtime, /https:\/\/challenges\.cloudflare\.com\/turnstile\/v0\/api\.js\?render=explicit/, "the static runtime cannot load the official Turnstile API");
  assert.match(runtime, /if \(!turnstileSiteKey\) return null;/, "the static runtime does not keep Turnstile optional");
  assert.doesNotMatch(runtime, /\/(?:v1\/(?:admin|feedbacks|messages)|admin\/api)/, "browser runtime contains an administrator endpoint");
});

test("every project, syllabus and destination has its own complete detail page", async () => {
  const data = await loadStaticData();
  const projectById = new Map(data.projects.map((project) => [project.id, project]));

  for (const project of data.projects) {
    const route = projectRoute(project);
    assert.equal(data.routeMap[route], projectFile(project), `${project.id} has the wrong static filename`);
    const html = await readRoute(route, data);
    const text = visibleText(html);
    assert.match(html, new RegExp(`data-static-route=["']${route.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}["']`), `${project.id} has the wrong route marker`);
    assert.ok(text.includes(project.title.zh), `${projectFile(project)} is missing its Chinese title`);
    assert.ok(text.includes(project.title.en), `${projectFile(project)} is missing its English title`);
    assert.ok(text.includes("来源") && text.includes("Sources"), `${projectFile(project)} is missing bilingual source labeling`);
    assert.ok(text.includes("最后更新") && text.includes("Last updated"), `${projectFile(project)} is missing its page-level update stamp`);
    const integrityContext = project.track === "competition"
      ? "competition"
      : project.track === "modeling" || project.track === "research"
        ? "research"
        : project.track === "summer"
          ? "application"
          : "exam";
    assert.equal((html.match(/data-academic-integrity=/g) ?? []).length, 1, `${projectFile(project)} has the wrong integrity-notice count`);
    assert.match(html, new RegExp(`data-academic-integrity=["']${integrityContext}["']`), `${projectFile(project)} has the wrong integrity context`);
  }

  for (const syllabus of data.syllabi) {
    const project = projectById.get(syllabus.projectId);
    assert.ok(project, `${syllabus.id} has no project`);
    const route = `/syllabi/${syllabus.slug}`;
    const expectedFile = `${trackPrefixes[project.track]}-${syllabus.slug}-syllabus.html`;
    assert.equal(data.routeMap[route], expectedFile, `${syllabus.id} has the wrong static filename`);
    const html = await readRoute(route, data);
    const text = visibleText(html);
    assert.ok(text.includes(syllabus.title.zh), `${expectedFile} is missing its Chinese title`);
    assert.ok(text.includes(syllabus.title.en), `${expectedFile} is missing its English title`);
    assert.ok(text.includes("中文译文说明") && text.includes("Chinese translation"), `${expectedFile} is missing its translation note`);
    assert.ok(text.includes("官方原文与版本") && text.includes("Official sources and versions"), `${expectedFile} is missing official versioned sources`);
    assert.match(html, /href=["']https:\/\//i, `${expectedFile} has no direct HTTPS official source`);
    assert.doesNotMatch(html, /data-academic-integrity=/, `${expectedFile} duplicates the parent project integrity notice`);
  }

  for (const guide of data.destinationGuides) {
    const route = `/destinations/${guide.slug}`;
    const expectedFile = `destination-${guide.slug}.html`;
    assert.equal(data.routeMap[route], expectedFile, `${guide.id} has the wrong static filename`);
    const html = await readRoute(route, data);
    const text = visibleText(html);
    assert.ok(text.includes(guide.title.zh), `${expectedFile} is missing its Chinese title`);
    assert.ok(text.includes(guide.title.en), `${expectedFile} is missing its English title`);
    assert.ok(text.includes("仅数学相关要求") && text.includes("Mathematics only"), `${expectedFile} does not declare its mathematics-only scope`);
    assert.ok(text.includes("官方来源") && text.includes("Official sources"), `${expectedFile} is missing official sources`);
    assert.ok(text.includes("最后更新") && text.includes("Last updated"), `${expectedFile} is missing its page-level update stamp`);
  }
});

test("exports a separate journal directory and one complete page per publication", async () => {
  const data = await loadStaticData();
  assert.equal(data.journals.length, 16);
  assert.equal(data.routeMap["/journals"], "journals.html");

  const directoryHtml = await readRoute("/journals", data);
  assert.match(directoryHtml, /data-static-component=["']journal-directory["']/);
  assert.match(directoryHtml, /data-journal-filter=["']topic["']/);
  assert.match(directoryHtml, /data-journal-filter=["']review["']/);
  assert.match(directoryHtml, /data-journal-filter=["']fee["']/);
  assert.equal((directoryHtml.match(/data-academic-integrity=/g) ?? []).length, 1, "journals.html has the wrong integrity-notice count");
  assert.match(directoryHtml, /data-academic-integrity=["']publication["']/);
  assert.match(directoryHtml, /href=["']research-integrity\.html["']/);
  const declaredJournalIds = directoryHtml.match(/data-journal-ids=["']([^"']*)["']/)?.[1].split("|").filter(Boolean) ?? [];
  assert.deepEqual(new Set(declaredJournalIds), new Set(data.journals.map((journal) => journal.id)));

  for (const journal of data.journals) {
    const route = journalRoute(journal);
    const file = journalFile(journal);
    assert.equal(data.routeMap[route], file, `${journal.id} has the wrong journal filename`);
    assert.match(directoryHtml, new RegExp(`href=["']${file.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}["']`), `${file} is not linked from journals.html`);
    const html = await readRoute(route, data);
    const text = visibleText(html);
    assert.ok(text.includes(journal.title.zh) && text.includes(journal.title.en), `${file} is missing its bilingual title`);
    for (const label of ["主要主题与稿件类型", "投稿要点", "学生资格", "评审方式", "费用", "版权与许可", "官方投稿入口与材料", "最后更新"]) {
      assert.ok(text.includes(label), `${file} is missing ${label}`);
    }
    assert.match(html, /href=["']https:\/\//i, `${file} has no direct official HTTPS link`);
    assert.doesNotMatch(text, /加入规划器|Add to planner|研究节点|Research milestones/, `${file} is incorrectly treated as a project`);
    assert.equal((html.match(/data-academic-integrity=/g) ?? []).length, 1, `${file} has the wrong integrity-notice count`);
    assert.match(html, /data-academic-integrity=["']publication["']/, `${file} has the wrong integrity context`);
    assert.match(html, /href=["']research-integrity\.html["']/, `${file} does not link to the integrity guide`);
  }

  const mathematicalReflectionsHtml = await readRoute("/journals/mathematical-reflections", data);
  assert.match(mathematicalReflectionsHtml, /2026 年第 3 期题解/);
  assert.match(mathematicalReflectionsHtml, /mr_3_2026_solutions\.pdf/);

  const projectIds = new Set(data.projects.map((project) => project.id));
  for (const journal of data.journals) assert.ok(!projectIds.has(journal.id), `${journal.id} leaked into projects`);
  const runtime = await readFile(path.join(outputDirectory, "assets/static-site.js"), "utf8");
  assert.match(runtime, /data-static-component="journal-directory"/, "static journal filters are not initialized");
});

test("exports the mathematical research skills guide and its official materials", async () => {
  const data = await loadStaticData();
  assert.equal(data.routeMap["/research/skills"], "research-skills.html");
  const directoryHtml = await readRoute("/research", data);
  assert.match(directoryHtml, /href=["']research-skills\.html["']/);
  assert.equal((directoryHtml.match(/data-academic-integrity=/g) ?? []).length, 1, "research.html has the wrong integrity-notice count");
  assert.match(directoryHtml, /data-academic-integrity=["']research["']/);
  assert.match(directoryHtml, /href=["']research-integrity\.html["']/);

  const html = await readRoute("/research/skills", data);
  const text = visibleText(html);
  for (const label of ["掌握程度怎么判断", "项目可用", "从基础到独立项目的学习路径", "Python", "MATLAB", "LaTeX", "Git", "Zotero"]) {
    assert.ok(text.includes(label), `research-skills.html is missing ${label}`);
  }
  for (const host of ["docs.python.org", "matlabacademy.mathworks.com", "www.overleaf.com", "git-scm.com", "www.zotero.org"]) {
    assert.match(html, new RegExp(`href=["']https:\\/\\/${host.replaceAll(".", "\\.")}`), `missing official material from ${host}`);
  }
});

test("curricula, admissions tests and competitions remain separate", async () => {
  const data = await loadStaticData();
  const projectById = new Map(data.projects.map((project) => [project.id, project]));

  for (const track of ["competition", "curriculum", "assessment"]) {
    assert.ok(data.projects.some((project) => project.track === track), `no ${track} records were exported`);
  }

  for (const [route, track] of [
    ["/competitions", "competition"],
    ["/courses", "curriculum"],
    ["/assessments", "assessment"],
  ]) {
    const html = await readRoute(route, data);
    assert.match(html, new RegExp(`data-static-component=["']catalog["'][^>]*data-fixed-track=["']${track}["']`), `${route} is not fixed to ${track}`);
    const cardTracks = attributeValues(html, "article", "data-track");
    assert.ok(cardTracks.length > 0, `${route} has no project cards`);
    assert.ok(cardTracks.every((value) => value === track), `${route} contains a project card from another category`);
  }

  for (const [route, track] of [
    ["/competition-results", "competition"],
    ["/course-scores", "curriculum"],
    ["/assessment-scores", "assessment"],
    ["/competition-calendar", "competition"],
    ["/course-calendar", "curriculum"],
    ["/assessment-calendar", "assessment"],
    ["/competition-compare", "competition"],
    ["/course-compare", "curriculum"],
    ["/assessment-compare", "assessment"],
  ]) {
    const html = await readRoute(route, data);
    assert.match(html, new RegExp(`data-fixed-track=["']${track}["']`), `${route} is not fixed to ${track}`);
    for (const projectId of attributeValues(html, "tr", "data-project-id")) {
      assert.equal(projectById.get(projectId)?.track, track, `${route} contains ${projectId} from another category`);
    }
    for (const projectId of attributeValues(html, "article", "data-project-id")) {
      assert.equal(projectById.get(projectId)?.track, track, `${route} contains ${projectId} from another category`);
    }
  }

  const coursesText = visibleText(await readRoute("/courses", data));
  for (const label of ["College Board AP", "Cambridge International", "Pearson Edexcel International", "IB Mathematics"]) {
    assert.ok(coursesText.includes(label), `courses.html is missing curriculum system ${label}`);
  }

  for (const [id, file] of [
    ["ap-calculus-ab", "course-ap-calculus-ab.html"],
    ["ap-calculus-bc", "course-ap-calculus-bc.html"],
  ]) {
    const project = projectById.get(id);
    assert.ok(project, `missing ${id} curriculum record`);
    assert.equal(project.track, "curriculum", `${id} must be classified as a curriculum, not an admissions test`);
    assert.equal(data.routeMap[projectRoute(project)], file, `${id} must export as ${file}`);
    const pageText = visibleText(await readFile(path.join(outputDirectory, file), "utf8"));
    assert.ok(pageText.includes(project.title.zh) && pageText.includes(project.title.en), `${file} is missing its bilingual title`);
  }

  assert.ok(!Object.values(data.routeMap).includes("assessment-ap-calculus.html"), "obsolete combined AP assessment page is still exported");
});

test("keeps the static modeling catalog scoped to formal competitions", async () => {
  const data = await loadStaticData();
  const html = await readFile(path.join(outputDirectory, "modeling.html"), "utf8");
  const catalogTag = html.match(/<div\b[^>]*data-static-component=["']catalog["'][^>]*>/i)?.[0] ?? "";
  const scopedIds = catalogTag.match(/data-project-ids=["']([^"']*)["']/i)?.[1].split("|").filter(Boolean) ?? [];
  const expectedIds = data.projects
    .filter((project) => project.track === "modeling" && project.eligibilityTags.includes("modeling-competition"))
    .map((project) => project.id);
  assert.deepEqual(new Set(scopedIds), new Set(expectedIds));
  for (const project of data.projects.filter((item) => item.track === "modeling" && item.eligibilityTags.includes("modeling-open-project"))) {
    assert.ok(!scopedIds.includes(project.id), `${project.id} is inside the formal competition catalog scope`);
  }
  const runtime = await readFile(path.join(outputDirectory, "assets/static-site.js"), "utf8");
  assert.match(runtime, /root\.dataset\.projectIds/, "static catalog runtime ignores its declared project scope");
});

test("exports the IMMC 2026 final results and official Outstanding work", async () => {
  const data = await loadStaticData();
  const html = await readRoute("/modeling/immc", data);
  const text = visibleText(html);
  for (const value of [
    "2026 最终：68 队",
    "2026 final: 68 teams",
    "Team 2026033",
    "Shanghai High School International Division",
    "9（13.2%）",
    "9 (13.2%)",
  ]) assert.ok(text.includes(value), `modeling-immc.html is missing ${value}`);
  for (const href of [
    "https://immchallenge.org/wp-content/uploads/2026/08/2026_IMMC_Results.pdf",
    "https://immchallenge.org/wp-content/uploads/2026/08/2026033_Paper.pdf",
    "https://immchallenge.org/wp-content/uploads/2026/08/2026033_Presentation.pdf",
  ]) assert.ok(attributeValues(html, "a", "href").includes(href), `modeling-immc.html is missing ${href}`);
  assert.doesNotMatch(text, /待峰会公布|Pending summit/, "modeling-immc.html still presents the 2026 result as pending");
});

test("calendar exports begin in 2026 and archive elapsed milestones by end date", async () => {
  const data = await loadStaticData();
  const calendarStart = "2026-01-01";
  const isoDate = /^\d{4}-\d{2}-\d{2}$/;
  const today = localDateString();
  const routeTracks = new Map([
    ["/calendar", null],
    ["/competition-calendar", "competition"],
    ["/course-calendar", "curriculum"],
    ["/assessment-calendar", "assessment"],
  ]);
  const entriesByRoute = new Map();
  let confirmedHistoryCount = 0;

  for (const [route, fixedTrack] of routeTracks) {
    const html = await readRoute(route, data);
    const rootTag = html.match(/<div\b[^>]*data-static-component=(["'])calendar\1[^>]*>/i)?.[0];
    assert.ok(rootTag, `${route} has no calendar root`);
    assert.equal(tagAttribute(rootTag, "data-calendar-start"), calendarStart, `${route} has the wrong calendar start`);
    assert.equal(tagAttribute(rootTag, "data-fixed-track") ?? "", fixedTrack ?? "", `${route} has the wrong fixed track`);
    assert.match(html, /data-calendar-group=["']current["']/, `${route} has no current calendar group`);
    assert.match(html, /data-calendar-group=["']history["']/, `${route} has no history calendar group`);
    for (const period of ["current", "history", "all"]) {
      assert.match(html, new RegExp(`data-calendar-period-link=["']${period}["']`), `${route} has no ${period} period link`);
    }
    assert.match(html, /href=["'][^"']*\?period=history#calendar-results["']/, `${route} has no direct history link`);

    const entries = calendarEntries(html);
    assert.ok(entries.length > 0, `${route} has no calendar entries`);
    const actualKeys = entries.map((entry) => `${entry.projectId}:${entry.eventId}`).sort();
    assert.equal(new Set(actualKeys).size, actualKeys.length, `${route} repeats a calendar event`);

    const expected = data.projects
      .filter((project) => !fixedTrack || project.track === fixedTrack)
      .flatMap((project) => project.dates
        .filter((record) => isoDate.test(record.date) && record.date >= calendarStart)
        .map((record) => ({ project, record })));
    const expectedKeys = expected.map(({ project, record }) => `${project.id}:${record.id}`).sort();
    assert.deepEqual(actualKeys, expectedKeys, `${route} does not contain exactly the calendar records from 2026 onward`);

    for (const entry of entries) {
      assert.ok(entry.eventId && entry.projectId && entry.track && entry.status && entry.date && entry.endDate, `${route} has an incomplete calendar entry`);
      if (fixedTrack) assert.equal(entry.track, fixedTrack, `${route} contains ${entry.track}`);
      assert.match(entry.date, isoDate, `${route} exposes an undated milestone as a calendar event: ${entry.projectId}:${entry.eventId}`);
      assert.ok(entry.date >= calendarStart, `${route} shows a pre-2026 date: ${entry.date}`);
      assert.match(entry.endDate, isoDate, `${route} has an invalid end date for ${entry.eventId}`);
      assert.equal(entry.period, entry.endDate < today ? "history" : "current", `${route} files ${entry.projectId}:${entry.eventId} under the wrong period`);
      if (entry.period === "history" && entry.status === "confirmed") confirmedHistoryCount += 1;
    }
    entriesByRoute.set(route, entries);
  }

  const mainEntries = entriesByRoute.get("/calendar");
  for (const [route, track] of [...routeTracks].slice(1)) {
    const expected = mainEntries.filter((entry) => entry.track === track).map((entry) => `${entry.projectId}:${entry.eventId}:${entry.period}`).sort();
    const actual = entriesByRoute.get(route).map((entry) => `${entry.projectId}:${entry.eventId}:${entry.period}`).sort();
    assert.deepEqual(actual, expected, `${route} differs from the ${track} subset of /calendar`);
  }
  assert.equal(confirmedHistoryCount, 0, "elapsed milestones still use the current-cycle confirmed status");
});

test("destination directory covers the requested study systems and links every guide", async () => {
  const data = await loadStaticData();
  const requiredDestinationIds = [
    "destination-us-undergraduate-mathematics",
    "destination-uk-undergraduate-mathematics",
    "destination-singapore-undergraduate-mathematics",
    "destination-australia",
    "destination-canada-undergraduate-mathematics",
    "destination-europe-other",
  ];
  const guideIds = new Set(data.destinationGuides.map((guide) => guide.id));
  for (const id of requiredDestinationIds) {
    assert.ok(guideIds.has(id), `destination data is missing ${id}`);
  }

  const directoryHtml = await readRoute("/destinations", data);
  const directoryText = visibleText(directoryHtml);
  for (const guide of data.destinationGuides) {
    assert.ok(directoryText.includes(guide.shortTitle.zh), `destinations.html is missing ${guide.shortTitle.zh}`);
    assert.ok(directoryText.includes(guide.shortTitle.en), `destinations.html is missing ${guide.shortTitle.en}`);
    const file = `destination-${guide.slug}.html`;
    assert.ok(attributeValues(directoryHtml, "a", "href").some((href) => referencePath(href) === file), `destinations.html does not link to ${file}`);
  }
});

test("exports the school and programme requirement directory and reverse links", async () => {
  const data = await loadStaticData();
  const html = await readRoute("/universities", data);
  const text = visibleText(html);

  assert.ok(text.includes("学校与专业考试要求") && text.includes("School and programme test requirements"), "universities.html is not bilingual");
  assert.match(html, /data-static-component=["']admission-requirements["']/, "universities.html has no static requirement directory marker");
  for (const filter of ["q", "country", "project", "type"]) {
    assert.match(html, new RegExp(`data-filter=["']${filter}["']`), `universities.html is missing the ${filter} filter`);
  }

  const requirementIds = attributeValues(html, "article", "data-requirement-id");
  assert.deepEqual(new Set(requirementIds), new Set(data.admissionRequirements.map((record) => record.id)), "universities.html does not render every requirement exactly once");
  assert.equal(requirementIds.length, data.admissionRequirements.length, "universities.html repeats a requirement record");
  for (const pattern of [/University of Cambridge/, /G100/, /TMUA/, /STEP/, /London School of Economics and Political Science/, /L101/, /Massachusetts Institute of Technology/, /SAT/, /ACT/, /University of Waterloo/, /Euclid/, /CSMC/]) {
    assert.match(html, pattern, `universities.html is missing ${pattern}`);
  }

  for (const [projectId, expectedFile] of [
    ["tmua", "assessment-tmua.html"],
    ["step", "assessment-step.html"],
    ["sat", "assessment-sat.html"],
    ["act", "assessment-act.html"],
    ["euclid", "competition-euclid.html"],
    ["csmc", "competition-csmc.html"],
  ]) {
    const projectHtml = await readFile(path.join(outputDirectory, expectedFile), "utf8");
    assert.match(projectHtml, /id=["']admission-requirements["']/, `${expectedFile} is missing its school-requirement section`);
    assert.ok(
      attributeValues(projectHtml, "a", "href").includes(`universities.html?project=${projectId}`),
      `${expectedFile} does not link to universities.html?project=${projectId}`,
    );
  }
});

test("uses only portable relative assets and contains no framework payload", async () => {
  for (const file of await htmlInventory()) {
    const html = await readFile(file, "utf8");
    const label = path.basename(file);

    assert.doesNotMatch(html, /\b(?:href|src)\s*=\s*["']\/assets(?:\/|["'])/i, `${label} uses an absolute /assets path`);
    assert.doesNotMatch(html, /\bmodulepreload\b/i, `${label} contains modulepreload`);
    assert.doesNotMatch(html, /\/_next\//i, `${label} contains a Next.js asset path`);
    assert.doesNotMatch(html, /(?:self\.)?__next_f|text\/x-component|next-router-state-tree|data-flight|\/_rsc(?:[/?"'])/i, `${label} contains an RSC marker`);

    for (const asset of requiredAssets) {
      assert.ok(
        html.includes(`"${asset}"`) || html.includes(`'${asset}'`),
        `${label} does not reference ${asset} with a relative path`,
      );
    }

    const resourceReferences = [
      ...attributeValues(html, "link", "href"),
      ...attributeValues(html, "script", "src"),
    ].filter((reference) => /\.(?:css|js)(?:[?#].*)?$/i.test(reference));

    assert.ok(resourceReferences.length >= requiredAssets.length, `${label} does not reference its CSS and JavaScript assets`);
    for (const reference of resourceReferences) {
      if (isExternalReference(reference)) {
        assert.equal(reference, "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit", `${label} uses an unapproved external runtime asset: ${reference}`);
        assert.match(html, /data-turnstile-site-key=/, `${label} loads Turnstile without a site key`);
        continue;
      }
      assert.ok(!reference.startsWith("/"), `${label} uses a root-absolute runtime asset: ${reference}`);
      const target = resolveLocalReference(file, reference);
      const targetStats = await stat(target).catch(() => null);
      assert.ok(targetStats?.isFile(), `${label} references a missing asset: ${reference}`);
    }
  }

  for (const asset of requiredAssets.filter((name) => /\.(?:css|js)$/i.test(name))) {
    const contents = await readFile(path.join(outputDirectory, asset), "utf8");
    assert.doesNotMatch(contents, /url\(\s*["']?\/assets\//i, `${asset} contains an absolute CSS asset URL`);
    assert.doesNotMatch(contents, /(?:fetch|import)\s*\(\s*["']\/assets\//i, `${asset} contains an absolute JavaScript asset URL`);
  }
});

test("every internal link resolves inside the export", async () => {
  let checkedLinks = 0;

  for (const file of await htmlInventory()) {
    const html = await readFile(file, "utf8");
    for (const reference of attributeValues(html, "a", "href")) {
      if (!reference || reference.startsWith("#") || isExternalReference(reference)) continue;

      assert.ok(!reference.startsWith("/"), `${path.basename(file)} uses a root-absolute site link: ${reference}`);
      const target = resolveLocalReference(file, reference);
      const targetStats = await stat(target).catch(() => null);
      assert.ok(targetStats?.isFile(), `${path.basename(file)} links to a missing page or asset: ${reference}`);
      checkedLinks += 1;
    }
  }

  const data = await loadStaticData();
  assert.ok(checkedLinks >= Object.keys(data.routeMap).length, `site navigation is unexpectedly sparse: checked ${checkedLinks} internal links`);
});

test("keeps bilingual content without a redundant bilingual label and includes official learning-material links", async () => {
  const data = await loadStaticData();
  const homeText = visibleText(await readRoute("/", data));
  assert.ok(homeText.includes("数学竞赛") && homeText.includes("国际课程"), "home page is missing the Chinese database scope");
  assert.match(homeText, /Mathematics competitions/i, "home page is missing its English mathematics scope");
  assert.match(homeText, /international curricula/i, "home page is missing its English curriculum scope");
  assert.doesNotMatch(homeText, /中英双语|Bilingual/, "home page shows a redundant bilingual label");

  for (const project of data.projects) {
    const file = path.join(outputDirectory, projectFile(project));
    const html = await readFile(file, "utf8");
    const text = visibleText(html);
    const resourceIds = attributeValues(html, "article", "data-resource-id");
    assert.match(html, /id=["']official-learning-resources["']/, `${projectFile(project)} is missing its official-resource section`);
    assert.ok(resourceIds.length > 0, `${projectFile(project)} has no official learning-resource entry`);
    assert.equal(new Set(resourceIds).size, resourceIds.length, `${projectFile(project)} repeats an official learning-resource entry`);
    assert.ok(text.includes("打开官方资料") && text.includes("Open official resource"), `${projectFile(project)} is missing the bilingual official-resource link label`);
    assert.match(html, /href=["']https:\/\//i, `${projectFile(project)} has no direct HTTPS resource link`);
  }

  const resourcesHtml = await readRoute("/resources", data);
  const resourceIds = attributeValues(resourcesHtml, "article", "data-resource-id");
  assert.ok(resourceIds.length > 0, "resources.html has no official resource records");
  assert.equal(new Set(resourceIds).size, resourceIds.length, "resources.html contains duplicate resource records");
});

test("adds clearly sourced public video resources to relevant project pages", async () => {
  const data = await loadStaticData();
  const uniqueVideoIds = new Set();
  let coveredProjects = 0;

  for (const project of data.projects) {
    const html = await readFile(path.join(outputDirectory, projectFile(project)), "utf8");
    const videoIds = attributeValues(html, "article", "data-video-resource-id");
    if (videoIds.length === 0) continue;

    coveredProjects += 1;
    const text = visibleText(html);
    assert.match(html, /id=["']video-resources["']/, `${projectFile(project)} has video cards without a section`);
    assert.ok(text.includes("公开视频课程与讲解") && text.includes("Public video courses and walkthroughs"), `${projectFile(project)} is missing the bilingual video heading`);
    assert.ok(text.includes("打开视频资源") && text.includes("Open video resource"), `${projectFile(project)} is missing the bilingual video link label`);
    assert.equal(new Set(videoIds).size, videoIds.length, `${projectFile(project)} repeats a video resource`);
    for (const id of videoIds) uniqueVideoIds.add(id);

    const cards = html.match(/<article\b[^>]*data-video-resource-id=["'][^"']+["'][^>]*>[\s\S]*?<\/article>/gi) ?? [];
    assert.equal(cards.length, videoIds.length, `${projectFile(project)} has malformed video cards`);
    for (const card of cards) {
      assert.match(card, /video-authority-(?:official|official-partner|third-party)/, `${projectFile(project)} has an unlabelled video source`);
      assert.match(card, /href=["']https:\/\//i, `${projectFile(project)} has a non-HTTPS video link`);
    }
  }

  assert.ok(coveredProjects >= 20, `video resources cover too few projects: ${coveredProjects}`);
  assert.ok(uniqueVideoIds.size >= 10, `too few distinct video resources: ${uniqueVideoIds.size}`);
});

test("adds sourced books and references without unauthorised downloads", async () => {
  const data = await loadStaticData();
  const uniqueBookIds = new Set();
  let coveredProjects = 0;

  for (const project of data.projects) {
    const html = await readFile(path.join(outputDirectory, projectFile(project)), "utf8");
    const bookIds = attributeValues(html, "article", "data-book-resource-id");
    if (bookIds.length === 0) continue;

    coveredProjects += 1;
    const text = visibleText(html);
    assert.match(html, /id=["']books["']/, `${projectFile(project)} has book cards without a section`);
    assert.ok(text.includes("教材、习题集与参考书") && text.includes("Textbooks, problem books and references"), `${projectFile(project)} is missing the bilingual books heading`);
    assert.ok(text.includes("查看图书信息") && text.includes("View book details"), `${projectFile(project)} is missing the bilingual book link label`);
    assert.ok(text.includes("出版社／提供方") && text.includes("Publisher / provider"), `${projectFile(project)} is missing publisher information`);
    assert.equal(new Set(bookIds).size, bookIds.length, `${projectFile(project)} repeats a book resource`);
    for (const id of bookIds) uniqueBookIds.add(id);

    const cards = html.match(/<article\b[^>]*data-book-resource-id=["'][^"']+["'][^>]*>[\s\S]*?<\/article>/gi) ?? [];
    assert.equal(cards.length, bookIds.length, `${projectFile(project)} has malformed book cards`);
    for (const card of cards) {
      assert.match(card, /book-authority-(?:official|official-endorsed|third-party)/, `${projectFile(project)} has an unlabelled book source`);
      assert.match(card, /href=["']https:\/\//i, `${projectFile(project)} has a non-HTTPS book link`);
      assert.doesNotMatch(card, /(?:drive\.google|dropbox|pan\.baidu|mega\.nz)/i, `${projectFile(project)} contains an unapproved book download`);
    }
  }

  assert.ok(coveredProjects >= 20, `book resources cover too few projects: ${coveredProjects}`);
  assert.ok(uniqueBookIds.size >= 20, `too few distinct book resources: ${uniqueBookIds.size}`);
});

test("exports the official-site directory with only HTTPS official sources", async () => {
  const data = await loadStaticData();
  assert.equal(data.routeMap["/official-sites"], "official-sites.html");
  const html = await readRoute("/official-sites", data);
  const text = visibleText(html);
  assert.ok(text.includes("官网导航") && text.includes("Official website directory"), "official-sites.html is not bilingual");
  assert.match(html, /data-static-route=["']\/official-sites["']/, "official-sites.html has the wrong static route marker");
  assert.doesNotMatch(html, /data-source-kind=["']secondary-archive["']/, "official-sites.html includes a third-party source");
  const entryIds = attributeValues(html, "article", "data-entry-id");
  assert.ok(entryIds.length > 70, "official-sites.html contains too few project or university entries");
  assert.equal(new Set(entryIds).size, entryIds.length, "official-sites.html contains duplicate entry IDs");
  const sourceTags = [...html.matchAll(/<a\b[^>]*data-source-kind=["'][^"']+["'][^>]*>/gi)].map((match) => match[0]);
  assert.ok(sourceTags.length > 100, "official-sites.html contains too few official links");
  for (const tag of sourceTags) {
    const href = tag.match(/\bhref=["']([^"']+)["']/i)?.[1] ?? "";
    assert.match(href, /^https:\/\//i, `official-sites.html contains a non-HTTPS official link: ${href}`);
  }
  for (const sourceId of ["sat-home", "act-home", "himcm-home", "aksf-home", "uk-ucas-how-to-apply", "sg-nus-gaokao-2026"]) {
    assert.match(html, new RegExp(`data-source-id=["']${sourceId}["']`), `official-sites.html is missing ${sourceId}`);
  }
});

test("exports the university-competition directory, its official links and static filters", async () => {
  const data = await loadStaticData();
  assert.equal(data.routeMap["/university-competitions"], "university-competitions.html");
  const html = await readRoute("/university-competitions", data);
  const text = visibleText(html);
  assert.match(html, /data-static-route=["']\/university-competitions["']/);
  assert.match(html, /data-static-component=["']university-competition-directory["']/);
  assert.match(text, /大学.*数学竞赛/);
  assert.match(text, /University-organized mathematics competitions/i);
  for (const filter of ["query", "region", "organizer", "status", "china"]) {
    assert.match(html, new RegExp(`data-university-competition-filter=["']${filter}["']`), `university-competitions.html is missing the ${filter} filter`);
  }
  for (const attribute of ["data-search", "data-region", "data-organizer-type", "data-status", "data-china-access"]) {
    assert.match(html, new RegExp(`${attribute}=["'][^"']+["']`), `university-competitions.html has no row with ${attribute}`);
  }
  for (const pattern of [
    /HMMT/,
    /student[- ]run|student organi[sz]ation|学生(?:组织|运营|主办)/i,
    /CEMC/,
    /University of Waterloo|滑铁卢大学/i,
    /MPFG/,
    /Advantage Testing Foundation/i,
    /举办地|场地|host(?:ed)? (?:at|on)|venue|not (?:organized|run) by MIT/i,
    /最后更新/,
    /Last updated/i,
  ]) assert.match(text, pattern, `university-competitions.html is missing ${pattern}`);
  for (const href of [
    "https://www.hmmt.org/",
    "https://cemc.uwaterloo.ca/",
  ]) {
    assert.ok(attributeValues(html, "a", "href").some((value) => value.startsWith(href)), `university-competitions.html is missing official link ${href}`);
  }

  const competitionDirectory = await readRoute("/competitions", data);
  assert.match(
    competitionDirectory,
    /<a\b(?=[^>]*data-competition-category=["']university-organized["'])(?=[^>]*href=["']university-competitions\.html["'])[^>]*>/,
    "competitions.html has no university-organized category card linking to the university-competition directory",
  );
  const home = await readRoute("/", data);
  const homeEntryList = home.match(/<nav\b[^>]*class=["'][^"']*home-entry-list[^"']*["'][^>]*>[\s\S]*?<\/nav>/)?.[0];
  assert.ok(homeEntryList, "index.html has no primary-entry list");
  assert.doesNotMatch(homeEntryList, /href=["']university-competitions\.html["']/, "the university-competition directory must not be a top-level home entry");
  const runtime = await readFile(path.join(outputDirectory, "assets/static-site.js"), "utf8");
  assert.match(runtime, /function initUniversityCompetitionDirectory\(\)/);
  assert.match(runtime, /data-university-competition-filter/);
  assert.match(runtime, /data-university-competition-empty/);
  assert.match(runtime, /data-university-competition-reset/);
});

test("exports a complete, resolvable static detail page for every university competition", async () => {
  const data = await loadStaticData();
  const directory = await readRoute("/university-competitions", data);
  const directoryLinks = new Set(attributeValues(directory, "a", "href").map(referencePath));

  for (const record of data.universityCompetitions) {
    assert.match(record.id, /^[a-z0-9]+(?:-[a-z0-9]+)*$/, `unsafe university-competition ID: ${record.id}`);
    assert.ok(record.title?.zh && record.title?.en, `${record.id} has no bilingual project-specific title`);
    assert.ok(record.organizer?.zh && record.organizer?.en, `${record.id} has no bilingual organizer relationship`);
    assert.ok(record.chinaPath?.zh && record.chinaPath?.en, `${record.id} has no bilingual China access path`);
    assert.match(record.lastVerified ?? "", /^\d{4}-\d{2}-\d{2}$/, `${record.id} has an invalid last-verification date`);
    assert.ok(record.officialLinks?.length > 0, `${record.id} has no official links`);
    for (const link of record.officialLinks) assert.match(link.url, /^https:\/\//i, `${record.id} has a non-HTTPS official link: ${link.url}`);

    const route = `/university-competitions/${record.id}`;
    const file = `university-competition-${record.id}.html`;
    assert.equal(data.routeMap[route], file, `${route} has the wrong static filename`);
    assert.ok(directoryLinks.has(file), `university-competitions.html does not link to ${file}`);

    const html = await readRoute(route, data);
    const text = visibleText(html);
    const hrefs = new Set(attributeValues(html, "a", "href"));
    assert.match(html, new RegExp(`data-static-route=["']${route}["']`), `${file} has the wrong route marker`);
    assert.match(html, /data-university-competition-detail/, `${file} has no detail marker`);
    assert.match(html, new RegExp(`data-university-competition-id=["']${record.id}["']`), `${file} identifies the wrong record`);
    assert.match(html, new RegExp(`data-last-verified=["']${record.lastVerified}["']`), `${file} has the wrong verification date`);
    assert.ok(text.includes(record.title.zh) && text.includes(record.title.en), `${file} is missing its bilingual project-specific title`);
    assert.ok(text.includes(record.organizer.zh) && text.includes(record.organizer.en), `${file} is missing its organizer relationship`);
    assert.ok(text.includes(record.chinaPath.zh) && text.includes(record.chinaPath.en), `${file} is missing its China access path`);
    assert.match(text, /主办关系/, `${file} is missing the Chinese organizer label`);
    assert.match(text, /Organizer relationship/i, `${file} is missing the English organizer label`);
    assert.match(text, /中国学生路径/, `${file} is missing the Chinese China-access label`);
    assert.match(text, /Access from China/i, `${file} is missing the English China-access label`);
    assert.match(text, /最后核验/, `${file} is missing the Chinese verification label`);
    assert.match(text, /Last verified/i, `${file} is missing the English verification label`);
    assert.ok(record.officialLinks.some((link) => hrefs.has(link.url)), `${file} has no direct HTTPS official link`);
  }
});

test("indexes translated syllabi and mathematics past-paper sources without rehosting files", async () => {
  const data = await loadStaticData();
  const syllabiHtml = await readRoute("/syllabi", data);
  const syllabusIds = attributeValues(syllabiHtml, "article", "data-syllabus-id");
  assert.deepEqual(new Set(syllabusIds), new Set(data.syllabi.map((syllabus) => syllabus.id)), "syllabi.html does not index every syllabus exactly once");

  const formalTracks = new Set(["competition", "curriculum", "assessment"]);
  const syllabusProjectIds = new Set(data.syllabi.map((syllabus) => syllabus.projectId));
  for (const project of data.projects.filter((project) => formalTracks.has(project.track))) {
    assert.ok(syllabusProjectIds.has(project.id), `${project.id} has no syllabus or published-scope record`);
    const html = await readFile(path.join(outputDirectory, projectFile(project)), "utf8");
    assert.match(html, /id=["']official-syllabus["']/, `${projectFile(project)} is missing its official-syllabus section`);
    assert.match(html, /href=["'](?:competition|course|assessment)-[^"']+-syllabus\.html["']/, `${projectFile(project)} does not link to its syllabus page`);
  }

  const papersHtml = await readRoute("/past-papers", data);
  const papersText = visibleText(papersHtml);
  const archiveIds = attributeValues(papersHtml, "article", "data-past-paper-id");
  assert.ok(archiveIds.length > 0, "past-papers.html has no paper or sample records");
  assert.equal(new Set(archiveIds).size, archiveIds.length, "past-papers.html contains duplicate records");
  assert.ok(papersText.includes("官方来源") && papersText.includes("Official source"), "past-papers.html is missing official-source labels");
  assert.ok(papersText.includes("第三方整理") && papersText.includes("Third-party index"), "past-papers.html is missing secondary-source labels");
  assert.match(papersText, /本站只链接公开来源|does not copy or host test files/i, "past-papers.html is missing the copyright and linking notice");

  for (const project of data.projects.filter((project) => (
    ["competition", "curriculum", "assessment"].includes(project.track)
    || (project.track === "modeling" && project.eligibilityTags.includes("modeling-competition"))
  ))) {
    const html = await readFile(path.join(outputDirectory, projectFile(project)), "utf8");
    const text = visibleText(html);
    assert.match(html, /id=["']past-papers["']/, `${projectFile(project)} is missing its past-paper section`);
    assert.match(text, /版权与链接说明|Copyright and linking notice/i, `${projectFile(project)} is missing its copyright notice`);
  }

  for (const project of data.projects.filter((project) => project.track === "modeling" && project.eligibilityTags.includes("modeling-open-project"))) {
    const html = await readFile(path.join(outputDirectory, projectFile(project)), "utf8");
    assert.doesNotMatch(html, /id=["']past-papers["']/, `${projectFile(project)} incorrectly presents an open project as a past-paper competition`);
  }

  for (const link of attributeValues(papersHtml, "a", "href").filter(isExternalReference)) {
    assert.match(link, /^https:\/\//i, `past-papers.html contains a non-HTTPS source: ${link}`);
    assert.doesNotMatch(link, /(?:drive\.google|dropbox|pan\.baidu|mega\.nz)/i, `past-papers.html contains an unapproved file-share link: ${link}`);
  }
});

test("assessment directory is mathematics-only and pages contain no meaningless filler", async () => {
  const data = await loadStaticData();
  const assessmentText = visibleText(await readRoute("/assessments", data));
  assert.ok(assessmentText.includes("数学入学考试与定量测评") && assessmentText.includes("Mathematics admissions tests and quantitative assessments"), "assessments.html is missing its mathematics-only scope");
  assert.doesNotMatch(assessmentText, /TOEFL|IELTS|语言考试|language tests/i, "assessments.html mixes language tests into mathematics assessments");

  const forbidden = /这是一个演示型规则引擎|正式版本可接入|Your site is taking shape|codex-preview|Lorem ipsum|仅供演示|演示数据|占位内容|待补充|敬请期待|Coming soon/i;
  for (const file of await htmlInventory()) {
    const text = visibleText(await readFile(file, "utf8"));
    assert.doesNotMatch(text, forbidden, `${path.basename(file)} contains demo, placeholder or launch-soon filler`);
  }
});
