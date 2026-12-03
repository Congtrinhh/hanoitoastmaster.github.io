// Đọc dữ liệu đăng ký vị trí luân phiên (VTLP) từ Google Sheets cho shdk.html và speakathon.html.
// File Google Sheets phải được chia sẻ "Bất kỳ ai có đường liên kết đều xem được".

const SPREADSHEET_ID = "19jFvmINyEMWujq8KCeglK4FzcKCaogv9oxCKIGIp4ls";

// Năm Y -> sheet "Đăng ký VTLP Y-(Y+1)".
// Đọc cả sheet năm nay và năm trước, vì các buổi đầu năm dương lịch vẫn nằm trong sheet của năm trước.
function getSheetNames(date = new Date()) {
	const y = date.getFullYear();
	return [`Đăng ký VTLP ${y - 1}-${y}`, `Đăng ký VTLP ${y}-${y + 1}`];
}

function parseCSV(text) {
	const rows = [];
	let row = [];
	let field = "";
	let inQuotes = false;
	for (let i = 0; i < text.length; i++) {
		const c = text[i];
		if (inQuotes) {
			if (c === '"') {
				if (text[i + 1] === '"') {
					field += '"';
					i++;
				} else {
					inQuotes = false;
				}
			} else {
				field += c;
			}
		} else if (c === '"') {
			inQuotes = true;
		} else if (c === ",") {
			row.push(field);
			field = "";
		} else if (c === "\n" || c === "\r") {
			if (c === "\r" && text[i + 1] === "\n") i++;
			row.push(field);
			rows.push(row);
			row = [];
			field = "";
		} else {
			field += c;
		}
	}
	if (field !== "" || row.length) {
		row.push(field);
		rows.push(row);
	}
	return rows;
}

async function fetchSheetRows(sheetName) {
	const url =
		`https://docs.google.com/spreadsheets/d/${SPREADSHEET_ID}/gviz/tq?tqx=out:csv&headers=0` +
		`&sheet=${encodeURIComponent(sheetName)}`;
	const response = await fetch(url);
	if (!response.ok) throw new Error(`HTTP ${response.status} khi đọc sheet "${sheetName}"`);
	return parseCSV(await response.text());
}

// Tìm dòng theo nhãn ở cột A (không phụ thuộc số thứ tự dòng).
function findRow(rows, regex) {
	return rows.find((r) => regex.test((r[0] || "").trim())) || [];
}

function rowsToMeetings(rows) {
	const numbers = findRow(rows, /^SHĐK$/i);
	const dates = findRow(rows, /^Ngày$/i);
	const subjects = findRow(rows, /^CHỦ ĐỀ/i);
	const tods = findRow(rows, /^Điều phối chương trình/i);
	const ges = findRow(rows, /^Đánh giá tổng quát/i);
	const timers = findRow(rows, /^Quản lý Thời gian/i);
	const ahcounters = findRow(rows, /^Đếm từ thừa/i);
	const grammarians = findRow(rows, /^Soát lỗi ngữ pháp/i);
	const gamers = findRow(rows, /^Quản trò/i);
	const topicmasters = findRow(rows, /^Điều phối Phản ứng nhanh/i);
	const evatopicmasters = findRow(rows, /^Đánh giá cho các phần trả lời phản ứng nhanh/i);

	const speakerRows = [];
	const evaRows = [];
	for (let i = 1; i <= 6; i++) {
		speakerRows.push(findRow(rows, new RegExp(`^Nói ${i}\\b`, "i")));
		evaRows.push(findRow(rows, new RegExp(`^Đánh giá ${i}\\b`, "i")));
	}

	const cell = (row, col) => (row[col] || "").trim();
	const meetings = [];
	for (let col = 1; col < numbers.length; col++) {
		const label = cell(numbers, col);
		const match = label.match(/(\d+)/);
		if (!match) continue;
		meetings.push({
			label,
			number: parseInt(match[1], 10),
			date: cell(dates, col),
			subject: cell(subjects, col),
			tod: cell(tods, col),
			ge: cell(ges, col),
			timer: cell(timers, col),
			ahcounter: cell(ahcounters, col),
			grammarian: cell(grammarians, col),
			gamer: cell(gamers, col),
			topicmaster: cell(topicmasters, col),
			evatopicmaster: cell(evatopicmasters, col),
			speeches: speakerRows.map((sr, i) => ({
				speaker: cell(sr, col),
				eva: cell(evaRows[i], col),
			})),
		});
	}
	return meetings;
}

// Trả về danh sách buổi SHĐK (gộp các sheet, bỏ trùng theo số SHĐK), sắp theo số tăng dần.
async function getAllMeetings() {
	const byNumber = new Map();
	for (const name of getSheetNames()) {
		try {
			const rows = await fetchSheetRows(name);
			for (const m of rowsToMeetings(rows)) byNumber.set(m.number, m);
		} catch (e) {
			console.warn(`Không đọc được sheet "${name}":`, e);
		}
	}
	return [...byNumber.values()].sort((a, b) => a.number - b.number);
}

function isSpeakathon(meeting) {
	return /speakathon/i.test(meeting.subject);
}

// "dd/MM/yyyy" -> Date (null nếu không hợp lệ).
function parseMeetingDate(str) {
	const m = (str || "").match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
	return m ? new Date(+m[3], +m[2] - 1, +m[1]) : null;
}

// Buổi có ngày gần hôm nay nhất; nếu không đọc được ngày thì lấy buổi cuối danh sách.
function findClosestMeeting(meetings, now = new Date()) {
	let best = null;
	let bestDiff = Infinity;
	for (const m of meetings) {
		const d = parseMeetingDate(m.date);
		if (!d) continue;
		const diff = Math.abs(d - now);
		if (diff < bestDiff) {
			bestDiff = diff;
			best = m;
		}
	}
	return best || meetings[meetings.length - 1] || null;
}
