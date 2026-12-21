// Unit tests for the pure functions in vtlp.js (a plain browser script, loaded here with node:vm).
// Run: npm test
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";

const root = new URL("../../", import.meta.url);
const ctx = vm.createContext({ console });
vm.runInContext(readFileSync(new URL("vtlp.js", root), "utf8"), ctx);
const fixture = readFileSync(new URL("tests/fixtures/vtlp.csv", root), "utf8");
// Arrays and objects come from another vm realm, so compare them as plain JSON.
const plain = (v) => JSON.parse(JSON.stringify(v));

test("parseCSV handles quotes, escaped quotes, commas and CRLF", () => {
	const rows = ctx.parseCSV('a,"b,c","say ""hi"""\r\n1,,3\n');
	assert.deepEqual(plain(rows), [
		["a", "b,c", 'say "hi"'],
		["1", "", "3"],
	]);
});

test("parseCSV keeps a last line without trailing newline", () => {
	assert.deepEqual(plain(ctx.parseCSV("x,y\nz,w")), [
		["x", "y"],
		["z", "w"],
	]);
});

test("getSheetNames returns last and current school-year sheets", () => {
	assert.deepEqual(plain(ctx.getSheetNames(new Date(2026, 0, 15))), [
		"Đăng ký VTLP 2025-2026",
		"Đăng ký VTLP 2026-2027",
	]);
});

test("rowsToMeetings maps each SHĐK column to a meeting", () => {
	const meetings = plain(ctx.rowsToMeetings(ctx.parseCSV(fixture)));
	assert.equal(meetings.length, 3);
	const [first, second, third] = meetings;
	assert.equal(first.number, 301);
	assert.equal(first.date, "05/01/2026");
	assert.equal(first.tod, "Nguyễn An");
	assert.equal(first.speeches.length, 6);
	assert.deepEqual(first.speeches[0], { speaker: "Diệp Xuân", eva: "La Bảo" });
	assert.deepEqual(second.speeches[2], { speaker: "Hà My", eva: "Lục Nam" });
	assert.equal(third.subject, 'Sức mạnh của "lời nói"');
	assert.equal(third.timer, "Bùi Khánh");
});

test("rowsToMeetings skips columns without a meeting number", () => {
	const rows = ctx.parseCSV('"SHĐK","SHĐK 1","ghi chú",""\n"Ngày","01/01/2026","",""');
	assert.deepEqual(plain(ctx.rowsToMeetings(rows).map((m) => m.number)), [1]);
});

test("isSpeakathon matches the subject case-insensitively", () => {
	assert.equal(ctx.isSpeakathon({ subject: "SPEAKATHON tháng 1" }), true);
	assert.equal(ctx.isSpeakathon({ subject: "Khởi đầu mới" }), false);
});

test("parseMeetingDate reads dd/MM/yyyy and rejects other formats", () => {
	const d = ctx.parseMeetingDate("5/1/2026");
	assert.deepEqual([d.getFullYear(), d.getMonth(), d.getDate()], [2026, 0, 5]);
	assert.equal(ctx.parseMeetingDate("2026-01-05"), null);
	assert.equal(ctx.parseMeetingDate(""), null);
});

test("findClosestMeeting picks the nearest date, else the last meeting", () => {
	const meetings = ctx.rowsToMeetings(ctx.parseCSV(fixture));
	assert.equal(ctx.findClosestMeeting(meetings, new Date(2026, 0, 13)).number, 302);
	const noDates = [{ number: 1, date: "" }, { number: 2, date: "?" }];
	assert.equal(ctx.findClosestMeeting(noDates).number, 2);
	assert.equal(ctx.findClosestMeeting([]), null);
});
