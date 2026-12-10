import assert from "node:assert/strict";
import test from "node:test";

const staleDemoCopy = /codex-preview|Your site is taking shape|这是一个演示型规则引擎|正式版本可接入/i;

test("SUMaC separates academic recommendations from mandatory credentials and other Stanford deadlines", async () => {
  const html = await renderHtml("/summer/sumac");
  const scope = html.match(/<section\b[^>]*id="academic-preparation-current"[^>]*>[\s\S]*?<\/section>/)?.[0];
  assert.ok(scope, "SUMaC must expose its current academic-preparation guidance");
  const text = visibleText(scope);
  for (const pattern of [
    /recommended preparation and typical backgrounds/,
    /not newly imposed eligibility thresholds/,
    /reading and writing proofs, strong high-school geometry and algebra/,
    /induction, contradiction and contrapositive proofs/,
    /subset\/superset\/intersection notation/,
    /typical background, not a uniform score cutoff or mandatory course checklist/,
    /Prior mathematics-competition participation is not required for Program I/,
    /Group-theory experience is recommended but explicitly not required/,
    /Stanford Pre-Collegiate Summer Institutes, a different program requiring a separate application/,
    /Its deadlines do not apply to SUMaC/,
  ]) assert.match(text, pattern);
  assert.match(visibleText(html), /2027-01-07 23:59/);
  assert.doesNotMatch(visibleText(html), /2027-03-04|March 4, 2027/);
  assert.match(visibleText(html), /2026 Program I \/ II Course Record/);
  assert.match(visibleText(html), /No comparable historical official text was available/);
  assert.match(visibleText(html), /does not establish uniform hard thresholds for that cycle/);
  assert.doesNotMatch(visibleText(html), /Both require proof experience/);
  assert.match(visibleText(html), /admissions was not reread today/);
  const card = html.match(/<article\b[^>]*data-resource-id="sumac-academic-tracks"[^>]*>[\s\S]*?<\/article>/)?.[0];
  assert.ok(card, "SUMaC academic preparation must remain available as an official resource");
  assert.match(card, /href="https:\/\/sumac\.spcs\.stanford\.edu\/sumac-academics"/);
  assert.match(visibleText(card), /Prior mathematics competitions are not required for Program I/);
  assert.match(visibleText(card), /group-theory experience is recommended but not required for Program II/);
  assert.match(visibleText(card), /Typical admitted backgrounds are not hard thresholds/);
});

test("SSP shows the 2027 age requirement, fee, future opening and international deadlines in scope", async () => {
  const html = await renderHtml("/summer/ssp");
  const text = visibleText(html);
  for (const pattern of [
    /2027-01-04 10:00/,
    /America\/New_York/,
    /applications are not open yet/,
    /deadlines will be announced in early December 2026/,
    /current high-school juniors and at least 16 but under 19 throughout the program/,
    /Sophomores are ineligible/,
    /International applicants must include English-proficiency test scores/,
    /do not specify accepted tests, minimum scores or exemptions/,
    /PSAT, ACT\/SAT and AP scores are not collected or considered/,
    /English-medium schooling is not assumed to grant an exemption/,
    /international if they attend school outside the U\.S\. or are not U\.S\. citizens\/permanent residents/,
    /approximately US\$140,000 or less/,
    /does not guarantee a free place for a Chinese family/,
    /aid deadlines are communicated at admission/,
    /not an accompanying parent's travel/,
    /2026-01-29/,
    /2026-02-19/,
    /2026 evaluation study and random assignment remain historical only/,
    /AI permission is not inferred/,
    /does not establish that synthetic chemistry replaces cell biology in 2027/,
  ]) assert.match(text, pattern);
  for (const id of ["application-2027", "cost-aid-2027", "china-path-2027", "ssp-verification-history"]) {
    assert.ok(html.includes(`id="${id}"`), `SSP is missing its ${id} scope`);
  }
  for (const suffix of ["application/", "fees-financial-aid/", "getting-started/", "faqs/", "biochemistry/", "astrophysics/"]) {
    assert.ok(html.includes(`href="https://ssp.org/${suffix}"`));
  }
  const fee = html.match(/<section\b[^>]*id="cost-aid-2027"[^>]*>[\s\S]*?<\/section>/)?.[0];
  assert.ok(fee, "SSP must show the published fee in its current-cycle cost section");
  assert.match(visibleText(fee), /Full 2027 fee/);
  assert.match(visibleText(fee), /US\$12,200/);
  assert.match(visibleText(fee), /12,200\s*美元/);
  assert.match(fee, /href="https:\/\/ssp\.org\/fees-financial-aid\/"/);
  assert.doesNotMatch(visibleText(fee), /US\$11,800|Not yet published; the organizer says it will be available in December/);
  const historicalCost = html.match(/<section\b[^>]*id="cost-aid"[^>]*>[\s\S]*?<\/section>/)?.[0];
  assert.ok(historicalCost, "SSP must retain its 2026 cost history separately");
  assert.match(visibleText(historicalCost), /2026 Cost and Aid — Historical/);
  assert.match(visibleText(historicalCost), /US\$11,800/);
  assert.match(visibleText(historicalCost), /11,800\s*美元/);
  assert.doesNotMatch(visibleText(historicalCost), /12,200/);
  const china = html.match(/<section\b[^>]*id="china-path-2027"[^>]*>[\s\S]*?<\/section>/)?.[0];
  assert.ok(china);
  assert.match(visibleText(china), /at least 16 on the first day and still under 19 on the last day/);
  assert.match(visibleText(china), /Being 15 when applying is not itself disqualifying/);
  assert.match(visibleText(china), /首日须已满\s*16\s*岁，末日仍须未满\s*19\s*岁/);
  assert.match(visibleText(china), /US\$12,200/);
  assert.match(visibleText(china), /international deadline is unpublished/);
  assert.match(visibleText(china), /The Astrophysics, Biochemistry and Bacterial Genomics pages list January 2027 as the international deadline month/);
  assert.match(visibleText(china), /The Cell Biology page also lists January 2027, but applicants in China considering it should first confirm that the track is offered/);
  assert.match(visibleText(china), /should not assume a month-end cutoff or apply that month to other tracks/);
  const application = html.match(/<section\b[^>]*id="application-2027"[^>]*>[\s\S]*?<\/section>/)?.[0];
  assert.ok(application);
  const deadlineRows = [...application.matchAll(/<tr\b[^>]*>[\s\S]*?<\/tr>/g)].map(([row]) => row)
    .filter((row) => visibleText(row).includes("deadline months") && !visibleText(row).includes("— provisional"));
  assert.equal(deadlineRows.length, 3, "month-only timing is verified for just three tracks");
  for (const [track, slug] of [["Biochemistry", "biochemistry"], ["Astrophysics", "astrophysics"], ["Bacterial Genomics", "bacterial-genomics"]]) {
    const row = deadlineRows.find((entry) => visibleText(entry).includes(`${track} deadline months`));
    assert.ok(row, `SSP must scope the timing to ${track}`);
    assert.match(visibleText(row), /January 2027 for international applications and February 2027 for domestic applications, by month only/);
    assert.match(visibleText(row), /not extrapolated to other tracks/);
    assert.ok(row.includes(`href="https://ssp.org/${slug}/"`));
  }
  const cellBiology = [...application.matchAll(/<tr\b[^>]*>[\s\S]*?<\/tr>/g)].map(([row]) => row)
    .find((row) => visibleText(row).includes("Cell Biology deadline months — provisional"));
  assert.ok(cellBiology);
  assert.match(visibleText(cellBiology), /January 2027 for international applications and February 2027 for domestic applications, by month only/);
  assert.match(visibleText(cellBiology), /confirm that Cell Biology is offered in 2027/);
  assert.ok(cellBiology.includes('href="https://ssp.org/cell-biology/"'));
  for (const [id, pattern] of [
    ["ssp-getting-started", /age 16–18 throughout/],
    ["ssp-admissions-faq", /at least 16 but under 19 throughout the program/],
  ]) {
    const card = html.match(new RegExp(`<article\\b[^>]*data-resource-id="${id}"[^>]*>[\\s\\S]*?<\\/article>`))?.[0];
    assert.ok(card, `SSP is missing its ${id} resource card`);
    assert.match(visibleText(card), pattern);
  }
  const aidCard = html.match(/<article\b[^>]*data-resource-id="ssp-financial-aid-guide"[^>]*>[\s\S]*?<\/article>/)?.[0];
  assert.ok(aidCard, "SSP must retain the official fee and aid resource card");
  assert.match(aidCard, /href="https:\/\/ssp\.org\/fees-financial-aid\/"/);
  assert.match(visibleText(aidCard), /US\$12,200 fee for the 2027 five-week residential program/);
  assert.doesNotMatch(text, /full 2027 fee in December|the full fee in December/);
  assert.doesNotMatch(text, /2027 application is now open|2027 applications are now open/i);
  assert.doesNotMatch(text, /current high-school juniors and at least 15 but under 19/);
});

test("AP Calculus AB identifies listed 2026 scoring materials without widening verification to BC or 2027", async () => {
  const html = await renderHtml("/courses/ap-calculus-ab");
  const scope = html.match(/<section\b[^>]*id="ap-calculus-ab-materials-2026-update"[^>]*>[\s\S]*?<\/section>/)?.[0];
  assert.ok(scope, "the current AB course must expose its materials verification scope");
  const text = visibleText(scope);
  for (const pattern of [
    /2026 section lists FRQs and Scoring Guidelines/,
    /past-question practice and self-assessment/,
    /does not list that year's sample responses, commentary or scoring statistics\/distributions/,
    /without opening linked PDFs, the BC index or re-verifying the exam format/,
    /check date is not a file publication date/,
    /no conclusion is drawn about BC or 2027 materials/,
  ]) assert.match(text, pattern);
  assert.match(html, /href="https:\/\/apcentral\.collegeboard\.org\/courses\/ap-calculus-ab\/exam\/past-exam-questions"/);
  assert.doesNotMatch(await renderHtml("/courses/ap-calculus-bc"), /id="ap-calculus-ab-materials-2026-update"/);

  const resources = await renderHtml("/resources");
  const card = resources.match(/<article\b[^>]*data-resource-id="lr-ap-calculus-ab-released-frq"[^>]*>[\s\S]*?<\/article>/)?.[0];
  assert.ok(card, "the AB learning-resource card must retain the current index description");
  assert.match(visibleText(card), /2026 FRQs and Scoring Guidelines/);
  assert.match(visibleText(card), /Only the index was checked, not its linked PDFs/);
  assert.match(visibleText(card), /2026 section lists no samples, commentary or statistics/);
});

test("HMMT adds the November 2026 materials directory while retaining historical archives and score boundaries", async () => {
  const html = await renderHtml("/competitions/hmmt");
  const text = visibleText(html);
  assert.match(html, /href="https:\/\/www\.hmmt\.org\/www\/archive\/301"/);
  assert.match(html, /href="https:\/\/www\.hmmt\.org\/www\/archive\/291"/);
  for (const pattern of [
    /November coverage is now recorded through 1998–2026/,
    /problems and solutions for General, Theme, Team, Guts and Integration Bee/,
    /Short\/Extended Results links were checked/,
    /linked files and result bodies were not opened/,
    /no score boundaries are derived/,
    /does not claim a same-day release/,
    /Official November 2025 complete archive/,
    /Tournament dates on the homepage are unchanged/,
    /detailed schedules, eligibility, registration, formats, older papers and score boundaries were not reverified/,
  ]) assert.match(text, pattern);
});

test("SUMaC separates current 2027 deadlines and official conflicts from 2026 history", async () => {
  const html = await renderHtml("/summer/sumac");
  const text = visibleText(html);
  assert.match(text, /Applications for 2027 are open until January 7, 2027 at 11:59 pm Pacific Time/);
  assert.match(text, /2027-01-07 23:59/);
  assert.match(text, /America\/Los_Angeles/);
  for (const pattern of [
    /2027-06-14\s*—\s*2027-07-02/,
    /2027-07-05\s*—\s*2027-07-23/,
    /2027-06-20\s*—\s*2027-07-16/,
    /Online tuition is US\$3,865 and residential tuition US\$9,220/,
    /PFS is due January 14 and documents January 21/,
    /aid body does not specify either precise cutoff time or time zone/,
    /academic application's 11:59 pm Pacific cutoff is not extrapolated/,
    /Admissions states 85 online students and the homepage states 64/,
    /deposit-refund exception for insufficient aid/,
    /deposits are not refundable at any point/,
    /Obtain written clarification before payment/,
    /neither statement is assumed to override the other/,
  ]) assert.match(text, pattern);

  const dateRows = [...html.matchAll(/<tr\b[^>]*>[\s\S]*?<\/tr>/g)].map((match) => match[0]);
  for (const date of ["2027-01-14", "2027-01-21"]) {
    const row = dateRows.find((item) => item.includes(`dateTime="${date}"`) || item.includes(`datetime="${date}"`));
    assert.ok(row, `SUMaC is missing the ${date} aid milestone`);
    const time = row.match(/<time\b[^>]*>([\s\S]*?)<\/time>/)?.[1];
    assert.equal(visibleText(time ?? ""), date, "aid milestones must not inherit the academic application time");
    const cells = [...row.matchAll(/<td\b[^>]*>([\s\S]*?)<\/td>/g)];
    assert.doesNotMatch(visibleText(cells[2]?.[1] ?? ""), /PT|Pacific|America\/Los_Angeles|太平洋/);
  }
  assert.match(text, /2026 Formats and Schedules — Historical/);
  assert.match(text, /2026 Cost and Aid — Historical/);
  assert.match(text, /2026-02-02 23:59/);
  assert.match(text, /2026-04-17 23:59/);
  assert.match(text, /The 2026 fee was US\$3,750 online and US\$8,950 residential/);
  assert.match(text, /neither the old 2026 rule nor its absence establishes a lowered current age threshold/);
  assert.match(text, /not evidence of lowered eligibility/);
  for (const suffix of ["sumac-tuition", "sumac-financial-aid", "sumac-questions-application", "sumac-questions-international-applicants"]) {
    assert.ok(html.includes(`href="https://sumac.spcs.stanford.edu/${suffix}"`));
  }
  const faq = html.match(/<article\b[^>]*data-resource-id="sumac-application-questions"[^>]*>[\s\S]*?<\/article>/)?.[0];
  assert.ok(faq, "SUMaC current FAQ resource is missing");
  assert.match(faq, /href="https:\/\/sumac\.spcs\.stanford\.edu\/sumac-questions-application"/);
  assert.doesNotMatch(faq, /href="https:\/\/sumac\.spcs\.stanford\.edu\/questions-application"/);
  assert.match(visibleText(faq), /old path was not read and is not deemed broken/);
});

test("Yau mathematics lists keep regional prizes separate from final places and global awards", async () => {
  const html = await renderHtml("/research/yau-high-school-mathematics-award");
  const text = visibleText(html);
  assert.match(html, /href="https:\/\/www\.yau-awards\.com\/show-86-67\.html"/);
  assert.match(html, /href="https:\/\/www\.yau-awards\.com\/show-86-68\.html"/);
  assert.match(html, /id="mathematics-lists-2026-nov23"/);
  assert.match(text, /12 First Prize; 17 Second Prize projects/);
  assert.match(text, /not Gold, Silver, or Bronze awards at the global final/);
  assert.match(text, /does not break down overseas regions/);
  assert.match(text, /Do not treat 12 as the worldwide mathematics total/);
  assert.match(text, /match their project number against the official original/);
  assert.match(text, /their original review windows have now ended/);
  assert.match(text, /not a new eligibility or registration policy issued on November 26/);
  assert.doesNotMatch(text, /名单与论文仍处于公示期|The list and reports remain under public review/);
  const results = html.match(/<section\b[^>]*id="global-final-results-2026"[^>]*>[\s\S]*?<\/section>/)?.[0];
  assert.ok(results, "missing the post-event outcome section");
  assert.match(results, /href="https:\/\/www\.tsinghua\.edu\.cn\/info\/1177\/129784\.htm"/);
  for (const pattern of [
    /2,275 teams from more than 700 schools/,
    /87 teams advanced to the global final/,
    /across-discipline total, not a Mathematics finalist count/,
    /75 awards/,
    /not a Mathematics discipline award count/,
    /Noether Mathematics Gold is not the Mathematics discipline Gold Award/,
    /no full Mathematics discipline award list, counts by medal level, or numerical cutoffs/,
    /neither changes registration rules nor replaces the existing AI policy/,
  ]) assert.match(visibleText(results), pattern);
  const ceremony = [...html.matchAll(/<tr\b[^>]*>[\s\S]*?<\/tr>/g)].map(([row]) => row)
    .find((row) => row.includes("2026 Global-Final Award Ceremony"));
  assert.ok(ceremony);
  assert.match(visibleText(ceremony), /2026-12-06/);
  assert.match(visibleText(ceremony), /Meng Minwei Concert Hall/);
  assert.match(visibleText(ceremony), /December 8 that the ceremony and Science Forum were held on December 6/);
});

test("PRIMES separates closed applications and withdrawn links from a new admissions round", async () => {
  for (const route of ["/research/start", "/research/mit-primes"]) {
    const html = await renderHtml(route);
    const text = visibleText(html);
    assert.match(text, /2027 application closed|2027 申请已.*截止/);
    assert.match(text, /questionnaire and (?:2027 )?problem-set links/);
    assert.match(text, /placeholders/);
    assert.match(text, /not a reopening announcement|not a new deadline, extension/);
    assert.match(text, /five days after the application deadline|five-days-after-deadline|five-day recommendation wording/);
    assert.match(text, /U.S.-residency|U.S.-resident/);
    assert.doesNotMatch(text, /The 2027 application is open and the entrance problem set is linked|2027 申请已开放，入口题可从官网取得|Meet November 6 and ask/);
    assert.doesNotMatch(html, /href="https:\/\/math\.mit\.edu\/research\/highschool\/primes\/materials\/2027\/entpro27\.pdf"/);
  }
  const mit = visibleText(await renderHtml("/research/mit-primes"));
  assert.match(mit, /official status explanation, not a problem download/);
  assert.match(mit, /old PDF.*not reverified|has not reverified the file/);
});

test("CMO distinguishes 2026 national-final awards from the earlier roster notice", async () => {
  const html = await renderHtml("/competitions/cmo");
  const text = visibleText(html);
  assert.match(html, /href="https:\/\/www\.cms\.org\.cn\/competition\/NationalMiddleSchoolMathematicsWinterCamp\.html"/);
  assert.doesNotMatch(html, /href="https:\/\/www\.cms\.org\.cn\/Home\/comp\/comp\/cid\/13\.html"/);
  assert.match(html, /id="cmo-verification-history"/);
  assert.match(text, /old Chinese Mathematical Society winter-camp notices entry.*returned 404/);
  assert.match(text, /a broken link does not establish event cancellation/);
  assert.match(text, /Specific current-cycle notices require separate verification/);
  assert.match(text, /make the verification date a policy publication date/);
  assert.match(html, /href="https:\/\/www\.cms\.org\.cn\/article\/1526\.html"/);
  assert.match(html, /href="https:\/\/www\.cms\.org\.cn\/upload\/file\/2026\/1205\/1796472569_f9488c86796ac05d\.xlsx"/);
  assert.match(text, /2026 决赛获奖名单已公布/);
  assert.match(text, /706 award entries: 259 First Prize, 301 Second Prize and 146 Third Prize/);
  assert.match(text, /Award counts and row order cannot establish score cutoffs/);
  assert.match(text, /does not change provincial selection or invitation-based entry/);
  for (const pattern of [
    /original notice of 14 October 2026 confirms completion of the National League review/,
    /not a new policy published on November 23 or an open registration or appeal opportunity/,
    /Society's official WeChat account/,
    /not individual names in the WeChat roster/,
    /student's own script already submitted by the regional committee for national review/,
    /without an exact deadline time or time zone/,
    /not an unpublished 2026 roster, an unheld contest or open registration/,
    /does not establish that all other official entries lack contest dates/,
  ]) assert.match(text, pattern);
  assert.doesNotMatch(text, /latest current-edition entries.*remained the 2025 CMO roster|尚未公布比赛日期、承办地和营员名单/);
});

test("BMO1 renders the 2026 UK awards and BMO2 invitation cutoffs without importing them into China", async () => {
  const bmo1 = await renderHtml("/competitions/bmo-1");
  const awards = bmo1.match(/<section\b[^>]*id="bmo1-2026-uk-results"[^>]*>[\s\S]*?<\/section>/)?.[0];
  assert.ok(awards, "BMO1 must show the current UK award and progression scope");
  const awardsText = visibleText(awards);
  assert.match(awardsText, /Certificates: Merit \/ Distinction 11／24 11 \/ 24/);
  assert.match(awardsText, /Medals: Bronze \/ Silver \/ Gold 35／40／46 35 \/ 40 \/ 46/);
  assert.match(awardsText, /英国/);
  assert.match(bmo1, /href="https:\/\/ukmt\.org\.uk\/senior-challenges\/british-maths-olympiad-round-1-awards"/);
  assert.match(bmo1, /href="https:\/\/bmos\.ukmt\.org\.uk\/home\/bmo1-2027\.pdf"/);
  assert.match(bmo1, /id="bmo1-verification-history"/);

  const bmo2 = await renderHtml("/competitions/bmo-2");
  const progression = bmo2.match(/<section\b[^>]*id="bmo2-2027-uk-invitation-cutoffs"[^>]*>[\s\S]*?<\/section>/)?.[0];
  assert.ok(progression, "BMO2 must show the UK cutoffs as invitation thresholds");
  const progressionText = visibleText(progression);
  assert.match(progressionText, /Year 13 and Year 12 35（两组） 35 \(both groups\)/);
  assert.match(progressionText, /Year 11 and Year 10 or below 32（两组） 32 \(both groups\)/);
  assert.match(progressionText, /does not prove that any individual invitation has been sent/);
  assert.match(progressionText, /China|Chinese/);
  assert.match(progressionText, /中国/);
  assert.match(progression, /british-maths-olympiad-round-1-awards/);
});

test("BMO2 distinguishes UK final invitations and future material release from China registration", async () => {
  const html = await renderHtml("/competitions/bmo-2");
  const text = visibleText(html);
  for (const pattern of [
    /around 100 qualifiers based on BMO1 results/,
    /[Ii]nvitations are due through schools alongside BMO1 results on 9 December 2026/,
    /not confirmation that invitations have been sent/,
    /1 February 2027.*3 February/,
    /future release date, not evidence that the current paper or solutions are already available/,
    /discretionary school entry is not available/,
    /informal sitting is not participation in the final/,
    /do not establish China-partner results dates, registration access or eligibility/,
    /21 January 2027, 17:00–20:30, with an 11 January entry deadline/,
    /already recorded, not new policies in this update/,
    /slightly over 100 UK-eligible students/,
    /British citizenship or having completed at least three full years of full-time secondary education in the UK/,
    /top-scoring students at UK schools who are not UK-eligible/,
    /does not mean every international student may enter on a score alone/,
    /Hilton London Metropole, 225 Edgware Road, London W2 1JU/,
    /registration from 10:00 and arrival by 10:30, the exam at 11:00–14:30/,
    /no official marks or certificates and mark schemes will not be made available/,
    /not to discuss the paper with non-attendees or discuss or post it online until the organiser actually publishes it/,
    /not a fixed permission to lift the embargo; wait for the actual official release/,
    /expects results within two weeks of the final; this is not a fixed publication date/,
  ]) assert.match(text, pattern);
  assert.match(html, /id="bmo2-verification-history"/);
  assert.match(html, /id="bmo2-final-paper-embargo"/);
  assert.match(html, /drive\.google\.com\/file\/d\/1no83IifV0YxOTmZUl4bDG8A2nuK6ko7r\/view/);
  assert.doesNotMatch(text, /still needs a current invitation or a discretionary school entry/);
  const comparison = visibleText(await renderHtml("/competition-compare"));
  assert.match(comparison, /Next published milestone/);
  assert.doesNotMatch(comparison, /Next contest date/);
});

test("SAT spring 2027 fee coverage is confirmed without implying new base prices or available seats", async () => {
  const html = await renderHtml("/assessments/sat");
  const text = visibleText(html);
  for (const pattern of [
    /Additional fees through June 2027/,
    /US\$68 test fee plus a US\$43 international fee totals US\$111/,
    /Select-center fee US\$24; late registration US\$38/,
    /changing the test center US\$34; cancellation US\$34; late cancellation US\$44/,
    /these base amounts are unchanged from this site's previous record/,
    /including centers in Hong Kong and Macao/,
    /does not confirm bookable mainland-China seats/,
    /not a guarantee of bookable centers or remaining seats/,
    /not an official policy publication date/,
  ]) assert.match(text, pattern);
  assert.match(html, /id="sat-fee-update"/);
  assert.match(html, /satsuite\.collegeboard\.org\/sat\/registration\/international-testing\/fees/);
  assert.doesNotMatch(text, /International fees through December 2026|has not published spring 2027 fees/);
});

test("NTU confirms the 2027 Gaokao-category window without lowering programme prerequisites", async () => {
  const html = await renderHtml("/destinations/singapore-undergraduate-mathematics-admissions");
  const text = visibleText(html);
  assert.match(text, /explicitly lists 15 October 2026–19 March 2027 for the PRC Gao Kao category/);
  assert.match(text, /not establish an extension, reopening or reduction in mathematics prerequisites/);
  assert.match(text, /a good senior-high advanced Mathematics grade/);
  assert.match(html, /id="sg-ntu-verification-history"/);
  assert.match(html, /emsr_intnl\.pdf/);
});

test("NTU current Gaokao route separates case-by-case graduation assessment from pending results", async () => {
  const html = await renderHtml("/destinations/singapore-undergraduate-mathematics-admissions");
  const section = html.match(/<section\b[^>]*id="sg-ntu-current-gaokao-route"[^>]*>[\s\S]*?<\/section>/)?.[0];
  assert.ok(section, "missing current NTU qualification branches");
  const text = visibleText(section);
  for (const pattern of [
    /unable to sit Gaokao who have good High School Graduation results/,
    /case-by-case assessment/,
    /not a general opt-out waiver/,
    /within three days of release/,
    /at least five AP Tests, each scored 4 or 5/,
    /AP results alone will not be considered/,
    /AST results are optional supplements/,
    /including English, Mathematics and one additional subject/,
    /non-Engineering and non-Science programmes/,
    /cannot stand alone/,
    /not a claim of a newly changed policy or guaranteed admission/,
  ]) assert.match(text, pattern);
  assert.match(html, /admissions\/undergraduate\/admissions\/undergraduate\/admission-guide\/international-qualifications\/prc-gaokao/);
});

test("AP China pages retire the open-registration warning after the original November cutoff", async () => {
  for (const slug of ["ap-precalculus", "ap-calculus-ab", "ap-calculus-bc", "ap-statistics"]) {
    const text = visibleText(await renderHtml(`/courses/${slug}`));
    assert.match(text, /报名缴费已截止|registration and payment have closed/i);
    assert.match(text, /12:00 noon Beijing time on 9 November 2026/);
    assert.match(text, /1 December|December 1/);
    assert.doesNotMatch(text, /student registration is open|subject confirmation are now open/);
  }
});

test("MTFC distinguishes Scenario Phase submissions, historical registration, and eligibility boundaries", async () => {
  const html = await renderHtml("/modeling/modeling-the-future-challenge");
  const text = visibleText(html);
  for (const pattern of [
    /November 8 at 23:59 Pacific/,
    /November 7 at 23:59 PST/,
    /Both show registration is closed/,
    /not an extension or reopened registration/,
    /Challenge Scenarios through the ICS account after registration/,
    /no account or current challenge content was accessed in this check/,
    /account-only tasks are not presented as a public paper archive/,
    /Access to materials does not relax the existing restriction/,
    /neither U\.S\. citizens nor U\.S\. permanent residents/,
    /not a replacement for 2026–27 eligibility, report page limits, or AI rules/,
    /metadata still names 2024/,
  ]) assert.match(text, pattern);
  assert.match(html, /competitionsciences\.org\/competitions\/2026-27-mtfc\//);
  const scenario = html.match(/<section\b[^>]*id="scenario-submission-2026-27"[^>]*>[\s\S]*?<\/section>/)?.[0];
  assert.ok(scenario, "MTFC must expose its Scenario Phase submission guidance");
  assert.match(scenario, /href="https:\/\/www\.mtfchallenge\.org\/rules-and-eligibility\/"/);
  for (const pattern of [
    /December 7, 2026 at noon Pacific, or December 8 at 04:00 in Beijing/,
    /all team members must be registered and listed on the Scenario Phase submission form in ICS/,
    /Submit the Scenario Quest Response electronically in ICS as a PDF or Microsoft Word document/,
    /do not allow late Scenario Quest submissions/,
    /require a Project Proposal/,
    /Each team member and the team coach must submit a completed waiver form/,
    /applies only to eligible registered teams/,
    /No ICS account was accessed/,
  ]) {
    assert.match(visibleText(scenario), pattern);
  }
  const current = html.match(/<article\b[^>]*data-resource-id="mtfc-actuarial-process-guide-current-resource"[^>]*>[\s\S]*?<\/article>/)?.[0];
  const historical = html.match(/<article\b[^>]*data-resource-id="mtfc-actuarial-process-guide-resource"[^>]*>[\s\S]*?<\/article>/)?.[0];
  assert.ok(current, "missing current official guide resource");
  assert.ok(historical, "missing retained historical guide resource");
  assert.match(current, /2026\/09\/Actuarial-Process-Guide-2026\.pdf/);
  assert.match(historical, /2024\/07\/MTFC-Actuarial-Process-Guide-2024-FINAL-min\.pdf/);
  assert.match(visibleText(historical), /historical 2024 link/);
  const ai = html.match(/<section\b[^>]*id="integrity-ai"[^>]*>[\s\S]*?<\/section>/)?.[0];
  assert.ok(ai, "missing MTFC AI rules");
  for (const pattern of [
    /AI may assist preliminary Risk Infographic design and presentation layout based on the team's own report content/,
    /Unedited AI-generated slides may not be submitted directly/,
    /AI may not write presentation scripts or Q&A answers/,
    /AI may not generate, draft, edit, rewrite, or paraphrase the Scenario Response, Project Proposal, or Project Report/,
    /This does not relax the prohibitions/,
  ]) assert.match(visibleText(ai), pattern);
  const calendar = await renderHtml("/calendar");
  const scenarioDeadline = calendar.match(/<article\b[^>]*data-event-id="mtfc-scenario-due-2026"[^>]*>[\s\S]*?<\/article>/)?.[0];
  assert.ok(scenarioDeadline, "missing MTFC Scenario Phase calendar event");
  assert.match(visibleText(scenarioDeadline), /12:00/);
  assert.match(visibleText(scenarioDeadline), /04:00/);
  const deadline = calendar.match(/<article\b[^>]*data-event-id="mtfc-registration-close-2026"[^>]*>[\s\S]*?<\/article>/)?.[0];
  assert.ok(deadline, "missing MTFC registration deadline calendar event");
  assert.match(visibleText(deadline), /Registration closed \(historical; sources disagree\)/);
  assert.match(visibleText(deadline), /November 8 at 23:59 Pacific/);
  assert.match(visibleText(deadline), /November 7 at 23:59 PST/);
  assert.match(visibleText(deadline), /does not establish the actual closure time/);
  const gaimme = await renderHtml("/modeling/gaimme-school-modeling-project");
  assert.match(gaimme, /data-resource-id="mtfc-actuarial-process-guide-resource"/);
  assert.doesNotMatch(gaimme, /data-resource-id="mtfc-actuarial-process-guide-current-resource"/);
});

test("League 2026 results are historical without inventing a contest date or score cutoff", async () => {
  const html = await renderHtml("/competitions/china-league");
  const text = visibleText(html);
  assert.match(html, /cms\.org\.cn\/article\/1525\.html/);
  for (const pattern of [
    /2026 First Prize public-review window has ended/,
    /October 14–21/,
    /official WeChat account/,
    /no numerical cutoffs, recipient count or CMO selection roster/,
    /TBD denotes missing official date evidence on this site/,
    /not a new registration or appeal opportunity/,
  ]) assert.match(text, pattern);
  assert.doesNotMatch(text, /latest entry.*remains the 2025 First Prize roster/);
  assert.match(visibleText(await renderHtml("/sources")), /not a new November announcement/);
});

test("AMC public-site listing is a potential-host route, not personal or China registration", async () => {
  for (const slug of ["amc-8", "amc-10", "amc-12"]) {
    const html = await renderHtml(`/competitions/${slug}`);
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
  assert.match(visibleText(await renderHtml("/sources")), /Listing does not guarantee a place, extend a deadline or authorise cross-region entry/);
});

test("HiMCM and MidMCM link the official Summary Sheet without offering Word submission", async () => {
  for (const slug of ["himcm", "midmcm"]) {
    const html = await renderHtml(`/modeling/${slug}`);
    const text = visibleText(html);
    assert.match(html, /contest\.comap\.org\/highschool\/contests\/himcm\/flyers\/HiMCM_Summary\.docx/);
    assert.match(text, /Official HiMCM \/ MidMCM Summary Sheet Word template/);
    assert.match(text, /Word file is not a substitute for the required PDF/);
  }
});

test("Noether 2026 results distinguish published award counts from unpublished scores", async () => {
  const html = await renderHtml("/competitions/yau-noether-mathematics-award");
  const text = visibleText(html);
  assert.match(text, /2026 winners announced/);
  assert.match(text, /1 Gold, 4 Silver, 5 Bronze and 5 Merit/);
  assert.match(text, /Raw scores and score cutoffs are not published/);
  assert.match(html, /yau-girls-contest\.tsinghua\.edu\.cn\/info\/1012\/1062\.htm/);
  assert.doesNotMatch(text, /eligibility review is under way|finalists will be notified/);
});

test("COMC 2026 shows current materials guidance and archives withdrawn release instructions", async () => {
  const html = await renderHtml("/competitions/comc");
  const text = visibleText(html);
  assert.match(text, /2026 registration closed/);
  assert.match(text, /Official 2026 English and Chinese papers added/);
  assert.match(text, /Earlier materials notice — historical/);
  assert.match(html, /https:\/\/cms\.math\.ca\/wp-content\/uploads\/2026\/11\/COMC-2026-Problems-en\.pdf/);
  assert.match(html, /https:\/\/cms\.math\.ca\/wp-content\/uploads\/2026\/11\/COMC-2026-Problems-zh\.pdf/);
  assert.match(text, /First capture is not a claimed publication date/);
  assert.doesNotMatch(text, /Registered schools: check your materials/);
  assert.match(text, /October 30 at 04:00 China Standard Time/);
  assert.match(text, /12:00 EDT/);
  assert.match(text, /16:00 EDT/);
  assert.match(text, /download time is not a student's start time/);
  assert.match(text, /retained only as a historical record/);
  assert.match(text, /Contest complete; preliminary scores expected in December/);
  assert.match(text, /marking is underway at (?:several )?Canadian universities/i);
  assert.match(text, /Official solutions are not yet available/i);
  assert.match(text, /final results, raw-score boundaries and later invitations remain unpublished/);
  assert.match(text, /Overview-calendar general registration deadline/);
  assert.match(html, /cms\.math\.ca\/competitions\/comc\/comc2026\/faq\/teachers\//);
  assert.doesNotMatch(text, /School registration is open|Independent-student entry is now open|Schools in China can now register|The home page gives October 29 at 16:00 EDT/);
});

async function render(path = "/") {
  const workerUrl = new URL("../dist/server/index.js", import.meta.url);
  // Reuse the production worker between requests. Query-busting every import
  // retains a new module instance for each page and exhausts the CI heap.
  const { default: worker } = await import(workerUrl.href);
  return worker.fetch(new Request(`http://localhost${path}`, { headers: { accept: "text/html" } }), {
    ASSETS: { fetch: async () => new Response("Not found", { status: 404 }) },
  }, { waitUntil() {}, passThroughOnException() {} });
}

async function renderHtml(path = "/") {
  const response = await render(path);
  assert.equal(response.status, 200, path);
  assert.match(response.headers.get("content-type") ?? "", /^text\/html\b/i, path);
  return response.text();
}

function childRoutes(html, directoryPath) {
  const prefix = `${directoryPath}/`;
  return [...new Set(
    [...html.matchAll(/href="([^"]+)"/g)]
      .map((match) => match[1].replaceAll("&amp;", "&"))
      .filter((href) => href.startsWith(prefix))
      .map((href) => new URL(href, "http://localhost").pathname)
      .filter((pathname) => !pathname.slice(prefix.length).includes("/")),
  )].sort();
}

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
  return decodeEntities(html.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim());
}

function escapeRegExp(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function requirementCard(html, id) {
  const escapedId = id.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const card = html.match(new RegExp(`<article\\b[^>]*data-requirement-id="${escapedId}"[^>]*>[\\s\\S]*?<\\/article>`))?.[0];
  assert.ok(card, `missing admission requirement ${id}`);
  return card;
}

function universityCompetitionRow(html, token) {
  const rows = [...html.matchAll(/<(tr|article)\b[^>]*>[\s\S]*?<\/\1>/gi)].map((match) => match[0]);
  const row = rows.find((candidate) => {
    const openingTag = candidate.match(/^<[^>]+>/)?.[0] ?? "";
    return (tagAttribute(openingTag, "data-search") ?? "").toLowerCase().includes(token.toLowerCase());
  });
  assert.ok(row, `missing university-competition row for ${token}`);
  return row;
}

function universityCompetitionRowById(html, id) {
  const escapedId = escapeRegExp(id);
  const row = html.match(new RegExp(`<tr\\b(?=[^>]*data-university-competition-id="${escapedId}")[^>]*>[\\s\\S]*?<\\/tr>`))?.[0];
  assert.ok(row, `missing university-competition row ${id}`);
  return row;
}

function tagAttribute(tag, name) {
  const escapedName = name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return tag.match(new RegExp(`\\b${escapedName}\\s*=\\s*(["'])(.*?)\\1`, "i"))?.[2];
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

test("renders the current international mathematics resource library home", async () => {
  const html = await renderHtml();
  assert.match(html, /国际升学数学资料库/);
  assert.match(html, /面向中国中学生的数学竞赛、建模、科研、夏校、国际课程与入学考试资料/);
  assert.match(html, /Mathematics competitions, modeling, research, summer programs, international curricula and admissions tests/);
  for (const href of ["/programs", "/courses-tests", "/destinations", "/calendar", "/resources"]) {
    assert.match(html, new RegExp(`href="${href}"`), href);
  }
  const homeEntryList = html.match(/<nav\b[^>]*class="[^"]*home-entry-list[^"]*"[^>]*>[\s\S]*?<\/nav>/)?.[0];
  assert.ok(homeEntryList, "home has no primary-entry list");
  assert.doesNotMatch(homeEntryList, /href="\/university-competitions"/, "the university-competition directory must not be a top-level home entry");
  assert.doesNotMatch(html, staleDemoCopy);
});

test("keeps the maintenance guide internal", async () => {
  const home = await renderHtml();
  assert.doesNotMatch(home, /href=["']\/maintenance["']/);
  assert.doesNotMatch(home, /维护说明|>Maintenance</);
  const response = await render("/maintenance");
  assert.equal(response.status, 404);
});

test("shows one context-specific academic-integrity notice on relevant pages", async () => {
  for (const [path, context, pattern] of [
    ["/competitions/amc-12", "competition", /仅在规定队伍范围内协作/],
    ["/courses/ap-calculus-ab", "exam", /考试须由考生本人/],
    ["/assessments/tmua", "exam", /不得代考、场外求助/],
    ["/modeling/himcm", "research", /数据、代码及 AI 协助/],
    ["/research", "research", /不得代写、抄袭/],
    ["/research/integrity", "research", /伪造证明、数据、图像与引用/],
    ["/summer/promys", "application", /申请题、作品和申请材料/],
    ["/journals", "publication", /重复投稿、预印本和 AI 使用/],
    ["/journals/rose-hulman-undergraduate-mathematics-journal", "publication", /目标刊物现行政策/],
  ]) {
    const html = await renderHtml(path);
    assert.equal((html.match(/data-academic-integrity=/g) ?? []).length, 1, path);
    assert.match(html, new RegExp(`data-academic-integrity=["']${context}["']`), path);
    assert.match(html, /诚信提醒/);
    assert.match(html, pattern, path);
  }

  for (const path of ["/research", "/journals", "/journals/rose-hulman-undergraduate-mathematics-journal"]) {
    assert.match(await renderHtml(path), /href=["']\/research\/integrity["']/, path);
  }
  assert.doesNotMatch(await renderHtml("/research/integrity"), /href=["']\/research\/integrity["']/);

  for (const path of ["/", "/calendar", "/sources", "/official-sites"]) {
    assert.doesNotMatch(await renderHtml(path), /data-academic-integrity=/, path);
  }
});

test("renders one private engagement and feedback module on every page", async () => {
  const turnstileConfigured = Boolean(process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY?.trim());
  for (const path of ["/", "/calendar", "/competitions/amc-12"]) {
    const html = await renderHtml(path);
    assert.equal((html.match(/data-static-component=["']engagement["']/g) ?? []).length, 1, path);
    assert.match(html, /data-engagement-helpful/);
    assert.match(html, /aria-pressed=["']false["']/);
    assert.doesNotMatch(html, /data-engagement-(?:site-visits|page-views)/, `${path} exposes private traffic totals`);
    assert.match(html, /data-feedback-dialog/);
    for (const field of ["category", "message", "contact", "website"]) {
      assert.match(html, new RegExp(`name=["']${field}["']`), `${path} is missing ${field}`);
    }
    assert.match(html, /留言不会公开/);
    assert.doesNotMatch(html, /data-feedback-list|\/(?:v1\/admin|admin\/api)|管理后台登录/);
    if (turnstileConfigured) {
      assert.match(html, /<section\b[^>]*data-turnstile-site-key=/, `${path} has no Turnstile site key`);
      assert.match(html, /<div\b[^>]*data-turnstile-like/, `${path} has no like challenge container`);
      assert.match(html, /<div\b[^>]*data-turnstile-feedback/, `${path} has no feedback challenge container`);
      assert.match(html, /src=["']https:\/\/challenges\.cloudflare\.com\/turnstile\/v0\/api\.js\?render=explicit["']/, `${path} has no Turnstile API script`);
    } else {
      assert.doesNotMatch(html, /<(?:section|div)\b[^>]*data-turnstile-(?:site-key|like|feedback)|src=["']https:\/\/challenges\.cloudflare\.com\/turnstile\//, `${path} loads Turnstile without a site key`);
    }
  }
});

test("renders track directories and category-specific archives, calendars and comparisons", async () => {
  for (const [path, pattern] of [
    ["/catalog", /全部条目/],
    ["/programs", /竞赛与项目/],
    ["/courses-tests", /课程与考试/],
    ["/archive", /分类数据档案/],
    ["/competitions", /数学竞赛/],
    ["/university-competitions", /大学.*数学竞赛/],
    ["/modeling", /数学建模/],
    ["/research", /数学科研/],
    ["/journals", /中学生数学论文期刊与投稿/],
    ["/summer", /夏校与夏令营/],
    ["/courses", /数学课程与统考/],
    ["/assessments", /数学入学考试与定量测评/],
    ["/competition-results", /竞赛奖项与分数线/],
    ["/course-scores", /数学课程成绩与等级档案/],
    ["/assessment-scores", /数学入学考试与定量测评成绩档案/],
    ["/calendar", /日期与报名日历/],
    ["/competition-calendar", /竞赛日历/],
    ["/course-calendar", /数学课程统考日历/],
    ["/assessment-calendar", /数学入学考试与定量测评日历/],
    ["/compare", /分类比较/],
    ["/competition-compare", /竞赛比较/],
    ["/course-compare", /数学课程体系比较/],
    ["/assessment-compare", /数学入学考试与定量测评比较/],
    ["/past-papers", /数学真题、样卷与答案入口/],
    ["/resources", /资料中心/],
    ["/syllabi", /官方考纲、范围、样卷与教材/],
    ["/destinations", /按留学地区查询数学要求/],
    ["/universities", /学校与专业考试要求/],
    ["/official-sites", /官网导航/],
  ]) {
    assert.match(await renderHtml(path), pattern, path);
  }
});

test("renders a filterable directory of university-organized mathematics competitions with clear organizer boundaries", async () => {
  const competitions = await renderHtml("/competitions");
  assert.match(
    competitions,
    /<a\b(?=[^>]*data-competition-category="university-organized")(?=[^>]*href="\/university-competitions")[^>]*>/,
    "the competition directory has no university-organized category card",
  );

  const html = await renderHtml("/university-competitions");
  assert.match(html, /data-static-component="university-competition-directory"/);
  for (const filter of ["query", "region", "organizer", "status", "china"]) {
    assert.match(html, new RegExp(`data-university-competition-filter="${filter}"`), `missing ${filter} filter`);
  }

  const rowTags = [...html.matchAll(/<(?:tr|article)\b[^>]*>/gi)]
    .map((match) => match[0])
    .filter((tag) => tagAttribute(tag, "data-search"));
  assert.ok(rowTags.length >= 10, "the university-competition directory contains too few verified records");
  for (const tag of rowTags) {
    for (const attribute of ["data-search", "data-region", "data-organizer-type", "data-status", "data-china-access"]) {
      assert.ok(tagAttribute(tag, attribute), `university-competition row is missing ${attribute}`);
    }
  }

  const hmmt = universityCompetitionRow(html, "hmmt");
  assert.match(hmmt, /student[- ]run|student organi[sz]ation|学生(?:组织|运营|主办)/i, "HMMT's student-run relationship is unclear");
  const cemc = universityCompetitionRow(html, "cemc");
  assert.match(cemc, /University of Waterloo|滑铁卢大学/i);
  assert.match(cemc, /Centre for Education in Mathematics and Computing|数学与计算教育中心|大学部门|university (?:centre|department)/i, "CEMC's university-unit relationship is unclear");
  assert.match(html, /Mathematics Prize for Girls \(MPFG\)/i);
  assert.match(html, /Advantage Testing Foundation/i);
  assert.match(html, /举办地|场地|host(?:ed)? (?:at|on)|venue|not (?:organized|run) by MIT/i, "MPFG must distinguish its organizer from its MIT venue");

  for (const officialUrl of [
    /href="https:\/\/www\.hmmt\.org\//i,
    /href="https:\/\/(?:www\.)?cemc\.uwaterloo\.ca\//i,
  ]) assert.match(html, officialUrl);
  assert.match(html, /最后更新/);
  assert.match(html, /Last updated/i);
});

test("renders one resolvable detail route for every university-competition record", async () => {
  const directory = await renderHtml("/university-competitions");
  const rootTag = directory.match(/<div\b[^>]*data-static-component="university-competition-directory"[^>]*>/)?.[0];
  assert.ok(rootTag, "the university-competition directory has no record manifest");
  const ids = (tagAttribute(rootTag, "data-record-ids") ?? "").split("|").filter(Boolean);
  assert.ok(ids.length >= 39, "the university-competition manifest must retain the current 39-record baseline");
  assert.equal(new Set(ids).size, ids.length, "the university-competition manifest contains duplicate IDs");
  for (const id of ids) assert.match(id, /^[a-z0-9]+(?:-[a-z0-9]+)*$/, `unsafe university-competition ID: ${id}`);

  const expectedRoutes = ids.map((id) => `/university-competitions/${id}`).sort();
  assert.deepEqual(childRoutes(directory, "/university-competitions"), expectedRoutes, "directory links do not cover every detail route exactly once");

  for (const id of ids) {
    const route = `/university-competitions/${id}`;
    const row = universityCompetitionRowById(directory, id);
    const titleAnchor = row.match(new RegExp(`<a\\b(?=[^>]*href="${escapeRegExp(route)}")[^>]*>[\\s\\S]*?<\\/a>`))?.[0];
    assert.ok(titleAnchor, `${id} has no detail link in the directory`);
    const title = visibleText(titleAnchor);
    assert.ok(title.length > 2, `${id} has no project-specific title`);
    const officialHref = [...row.matchAll(/<a\b[^>]*href="(https:\/\/[^"#]+)"[^>]*>/gi)].map((match) => decodeEntities(match[1]))[0];
    assert.ok(officialHref, `${id} has no HTTPS official link in the directory`);

    const detail = await renderHtml(route);
    const detailText = visibleText(detail);
    assert.match(detail, /data-university-competition-detail/, `${route} has no detail marker`);
    assert.match(detail, new RegExp(`data-university-competition-id="${escapeRegExp(id)}"`), `${route} identifies the wrong record`);
    assert.ok(detailText.includes(title), `${route} is missing its project-specific title`);
    assert.match(detailText, /主办关系/, `${route} is missing the Chinese organizer relationship`);
    assert.match(detailText, /Organizer relationship/i, `${route} is missing the English organizer relationship`);
    assert.match(detailText, /中国学生路径/, `${route} is missing the Chinese access path`);
    assert.match(detailText, /Access from China/i, `${route} is missing the English access path`);
    assert.match(detail, new RegExp(`href="${escapeRegExp(officialHref.replaceAll("&", "&amp;"))}"`), `${route} is missing its HTTPS official link`);
    const verifiedTag = detail.match(/<[^>]+\bdata-last-verified="[^"]+"[^>]*>/)?.[0];
    assert.ok(verifiedTag, `${route} has no last-verification date`);
    assert.match(tagAttribute(verifiedTag, "data-last-verified") ?? "", /^\d{4}-\d{2}-\d{2}$/, `${route} has an invalid last-verification date`);
    assert.match(detailText, /最后核验/, `${route} is missing the Chinese verification label`);
    assert.match(detailText, /Last verified/i, `${route} is missing the English verification label`);
  }
});

test("renders calendars from 2026 with past milestones archived consistently", async () => {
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

  for (const [path, fixedTrack] of routeTracks) {
    const html = await renderHtml(path);
    const rootTag = html.match(/<div\b[^>]*data-static-component=(['"])calendar\1[^>]*>/i)?.[0];
    assert.ok(rootTag, `${path} has no calendar root`);
    assert.equal(tagAttribute(rootTag, "data-calendar-start"), calendarStart, `${path} has the wrong calendar start`);
    assert.equal(tagAttribute(rootTag, "data-fixed-track") ?? "", fixedTrack ?? "", `${path} has the wrong fixed track`);
    assert.match(html, /data-calendar-group=["']current["']/, `${path} has no current calendar group`);
    assert.match(html, /data-calendar-group=["']history["']/, `${path} has no history calendar group`);
    assert.match(html, /data-calendar-period-link=["']history["']/, `${path} has no direct history control`);
    assert.match(html, /href=["'][^"']*\?period=history#calendar-results["']/, `${path} has no shareable history link`);

    const entries = calendarEntries(html);
    assert.ok(entries.length > 0, `${path} has no calendar entries`);
    const keys = entries.map((entry) => `${entry.projectId}:${entry.eventId}`);
    assert.equal(new Set(keys).size, keys.length, `${path} repeats a calendar event`);

    for (const entry of entries) {
      assert.ok(entry.eventId && entry.projectId && entry.track && entry.status && entry.date && entry.endDate, `${path} has an incomplete calendar entry`);
      if (fixedTrack) assert.equal(entry.track, fixedTrack, `${path} contains ${entry.track}`);
      assert.match(entry.date, isoDate, `${path} exposes an undated milestone as a calendar event: ${entry.projectId}:${entry.eventId}`);
      assert.ok(entry.date >= calendarStart, `${path} shows a pre-2026 date: ${entry.date}`);
      assert.match(entry.endDate, isoDate, `${path} has an invalid end date for ${entry.eventId}`);
      const expectedPeriod = entry.endDate < today ? "history" : "current";
      assert.equal(entry.period, expectedPeriod, `${path} files ${entry.projectId}:${entry.eventId} under the wrong period`);
      if (entry.period === "history" && entry.status === "confirmed") confirmedHistoryCount += 1;
    }
    entriesByRoute.set(path, entries);
  }

  const mainEntries = entriesByRoute.get("/calendar");
  for (const [path, track] of [...routeTracks].slice(1)) {
    const expected = mainEntries.filter((entry) => entry.track === track).map((entry) => `${entry.projectId}:${entry.eventId}:${entry.period}`).sort();
    const actual = entriesByRoute.get(path).map((entry) => `${entry.projectId}:${entry.eventId}:${entry.period}`).sort();
    assert.deepEqual(actual, expected, `${path} differs from the ${track} subset of /calendar`);
  }
  assert.equal(confirmedHistoryCount, 0, "elapsed milestones still use the current-cycle confirmed status");
});

test("keeps subject curricula separate from admissions assessments", async () => {
  const courseHtml = await renderHtml("/courses");
  assert.match(courseHtml, /Mathematics curricula and subject exams/);
  assert.match(courseHtml, /AP、Cambridge International、Pearson Edexcel International 与 IB 数学考纲、考试形式、成绩和官方资料/);
  assert.match(courseHtml, /href="\/courses\/ap-calculus-ab"/);
  assert.match(courseHtml, /href="\/courses\/ap-calculus-bc"/);

  const assessmentHtml = await renderHtml("/assessments");
  assert.match(assessmentHtml, /Mathematics admissions tests and quantitative assessments/);
  assert.match(assessmentHtml, /大学和中学入学考试的数学部分，以及学校组织的数学与定量测评/);
  assert.match(assessmentHtml, /href="\/assessments\/tmua"/);

  for (const [path, pattern] of [
    ["/courses/ap-calculus-ab", /AP Calculus AB/],
    ["/courses/ap-calculus-bc", /AP Calculus BC/],
    ["/assessments/tmua", /TMUA/],
  ]) {
    const html = await renderHtml(path);
    assert.match(html, pattern, path);
    assert.match(html, /来源|Sources/, path);
  }
});

test("renders destination guides with mathematics-only scope and official sources", async () => {
  const directoryHtml = await renderHtml("/destinations");
  assert.match(directoryHtml, /高中数学资格、专业先修要求、额外数学入学考试和中国学生报名方式/);

  const requiredGuides = new Map([
    ["/destinations/united-states-undergraduate-mathematics-requirements", /美国本科申请：数学课程与考试要求/],
    ["/destinations/uk-undergraduate-mathematics-admissions", /英国本科数学及高数学含量专业申请/],
    ["/destinations/singapore-undergraduate-mathematics-admissions", /新加坡本科数学及高数学含量专业申请/],
    ["/destinations/australia", /澳大利亚本科申请：数学课程与考试体系/],
    ["/destinations/canada-undergraduate-mathematics-requirements", /加拿大本科申请：数学课程与考试要求/],
    ["/destinations/europe-other", /欧洲其他国家本科申请：数学课程与考试体系/],
  ]);
  const routes = childRoutes(directoryHtml, "/destinations");
  assert.ok(routes.length > 0, "/destinations should expose destination guides");
  for (const path of requiredGuides.keys()) {
    assert.ok(routes.includes(path), `${path} should be linked from /destinations`);
  }

  for (const path of routes) {
    const html = await renderHtml(path);
    const title = requiredGuides.get(path);
    if (title) assert.match(html, title, path);
    assert.match(html, /仅数学相关要求/);
    assert.match(html, /最后更新/);
    assert.match(html, /id="sources"/);
    assert.match(html, /Official sources/);
  }
});

test("renders searchable school and programme test requirements with official evidence", async () => {
  const html = await renderHtml("/universities");

  assert.match(html, /学校与专业考试要求/);
  assert.match(html, /School and programme test requirements/);
  assert.match(html, /data-static-component="admission-requirements"/);
  for (const filter of ["q", "country", "project", "type"]) {
    assert.match(html, new RegExp(`data-filter="${filter}"`), `missing ${filter} requirement filter`);
  }

  for (const [id, patterns] of [
    ["cambridge-tmua-2027", [/University of Cambridge/, /G100/, /TMUA/]],
    ["cambridge-mathematics-step-2027", [/University of Cambridge/, /G100/, /STEP/]],
    ["lse-tmua-required-2027", [/London School of Economics and Political Science/, /L101/, /TMUA/]],
    ["us-mit-sat-act-required", [/Massachusetts Institute of Technology/, /SAT/, /ACT/]],
    ["ca-waterloo-euclid-csmc-considered", [/University of Waterloo/, /Euclid/, /CSMC/]],
  ]) {
    const card = requirementCard(html, id);
    for (const pattern of patterns) assert.match(card, pattern, `${id} is missing ${pattern}`);
  }

  const requirementIds = [...html.matchAll(/data-requirement-id="([^"]+)"/g)].map((match) => match[1]);
  assert.ok(requirementIds.length > 0, "the university requirement directory has no records");
  assert.equal(new Set(requirementIds).size, requirementIds.length, "the university requirement directory repeats a record");
  assert.match(html, /href="https:\/\//i, "the university requirement directory has no direct official source");
});

test("links test and competition detail pages back to matching school requirements", async () => {
  for (const [path, projectId] of [
    ["/assessments/tmua", "tmua"],
    ["/assessments/step", "step"],
    ["/assessments/sat", "sat"],
    ["/assessments/act", "act"],
    ["/competitions/euclid", "euclid"],
    ["/competitions/csmc", "csmc"],
  ]) {
    const html = await renderHtml(path);
    assert.match(html, /id="admission-requirements"/, `${path} is missing its school-requirement section`);
    assert.match(html, new RegExp(`href="/universities\\?project=${projectId}"`), `${path} does not link to its filtered school requirements`);
  }
});

test("renders official learning-resource directories and project sections", async () => {
  const directoryHtml = await renderHtml("/resources");
  assert.match(directoryHtml, /data-resource-id=/);
  assert.match(directoryHtml, /打开官方资料/);
  assert.match(directoryHtml, /Official learning resources/);

  for (const path of [
    "/competitions/amc-8",
    "/modeling/himcm",
    "/research/start",
    "/summer/promys",
    "/courses/ap-calculus-ab",
    "/assessments/sat",
  ]) {
    const html = await renderHtml(path);
    assert.match(html, /id="official-learning-resources"/, path);
    assert.match(html, /data-resource-id=/, path);
    assert.match(html, /Open official resource/, path);
  }
});

test("separates formal modeling competitions from open modeling projects", async () => {
  const directoryHtml = await renderHtml("/modeling");
  for (const pattern of [/数学建模竞赛/, /开放建模项目与训练/, /地区受限项目/, /MidMCM/, /SCUDEM/, /MCM\/ICM/, /M3 Open Mathematical Modeling Project Library/, /SIMIODE Differential-Equations Modeling Scenarios/, /COMAP Mathematical Modeling Modules/]) {
    assert.match(directoryHtml, pattern);
  }
  const scopedProjectIds = directoryHtml.match(/data-project-ids="([^"]+)"/)?.[1].split("|") ?? [];
  assert.deepEqual(new Set(scopedProjectIds), new Set(["himcm", "immc", "midmcm", "scudem", "mcm-icm", "m3-challenge", "modeling-the-future-challenge", "mmcss-hsmmc"]));
  for (const openProjectId of ["comap-modeling-modules-project", "m3-open-modeling-projects", "simiode-modeling-scenarios", "gaimme-school-modeling-project"]) {
    assert.ok(!scopedProjectIds.includes(openProjectId), `open project is inside the formal competition catalog: ${openProjectId}`);
  }
  const filterOptionText = [...directoryHtml.matchAll(/<option\b[^>]*>([\s\S]*?)<\/option>/g)]
    .map((match) => match[1].replace(/<!--.*?-->/g, " ").replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim());
  for (const internalCode of ["undergraduate", "hong-kong", "shanghai", "united-kingdom"]) {
    assert.ok(!filterOptionText.some((text) => text === internalCode || text.startsWith(`${internalCode} /`)), `raw filter code is visible: ${internalCode}`);
  }

  for (const [path, pattern] of [
    ["/modeling/midmcm", /中国学生报名/],
    ["/modeling/scudem", /中国大陆参赛的提交事项/],
    ["/modeling/mcm-icm", /中国学校可通过 COMAP 全球报名系统参赛/],
    ["/modeling/m3-challenge", /仅在中国就读不能直接报名/],
    ["/modeling/m3-open-modeling-projects", /不是正式参赛/],
    ["/modeling/comap-modeling-modules", /教师须先填写身份表/],
  ]) {
    const html = await renderHtml(path);
    assert.match(html, pattern, path);
    assert.match(html, /id="official-learning-resources"/, path);
  }

  assert.doesNotMatch(await renderHtml("/modeling/m3-open-modeling-projects"), /id="past-papers"/);
  assert.doesNotMatch(await renderHtml("/modeling/comap-modeling-modules"), /id="past-papers"/);

  for (const [path, duplicateResourceId] of [
    ["/modeling/midmcm", "midmcm-problems-results"],
    ["/modeling/scudem", "scudem-past-problems-results"],
    ["/modeling/mcm-icm", "mcm-icm-problems-results-resource"],
    ["/modeling/m3-challenge", "m3-past-problems-winning-papers"],
    ["/modeling/modeling-the-future-challenge", "mtfc-example-projects-resource"],
  ]) {
    assert.doesNotMatch(await renderHtml(path), new RegExp(`data-resource-id="${duplicateResourceId}"`), `${path} repeats its past-problem link in the learning-resource section`);
  }

  const immcHtml = await renderHtml("/modeling/immc");
  for (const pattern of [
    /2026 最终：68 队/,
    /2026 final: 68 teams/,
    /Team 2026033/,
    /Shanghai High School International Division/,
    /9（13\.2%）/,
    /9 \(13\.2%\)/,
    /2026033_Paper\.pdf/,
    /2026033_Presentation\.pdf/,
  ]) assert.match(immcHtml, pattern, `/modeling/immc is missing ${pattern}`);
  assert.doesNotMatch(immcHtml, /待峰会公布|Pending summit/, "/modeling/immc still presents the 2026 result as pending");
});

test("separates research programs by access and organizer type", async () => {
  const directoryHtml = await renderHtml("/research");
  for (const label of ["CrowdMath", "MIT PRIMES", "Pioneer Research", "丘成桐数学奖"]) {
    assert.match(directoryHtml, new RegExp(label), label);
  }
  assert.match(directoryHtml, /商业导师项目/);
  assert.match(directoryHtml, /中国学生路径/);

  for (const [path, pattern] of [
    ["/research/crowdmath", /可直接注册 AoPS 账户/],
    ["/research/mit-primes", /仅限居住在美国的高中 10–11 年级学生/],
    ["/research/pioneer-research-institute", /收费在线项目/],
    ["/research/yau-high-school-mathematics-award", /研究成果竞赛|科研竞赛/],
  ]) {
    const html = await renderHtml(path);
    assert.match(html, pattern, path);
    assert.match(html, /id="official-learning-resources"/, path);
  }
});

test("uses the published 2026 Yau schedule without an unsupported review stage", async () => {
  const html = await renderHtml("/research/yau-high-school-mathematics-award");
  assert.match(html, /2026 报名与报告提交/);
  assert.match(html, /2026 分赛区评审与答辩/);
  assert.doesNotMatch(html, /参赛材料审核|Submission Materials Review|2026-09-16|2026-09-30/);
});

test("renders revised Yau dates and in-person mathematics semifinals without promoting semifinalists to finalists", async () => {
  const html = await renderHtml("/research/yau-high-school-mathematics-award");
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
    /Reports, slides and defense may use Chinese or English/,
    /Near Zhejiang University's Zijingang Campus; not confirmed as on-campus/,
    /assigned days, times and precise venues await final regional notices/,
    /Sun Yat-sen University/,
    /15 September, 24:00/,
    /no extension, late-entry, or reopening notice was found/,
    /December 5–6 final and awards at Tsinghua remain unchanged/,
  ]) assert.match(text, pattern);
  const finalistReviewRow = [...html.matchAll(/<tr\b[^>]*>[\s\S]*?<\/tr>/g)]
    .map((match) => match[0]).find((row) => row.includes("2026 Public Review of Global-Finalist Lists and Reports"));
  assert.ok(finalistReviewRow, "missing global-finalist report review milestone");
  assert.match(visibleText(finalistReviewRow), /2026-11-13 — 2026-11-19/);
  assert.doesNotMatch(finalistReviewRow, /2026-11-03|2026-11-09|2026-11-15/);
  assert.match(html, /https:\/\/www\.yau-awards\.com\/show-86-63\.html/);
  assert.match(html, /https:\/\/www\.yau-awards\.com\/show-86-64\.html/);
  assert.doesNotMatch(html, /href=["']https?:\/\/(?:www\.)?yau-awards\.science/);
});

test("keeps Yau 2026 Asian and mainland finalist review windows separate", async () => {
  const html = await renderHtml("/research/yau-high-school-mathematics-award");
  const text = visibleText(html);
  for (const pattern of [
    /11 teams across all subjects, including 2 mathematics teams/,
    /November 17–23 until 24:00 Beijing time/,
    /four North-American teams reached the global final/i,
    /North[\s\S]*American review ran[\s\S]*November 19[\s\S]*25[\s\S]*24:00[\s\S]*Beijing time/i,
    /does not extend the mainland-China November 13–19 review window or reopen registration/,
    /not a mainland-China extension, late-entry or region-transfer route/,
  ]) assert.match(text, pattern);
  const rows = [...html.matchAll(/<tr\b[^>]*>[\s\S]*?<\/tr>/g)].map((match) => match[0]);
  const asiaMilestone = rows.find((row) => row.includes("2026 Asian-Region Global-Finalist Public Review"));
  assert.ok(asiaMilestone, "missing Asian-region public-review milestone");
  assert.match(visibleText(asiaMilestone), /2026-11-17 — 2026-11-23/);
  assert.match(visibleText(asiaMilestone), /Asian region; Beijing time/);
  const northAmericaMilestone = rows.find((row) => row.includes("2026 North-American Global-Finalist Public Review"));
  assert.ok(northAmericaMilestone, "missing North-American public-review milestone");
  assert.match(visibleText(northAmericaMilestone), /2026-11-19 — 2026-11-25/);
  const mainlandMilestone = rows.find((row) => row.includes("2026 Public Review of Global-Finalist Lists and Reports"));
  assert.match(visibleText(mainlandMilestone), /2026-11-13 — 2026-11-19/);
  assert.doesNotMatch(mainlandMilestone, /2026-11-23/);
  assert.match(html, /https:\/\/www\.yau-awards\.com\/show-86-66\.html/);
  assert.doesNotMatch(text, /no 2026 global-finalist notice was found/);
});

test("renders a separate mathematics journal directory with detailed submission records", async () => {
  const researchHtml = await renderHtml("/research");
  assert.match(researchHtml, /href="\/journals"/);
  assert.match(researchHtml, /期刊与刊物目录/);

  const directoryHtml = await renderHtml("/journals");
  assert.match(directoryHtml, /data-static-component="journal-directory"/);
  for (const pattern of [
    /按论文内容选择/,
    /纯数学、定理与证明/,
    /建模、统计、计算与数据/,
    /原创问题与题解/,
    /题解署名不等同于研究论文发表/,
    /Journal of Emerging Investigators 当前官网明确不收 Mathematics/,
  ]) assert.match(directoryHtml, pattern);
  for (const label of ["R-HUMJ", "JHSS", "NHSJS", "Parabola", "Crux", "Mathematical Reflections", "JIS", "INTEGERS", "EJC"]) {
    assert.match(directoryHtml, new RegExp(label), label);
  }
  assert.equal(childRoutes(directoryHtml, "/journals").length, 16);

  for (const [path, patterns] of [
    ["/journals/journal-of-high-school-science", [/主要 Topic/, /95 美元投稿费/, /两名独立评审/, /许可证简称与所链接法律文本存在不一致/]],
    ["/journals/national-high-school-journal-of-science", [/Mathematics (?:&|&amp;) Statistics/, /280 美元/, /1—2 名专家评审/, /最多 20 页/]],
    ["/journals/columbia-junior-science-journal", [/2026-09-30/, /纯数学适配/, /官网未把它描述为双盲专业同行评审/]],
    ["/journals/rose-hulman-undergraduate-mathematics-journal", [/高中生/, /Sponsor/, /教师不得共同署名/, /转让全部版权/]],
    ["/journals/mathematical-reflections", [/编辑遴选型出版物/, /LaTeX 源码/, /题解署名/, /不等于同行评审论文/, /2026 年第 3 期题解/, /mr_3_2026_solutions\.pdf/]],
    ["/journals/journal-of-integer-sequences", [/OEIS A-number/, /完全免费/, /中国邮箱/, /正文不得由 LLM 撰写/]],
  ]) {
    const html = await renderHtml(path);
    for (const pattern of patterns) assert.match(html, pattern, `${path}: ${pattern}`);
    assert.match(html, /官方投稿入口与材料/, path);
    assert.match(html, /最后更新/, path);
    assert.doesNotMatch(html, /加入规划器|Add to planner|研究节点|Research milestones/, path);
  }
});

test("renders a research skills matrix, proficiency standards and learning path", async () => {
  const directoryHtml = await renderHtml("/research");
  assert.match(directoryHtml, /href="\/research\/skills"/);
  assert.match(directoryHtml, /数学科研技能与工具/);

  const html = await renderHtml("/research/skills");
  for (const pattern of [
    /掌握程度怎么判断/,
    /所有数学研究都要具备的能力/,
    /软件与工具应掌握到什么程度/,
    /按研究类型选择技能组合/,
    /从基础到独立项目的学习路径/,
    /项目文件与研究记录/,
    /提交前的技术与诚信检查/,
  ]) {
    assert.match(html, pattern);
  }
  for (const tool of ["Python", "MATLAB", "LaTeX", "Jupyter", "Git", "Zotero", "SageMath", "SymPy"]) {
    assert.match(html, new RegExp(tool), tool);
  }
  for (const resourceId of [
    "research-skills-resource-mit-proof",
    "research-skills-resource-python",
    "research-skills-resource-matlab",
    "research-skills-resource-overleaf",
    "research-skills-resource-git",
    "research-skills-resource-zotero",
  ]) {
    assert.match(html, new RegExp(`data-resource-id="${resourceId}"`), resourceId);
  }
});

test("renders a mathematics social-practice guide with official resources", async () => {
  const directoryHtml = await renderHtml("/research");
  assert.match(directoryHtml, /数学相关社会实践与社区项目/);
  assert.match(directoryHtml, /Methods and practical guidance/);

  const html = await renderHtml("/research/math-social-practice");
  for (const pattern of [/数学公益课堂/, /公益数据分析/, /社区运筹优化/, /申请材料可使用的证据/, /隐私、版权与伦理/]) {
    assert.match(html, pattern);
  }
  for (const sourceLabel of ["Julia Robinson Mathematics Festival", "Math Circle Network", "Zooniverse", "国家统计局", "世界银行", "联合国儿童基金会"]) {
    assert.match(html, new RegExp(sourceLabel), sourceLabel);
  }
  assert.match(html, /id="official-learning-resources"/);
});

test("renders a searchable official-site directory without third-party sources", async () => {
  const html = await renderHtml("/official-sites");
  assert.match(html, /Official website directory/);
  assert.match(html, /data-static-component="official-sites"/);
  for (const groupId of ["competition", "modeling", "research", "journal", "summer", "curriculum", "assessment", "university-united-states", "university-united-kingdom", "university-singapore", "university-australia", "university-canada", "university-other-europe"]) {
    assert.match(html, new RegExp(`data-official-site-group="${groupId}"`), groupId);
  }
  for (const sourceId of ["sat-home", "act-home", "himcm-home", "hmmt-home-season30", "aksf-home", "uk-ucas-how-to-apply", "sg-nus-gaokao-2026"]) {
    assert.match(html, new RegExp(`data-source-id="${sourceId}"`), sourceId);
  }
  assert.doesNotMatch(html, /data-source-kind="secondary-archive"/);
  const entryIds = [...html.matchAll(/data-entry-id="([^"]+)"/g)].map((match) => match[1]);
  assert.ok(entryIds.length > 70, "official-site directory should contain project and university entries");
  assert.equal(new Set(entryIds).size, entryIds.length, "official-site directory contains duplicate entry IDs");
  for (const tag of html.match(/<a\b[^>]*data-source-kind="[^"]+"[^>]*>/g) ?? []) {
    assert.match(tag, /href="https:\/\//i, `official-site link is not HTTPS: ${tag}`);
  }
});

test("renders translated mathematics syllabus records and official materials", async () => {
  for (const [path, title] of [
    ["/syllabi/amc-8-current-scope", /AMC 8/],
    ["/syllabi/hmmt-published-format", /HMMT/],
    ["/syllabi/ap-calculus-ab-2026-27", /AP Calculus AB/],
    ["/syllabi/esat-2027-entry", /ESAT/],
  ]) {
    const html = await renderHtml(path);
    assert.match(html, title, path);
    assert.match(html, /中文译文说明/, path);
    assert.match(html, /Official sources and versions/, path);
    assert.match(html, /id="official-syllabus-materials"/, path);
    assert.match(html, /data-resource-id=/, path);
  }
});

test("renders past-paper sources, empty states and copyright notices", async () => {
  const directoryHtml = await renderHtml("/past-papers");
  assert.match(directoryHtml, /data-past-paper-id=/);
  assert.match(directoryHtml, /官方来源/);
  assert.match(directoryHtml, /第三方整理/);
  assert.match(directoryHtml, /暂未找到可核验的公开入口/);
  assert.match(directoryHtml, /does not copy or host test files/);

  for (const path of [
    "/competitions/amc-12",
    "/competitions/hmmt",
    "/competitions/euclid",
    "/modeling/himcm",
    "/courses/ap-calculus-bc",
    "/assessments/sat",
    "/assessments/ukiset",
  ]) {
    const html = await renderHtml(path);
    assert.match(html, /id="past-papers"/, path);
    assert.match(html, /版权与链接说明/, path);
    assert.match(html, /does not copy or host test files/, path);
  }
});

test("renders the HMMT Season 30 guide with registration, results and China-specific cautions", async () => {
  const directoryHtml = await renderHtml("/competitions");
  assert.match(directoryHtml, /href="\/competitions\/hmmt"/);

  const html = await renderHtml("/competitions/hmmt");
  for (const pattern of [
    /Harvard–MIT Mathematics Tournament/,
    /Season 30/,
    /9 月 20 日|20 September/,
    /November 2025/,
    /February 2026/,
    /61\.80/,
    /不与任何和参赛队伍相关的机构合作/,
    /does not partner with organizations connected to competing teams/,
    /没有预先公布的晋级线或获奖线/,
  ]) {
    assert.match(html, pattern);
  }
  for (const sectionId of ["official-syllabus", "past-papers", "official-learning-resources", "sources"]) {
    assert.match(html, new RegExp(`id="${sectionId}"`), sectionId);
  }
  assert.match(html, /href="\/syllabi\/hmmt-published-format"/);
  assert.match(html, /hmmt-archive\.s3\.amazonaws\.com/);
});

test("renders HMMT November 2026 times without confirming February or extending exam durations", async () => {
  const html = await renderHtml("/competitions/hmmt");
  const text = visibleText(html);
  for (const pattern of [
    /November 2026 on-site schedule revised/,
    /November 6 · Assigned locations/,
    /17:00–22:00/,
    /07:45–08:30/,
    /09:00–10:15/,
    /10:30–11:45/,
    /12:15–13:30/,
    /14:50–16:35/,
    /18:00–18:55/,
    /November 8 · Harvard Emerson 210/,
    /11:00–11:50/,
    /EST \(UTC−05:00\)/,
    /Beijing is 13 hours ahead/,
    /Round slots include administration, not just working time/,
    /February 2027's detailed timetable remains pending/,
    /10 questions \/ 50 minutes each/,
  ]) assert.match(text, pattern);
  assert.match(html, /id="november-2026-timetable"/);
  assert.doesNotMatch(text, /current page shows an older example timetable only/);
});

test("HMMT keeps old HTML-only arrival details in history, not the current timetable or calendar", async () => {
  const html = await renderHtml("/competitions/hmmt");
  const timetable = html.match(/<section\b[^>]*id="november-2026-timetable"[^>]*>[\s\S]*?<\/section>/)?.[0];
  assert.ok(timetable, "missing current HMMT timetable");
  assert.match(visibleText(timetable), /November 7 · Assigned locations/);
  const timetableRows = [...timetable.matchAll(/<tr\b[^>]*>[\s\S]*?<\/tr>/g)].map((match) => visibleText(match[0]));
  assert.doesNotMatch(timetableRows.join(" "), /MIT Lobby 13|17:45–19:00|SC B\/C/);
  const history = html.match(/<section\b[^>]*id="november-2026-schedule-history"[^>]*>[\s\S]*?<\/section>/)?.[0];
  assert.ok(history, "missing HMMT revision history");
  for (const pattern of [/17:45–19:00, MIT Lobby 13/, /Harvard SC B\/C/, /not current arrival instructions/, /not an organizer announcement that an event is cancelled/]) {
    assert.match(visibleText(history), pattern);
  }
  assert.match(visibleText(html), /Do not choose either PDF's early-registration time\/location without organizer confirmation/);
  const calendar = await renderHtml("/calendar");
  const friday = calendar.match(/<article\b[^>]*data-event-id="hmmt-november-friday-events"[^>]*>[\s\S]*?<\/article>/)?.[0];
  assert.ok(friday, "missing current HMMT Friday calendar event");
  assert.match(visibleText(friday), /17:00–22:00/);
  assert.match(visibleText(friday), /Assigned locations; EST/);
  assert.doesNotMatch(visibleText(friday), /Lobby 13|17:45–19:00|SC B\/C/);
  assert.doesNotMatch(calendar, /data-event-id="hmmt-november-early-registration"/);
  assert.match(visibleText(await renderHtml("/sources")), /This does not establish cancellation/);
});

test("HMMT exposes official brochure conflicts without changing the confirmed 2026 tournament date", async () => {
  const html = await renderHtml("/competitions/hmmt");
  const text = visibleText(html);
  for (const pattern of [
    /official brochures conflict on early registration/,
    /17:45–19:00, Lobby 13/,
    /18:00–19:00, Lobby 10/,
    /Friday November 7 and Saturday November 8/,
    /Weekday\/date labels do not match 2026/,
    /not new tournament dates or confirmed check-in instructions/,
    /remains in the Friday brochure, not removed from every official source/,
    /an overall window or an HTML omission does not establish cancellation/,
    /not inherently conflicting/,
    /The parent page's inconsistent weekday\/date labels do not change the confirmed November 7 tournament date/,
  ]) assert.match(text, pattern);
  for (const filename of ["HMMT_November_2026_FNE_Brochure.pdf", "HMMT_November_2026_Brochure.pdf"]) {
    assert.ok(html.includes(`https://hmmt-archive.s3.amazonaws.com/brochures/${filename}`), filename);
  }
  const dates = html.match(/<section\b[^>]*id="dates"[^>]*>[\s\S]*?<\/section>/)?.[0];
  assert.ok(dates);
  assert.doesNotMatch(visibleText(dates), /17:45–19:00|18:00–19:00|Lobby 13|Lobby 10/);
});

test("limits mixed assessments and translated syllabi to mathematics", async () => {
  const forbidden = /Biology|Chemistry|Physics|English Test|English Essay|Reading and Writing|Verbal Reasoning|Non-verbal Reasoning|Spatial Ability/;
  for (const path of [
    "/assessments/sat",
    "/assessments/act",
    "/assessments/ssat",
    "/assessments/isee",
    "/assessments/ukiset",
    "/assessments/cat4",
    "/assessments/map-growth",
    "/assessments/esat",
    "/syllabi/sat-digital-current",
    "/syllabi/act-enhanced-current",
    "/syllabi/ssat-content-scope",
    "/syllabi/isee-content-scope",
    "/syllabi/ukiset-content-scope",
    "/syllabi/cat4-public-content-scope",
    "/syllabi/map-growth-content-framework",
    "/syllabi/esat-2027-entry",
  ]) {
    assert.doesNotMatch(await renderHtml(path), forbidden, path);
  }

  for (const path of [
    "/assessments/toefl-ibt",
    "/assessments/ielts-academic",
    "/syllabi/toefl-ibt-2026-content-scope",
    "/syllabi/ielts-academic-content-scope",
  ]) {
    const response = await render(path);
    assert.equal(response.status, 404, path);
  }
});

test("renders every project linked by a track directory", async () => {
  // Directory discovery also covers future mathematics admissions tests without reserving a slug for them.
  for (const directoryPath of ["/competitions", "/modeling", "/research", "/summer", "/courses", "/assessments"]) {
    const routes = childRoutes(await renderHtml(directoryPath), directoryPath);
    assert.ok(routes.length > 0, `${directoryPath} should expose at least one project route`);

    for (const path of routes) {
      const html = await renderHtml(path);
      assert.match(html, /来源|Sources/, path);
      assert.doesNotMatch(html, staleDemoCopy, path);
    }
  }
});
