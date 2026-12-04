// Logic dùng chung cho form kịch bản SHĐK (shdk.html, speakathon.html).
// Cần vtlp.js và Bootstrap bundle được nạp trước.
//
// initMeetingForm({
//   storageKey,          // khoá localStorage
//   fields,              // các ô nhập đơn (data-field) ngoài danh sách bài nói
//   defaultSpeechCount,  // số bài nói mặc định
//   minSpeeches,         // số bài nói tối thiểu (không cho xoá thấp hơn)
//   startTime,           // "HH:mm"
//   slots(n),            // [[tên slot (data-slot), số phút], ...] theo số bài nói n
//   filterMeetings(list),// lọc các buổi hiển thị trong combobox
//   pickDefault(list),   // chọn buổi mặc định từ danh sách đã lọc
//   titlePrefix,         // tiền tố tiêu đề tab trình duyệt
// })

function initMeetingForm(config) {
	let meetings = [];
	let state = emptyState(config.defaultSpeechCount);

	function emptySpeech() {
		return { speaker: "", eva: "", project: "", title: "" };
	}

	function emptyState(speechCount) {
		const s = { meeting: "", number: "" };
		config.fields.forEach((f) => (s[f] = ""));
		s.speeches = Array.from({ length: speechCount }, emptySpeech);
		return s;
	}

	function escapeHtml(str) {
		return String(str ?? "").replace(
			/[&<>"']/g,
			(c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c],
		);
	}

	function save() {
		try {
			localStorage.setItem(config.storageKey, JSON.stringify(state));
		} catch (e) {}
	}

	function loadSaved() {
		try {
			const s = JSON.parse(localStorage.getItem(config.storageKey));
			if (s && Array.isArray(s.speeches)) {
				while (s.speeches.length < config.minSpeeches) s.speeches.push(emptySpeech());
				return s;
			}
		} catch (e) {}
		return null;
	}

	// ===== Bảng kịch bản =====
	function addMinutes(hhmm, minutes) {
		const [h, m] = hhmm.split(":").map(Number);
		const total = h * 60 + m + minutes;
		return `${String(Math.floor(total / 60) % 24).padStart(2, "0")}:${String(total % 60).padStart(2, "0")}`;
	}

	function renderTimes() {
		let t = config.startTime;
		for (const [slot, minutes] of config.slots(state.speeches.length)) {
			const end = addMinutes(t, minutes);
			const el = document.querySelector(`[data-slot="${slot}"]`);
			if (el) el.innerHTML = `${t} - ${end}<br />(${minutes}&#39;)`;
			t = end;
		}
	}

	function setHtml(id, html) {
		const el = document.getElementById(id);
		if (el) el.innerHTML = html;
	}

	function renderTable() {
		document.querySelectorAll("[data-bind]").forEach((el) => {
			el.textContent = state[el.dataset.bind] || "";
		});

		const sp = state.speeches;
		setHtml(
			"roles-speakers",
			sp.map((s, i) => `- Speaker ${i + 1} / Người thuyết trình ${i + 1}: ${escapeHtml(s.speaker)}<br />`).join(""),
		);
		setHtml(
			"pairs",
			sp.map((s, i) => `S${i + 1}-E${i + 1}: ${escapeHtml(s.speaker)} - ${escapeHtml(s.eva)}<br />`).join(""),
		);
		setHtml(
			"speech-list",
			sp
				.map(
					(s, i) =>
						`- Thuyết trình ${i + 1}: ${escapeHtml(s.project)}<br />` +
						`Tên bài nói: ${escapeHtml(s.title)}<br /><br />`,
				)
				.join(""),
		);
		setHtml(
			"eva-list",
			sp.map((s, i) => `- Đánh giá phần thuyết trình ${i + 1}: ${escapeHtml(s.eva)}<br />`).join(""),
		);

		renderTimes();
		document.title = `${config.titlePrefix} ${state.number || ""}`.trim();
	}

	// ===== Form =====
	function initTooltips(root = document) {
		root.querySelectorAll('[data-bs-toggle="tooltip"]').forEach((el) => {
			bootstrap.Tooltip.getOrCreateInstance(el, { trigger: "hover" });
		});
	}

	function renderSpeechInputs() {
		const container = document.getElementById("speech-inputs");
		container.querySelectorAll('[data-bs-toggle="tooltip"]').forEach((el) => {
			bootstrap.Tooltip.getInstance(el)?.dispose();
		});
		const canRemove = state.speeches.length > config.minSpeeches;
		const removeTip = canRemove
			? (i) => `Xoá bài nói ${i + 1} khỏi danh sách.`
			: () => `Cần tối thiểu ${config.minSpeeches} bài nói, không thể xoá thêm.`;
		container.innerHTML = state.speeches
			.map(
				(s, i) => `
			<div class="speech-block" data-index="${i}">
				<div class="d-flex justify-content-between align-items-center">
					<span class="fw-bold text-primary">Bài nói ${i + 1}</span>
					<span data-bs-toggle="tooltip" title="${removeTip(i)}">
						<button type="button" class="btn btn-sm btn-link text-danger p-0" data-action="remove"
							${canRemove ? "" : "disabled"}>Xoá</button>
					</span>
				</div>
				<div class="row">
					<div class="form-group col">
						<label class="fw-bold">Người nói ${i + 1}</label>
						<input type="text" class="form-control form-control-sm" data-speech="speaker" value="${escapeHtml(s.speaker)}" />
					</div>
					<div class="form-group col">
						<label class="fw-bold">Người đánh giá ${i + 1}</label>
						<input type="text" class="form-control form-control-sm" data-speech="eva" value="${escapeHtml(s.eva)}" />
					</div>
				</div>
				<div class="form-group">
					<label class="fw-bold">Dự án</label>
					<textarea class="form-control" rows="3" data-speech="project">${escapeHtml(s.project)}</textarea>
				</div>
				<div class="form-group">
					<label class="fw-bold">Tên bài nói</label>
					<textarea class="form-control" rows="1" data-speech="title">${escapeHtml(s.title)}</textarea>
				</div>
			</div>`,
			)
			.join("");
		initTooltips(container);
	}

	function renderForm() {
		config.fields.forEach((f) => {
			const el = document.querySelector(`[data-field="${f}"]`);
			if (el) el.value = state[f] || "";
		});
		renderSpeechInputs();
	}

	function renderAll() {
		renderForm();
		renderTable();
		save();
	}

	// ===== Dữ liệu từ Google Sheet =====
	const select = () => document.getElementById("select-number");

	function selectedMeeting() {
		return meetings.find((m) => m.label === select().value) || null;
	}

	function applyMeeting(m) {
		if (!m) return;
		state.meeting = m.label;
		state.number = String(m.number);
		config.fields.forEach((f) => {
			if (m[f]) state[f] = m[f];
		});
		// Chỉ thêm dòng cho các bài nói có người đăng ký trên sheet, vượt quá số bài hiện có.
		let lastFilled = -1;
		m.speeches.forEach((s, i) => {
			if (s.speaker || s.eva) lastFilled = i;
		});
		while (state.speeches.length <= lastFilled) state.speeches.push(emptySpeech());
		// Người nói / người đánh giá luôn lấy đúng theo sheet (kể cả ô trống) để thứ tự không bị lệch.
		m.speeches.forEach((s, i) => {
			if (i >= state.speeches.length) return;
			state.speeches[i].speaker = s.speaker;
			state.speeches[i].eva = s.eva;
		});
		renderAll();
	}

	function setStatus(text) {
		document.getElementById("load-status").textContent = text;
	}

	async function loadMeetings() {
		setStatus("Đang tải dữ liệu từ Google Sheet...");
		const all = await getAllMeetings();
		meetings = config.filterMeetings(all);
		select().innerHTML = "";
		meetings.forEach((m) => {
			const opt = document.createElement("option");
			opt.value = m.label;
			opt.textContent = [m.label, m.date, m.subject].filter(Boolean).join(" - ");
			select().appendChild(opt);
		});
		setStatus(
			!all.length
				? "Không tải được dữ liệu từ Google Sheet."
				: !meetings.length
					? "Không tìm thấy buổi SHĐK phù hợp trên Google Sheet."
					: `Đã tải ${meetings.length} buổi từ sheet: ${getSheetNames().join(", ")}.`,
		);
	}

	async function onRefresh() {
		const current = select().value;
		await loadMeetings();
		if (current && meetings.some((m) => m.label === current)) select().value = current;
		applyMeeting(selectedMeeting());
	}

	function onClear() {
		const keep = { meeting: state.meeting, number: state.number };
		state = { ...emptyState(state.speeches.length), ...keep };
		renderAll();
	}

	// ===== Khởi tạo =====
	document.addEventListener("DOMContentLoaded", async () => {
		initTooltips();

		document.querySelectorAll("[data-field]").forEach((el) => {
			el.addEventListener("input", () => {
				state[el.dataset.field] = el.value;
				renderTable();
				save();
			});
		});

		const speechInputs = document.getElementById("speech-inputs");
		speechInputs.addEventListener("input", (e) => {
			const block = e.target.closest("[data-index]");
			if (!block || !e.target.dataset.speech) return;
			state.speeches[+block.dataset.index][e.target.dataset.speech] = e.target.value;
			renderTable();
			save();
		});
		speechInputs.addEventListener("click", (e) => {
			const btn = e.target.closest('[data-action="remove"]');
			if (!btn || state.speeches.length <= config.minSpeeches) return;
			const i = +btn.closest("[data-index]").dataset.index;
			state.speeches.splice(i, 1);
			renderAll();
		});

		document.getElementById("btn-add").addEventListener("click", () => {
			state.speeches.push(emptySpeech());
			renderAll();
			const blocks = speechInputs.querySelectorAll(".speech-block");
			blocks[blocks.length - 1]?.querySelector("input")?.focus();
		});
		document.getElementById("btn-refresh").addEventListener("click", onRefresh);
		document.getElementById("btn-clear").addEventListener("click", onClear);
		document.getElementById("btn-print").addEventListener("click", (e) => {
			// Ẩn tooltip của nút In trước khi in để nó không xuất hiện trong bản in.
			bootstrap.Tooltip.getInstance(e.currentTarget)?.hide();
			e.currentTarget.blur();
			window.print();
		});
		select().addEventListener("change", () => {
			state = emptyState(config.defaultSpeechCount);
			applyMeeting(selectedMeeting());
		});

		const saved = loadSaved();
		if (saved) state = { ...emptyState(0), ...saved };
		renderAll();

		await loadMeetings();
		const target = config.pickDefault(meetings);
		if (!target) return;
		select().value = target.label;
		// Nếu dữ liệu đã lưu thuộc đúng buổi này thì giữ nguyên, ngược lại lấy từ sheet.
		if (!saved || saved.meeting !== target.label) {
			state = emptyState(config.defaultSpeechCount);
			applyMeeting(target);
		}
	});
}
