// ==========================================================================
// Modul Presensi Murid SIMANTAP SLBN 2 PELAIHARI
// - Presensi Umum & Mapel Tanpa Guru Mapel (Tanpa Ikatan Jadwal Harian)
// - Status Massal "Semua Hadir"
// - Penyimpanan & Rekap per Tanggal (Dibatasi per Peran)
// - Riwayat Presensi (Dibatasi per Peran & Muat Ulang / Edit Sesi)
// ==========================================================================

function escPresensi(val) {
    return typeof window.escapeHtml === 'function' ? window.escapeHtml(val) : String(val || '');
}

function normalizeStatusCode(st) {
    var s = String(st || '').trim().toUpperCase();
    if (s === 'H' || s === 'HADIR') return 'H';
    if (s === 'S' || s === 'SAKIT') return 'S';
    if (s === 'I' || s === 'IZIN') return 'I';
    if (s === 'A' || s === 'ALPA' || s === 'ALPHA') return 'A';
    return 'H';
}

function getMapelLabel(mapelVal) {
    if (!mapelVal || mapelVal === 'HARIAN') return 'Presensi Umum';
    if (typeof window.getSubjectName === 'function') {
        return window.getSubjectName(mapelVal);
    }
    return mapelVal;
}

function parseAmpuanList(rawVal) {
    if (!rawVal || String(rawVal).trim().toUpperCase() === 'ALL') {
        return ['ALL'];
    }
    return String(rawVal)
        .split(',')
        .map(function(item) { return item.trim().toLowerCase(); })
        .filter(Boolean);
}

function isKelasAllowedForUser(classId, allowedKelasList) {
    if (!allowedKelasList || allowedKelasList.includes('ALL')) return true;
    var cIdStr = String(classId || '').trim().toLowerCase();
    var cNameStr = String(typeof window.getClassName === 'function' ? window.getClassName(classId) : classId).trim().toLowerCase();

    return allowedKelasList.some(function(ak) {
        return cIdStr === ak || cNameStr === ak || cNameStr.includes(ak) || ak.includes(cIdStr);
    });
}

function isMapelAllowedForUser(mapelVal, allowedMapelList) {
    if (!allowedMapelList || allowedMapelList.includes('ALL')) return true;
    var mCode = String(mapelVal || '').trim().toLowerCase();
    if (!mCode || mCode === 'harian') return false;

    var mNameStr = String(getMapelLabel(mapelVal) || '').trim().toLowerCase();
    return allowedMapelList.some(function(am) {
        return mCode === am || mNameStr === am || mNameStr.includes(am) || am.includes(mCode);
    });
}

function canViewRekapSession(parsed) {
    if (!parsed) return false;
    var user = (window.appState && window.appState.currentUser) ? window.appState.currentUser : null;
    if (!user) return true;

    var role = String(user.role || '').trim().toLowerCase();
    if (role === 'admin' || role === 'kepsek' || role === 'kepala sekolah') {
        return true;
    }

    var allowedKelas = parseAmpuanList(user.kelasAmpuan);
    var allowedMapel = parseAmpuanList(user.mapelAmpuan);

    if (role === 'walikelas') {
        return isKelasAllowedForUser(parsed.classId, allowedKelas);
    }

    if (role === 'gurumapel' || role === 'guru mapel' || role === 'guru') {
        return isMapelAllowedForUser(parsed.mapel, allowedMapel);
    }

    return isKelasAllowedForUser(parsed.classId, allowedKelas) && isMapelAllowedForUser(parsed.mapel, allowedMapel);
}

function ensurePresensiExtraUI() {
    var modulPresensi = document.getElementById('modul-presensi');
    if (!modulPresensi) return;

    // 1. Pastikan tombol "Semua Hadir" tersedia di header daftar presensi
    if (!document.getElementById('btn-semua-hadir')) {
        var saveForm = modulPresensi.querySelector('form[onsubmit*="handleSavePresensi"]');
        if (saveForm && saveForm.parentElement) {
            var actionWrap = document.createElement('div');
            actionWrap.className = 'flex flex-wrap items-center gap-2';

            var btnSemuaHadir = document.createElement('button');
            btnSemuaHadir.type = 'button';
            btnSemuaHadir.id = 'btn-semua-hadir';
            btnSemuaHadir.onclick = function() { window.setSemuaHadir(); };
            btnSemuaHadir.className = 'px-3.5 py-2 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 font-bold text-xs rounded-xl transition flex items-center gap-1.5 cursor-pointer';
            btnSemuaHadir.innerHTML = '<i class="fa-solid fa-check-double"></i> Semua Hadir';

            saveForm.parentElement.insertBefore(actionWrap, saveForm);
            actionWrap.appendChild(btnSemuaHadir);
            actionWrap.appendChild(saveForm);
        }
    }

    // 2. Pastikan bagian Rekap per Tanggal & Riwayat Presensi tersedia di bawah daftar presensi
    if (!document.getElementById('presensi-rekap-riwayat-panel')) {
        var panel = document.createElement('div');
        panel.id = 'presensi-rekap-riwayat-panel';
        panel.className = 'bg-white p-5 rounded-3xl shadow-sm border border-slate-200/80 space-y-5 no-print';
        panel.innerHTML =
            '<div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-3">' +
                '<div>' +
                    '<h3 class="font-bold text-xs text-slate-800 flex items-center gap-2 uppercase tracking-wider">' +
                        '<i class="fa-solid fa-calendar-check text-indigo-600"></i> Rekap & Riwayat Presensi per Tanggal' +
                    '</h3>' +
                    '<p id="presensi-rekap-tanggal-info" class="text-[11px] text-slate-500 mt-0.5">Menampilkan data sesuai tanggal yang dipilih.</p>' +
                '</div>' +
                '<div class="flex items-center gap-2">' +
                    '<label for="presensi-riwayat-filter-kelas" class="text-[11px] font-bold text-slate-600">Kelas:</label>' +
                    '<select id="presensi-riwayat-filter-kelas" onchange="renderRekapPerTanggal(); renderRiwayatPresensi();" class="px-3 py-2 rounded-xl border border-slate-200 text-xs font-semibold bg-white">' +
                        '<option value="ALL">Semua Kelas</option>' +
                    '</select>' +
                '</div>' +
            '</div>' +
            '<div class="grid grid-cols-1 lg:grid-cols-2 gap-4">' +
                '<div class="border border-slate-200 rounded-2xl overflow-hidden">' +
                    '<div class="px-3.5 py-2.5 bg-slate-50 border-b border-slate-200 text-xs font-bold text-slate-700">Rekap per Tanggal & Kelas</div>' +
                    '<div class="overflow-x-auto">' +
                        '<table class="w-full text-left text-xs">' +
                            '<thead class="bg-slate-100 text-slate-600 font-bold border-b border-slate-200">' +
                                '<tr>' +
                                    '<th class="p-2.5">Tanggal</th>' +
                                    '<th class="p-2.5">Kelas</th>' +
                                    '<th class="p-2.5 text-center text-emerald-700">H</th>' +
                                    '<th class="p-2.5 text-center text-amber-700">S</th>' +
                                    '<th class="p-2.5 text-center text-blue-700">I</th>' +
                                    '<th class="p-2.5 text-center text-rose-700">A</th>' +
                                '</tr>' +
                            '</thead>' +
                            '<tbody id="presensi-rekap-tanggal-tbody" class="divide-y divide-slate-100 font-medium"></tbody>' +
                        '</table>' +
                    '</div>' +
                '</div>' +
                '<div class="border border-slate-200 rounded-2xl overflow-hidden">' +
                    '<div class="px-3.5 py-2.5 bg-slate-50 border-b border-slate-200 text-xs font-bold text-slate-700">Riwayat Sesi Presensi Tersimpan</div>' +
                    '<div class="overflow-x-auto">' +
                        '<table class="w-full text-left text-xs">' +
                            '<thead class="bg-slate-100 text-slate-600 font-bold border-b border-slate-200">' +
                                '<tr>' +
                                    '<th class="p-2.5">Tanggal & Mapel</th>' +
                                    '<th class="p-2.5">Kelas</th>' +
                                    '<th class="p-2.5 text-center">Ringkasan</th>' +
                                    '<th class="p-2.5 text-center">Aksi</th>' +
                                '</tr>' +
                            '</thead>' +
                            '<tbody id="presensi-riwayat-tbody" class="divide-y divide-slate-100 font-medium"></tbody>' +
                        '</table>' +
                    '</div>' +
                '</div>' +
            '</div>';
        modulPresensi.appendChild(panel);
    }
}

function syncRiwayatKelasFilterOptions() {
    var sel = document.getElementById('presensi-riwayat-filter-kelas');
    if (!sel) return;
    var currentVal = sel.value || 'ALL';
    var classes = (window.appState && window.appState.classes) ? window.appState.classes : [];
    var user = (window.appState && window.appState.currentUser) ? window.appState.currentUser : null;
    var role = user ? String(user.role || '').trim().toLowerCase() : 'admin';
    var allowedKelas = user ? parseAmpuanList(user.kelasAmpuan) : ['ALL'];

    var visibleClasses = classes.filter(function(c) {
        var cId = c.id || c.name || c.nama;
        if (role === 'admin' || role === 'kepsek' || role === 'kepala sekolah') return true;
        if (role === 'walikelas') return isKelasAllowedForUser(cId, allowedKelas);
        return true;
    });

    sel.innerHTML = '<option value="ALL">Semua Kelas</option>';
    visibleClasses.forEach(function(c) {
        var opt = document.createElement('option');
        opt.value = c.id || c.name || c.nama;
        opt.textContent = c.name || c.nama || c.id;
        sel.appendChild(opt);
    });

    if (Array.from(sel.options).some(function(o) { return o.value === currentVal; })) {
        sel.value = currentVal;
    } else {
        sel.value = 'ALL';
    }
}

function renderPresensiForm() {
    ensurePresensiExtraUI();
    syncRiwayatKelasFilterOptions();

    var tanggalInput = document.getElementById('presensi-tanggal');
    if (tanggalInput && !tanggalInput.value) {
        var todayStr = new Date().toISOString().split('T')[0];
        tanggalInput.value = todayStr;
    }

    if (typeof window.populateDropdowns === 'function') {
        window.populateDropdowns();
    }

    updatePresensiMapelDropdown();
    loadPresensiTable();
    renderRekapPerTanggal();
    renderRiwayatPresensi();
}

// Dropdown presensi menampilkan Presensi Umum + mapel tanpa ikatan jadwal harian
function updatePresensiMapelDropdown() {
    var mapelEl = document.getElementById('presensi-mapel-select');
    if (!mapelEl) return;

    var currentSelectedMapel = mapelEl.value;
    var existingOptions = Array.from(mapelEl.options || []).filter(function(opt) {
        return opt.value && opt.value !== 'HARIAN' && !opt.value.startsWith('Jam_');
    });

    var sourceItems = existingOptions.map(function(opt) {
        return { value: opt.value, label: opt.textContent };
    });

    if (sourceItems.length === 0) {
        var subjects = (window.appState && window.appState.subjects) ? window.appState.subjects : [];
        sourceItems = subjects.map(function(s) {
            return {
                value: s.id || s.name || s.nama,
                label: s.name || s.nama || s.id
            };
        });
    }

    mapelEl.innerHTML = '';

    var optUmum = document.createElement('option');
    optUmum.value = 'HARIAN';
    optUmum.textContent = 'Presensi Umum';
    mapelEl.appendChild(optUmum);

    sourceItems.forEach(function(item) {
        var opt = document.createElement('option');
        opt.value = item.value;
        opt.textContent = item.label;
        mapelEl.appendChild(opt);
    });

    if (currentSelectedMapel && Array.from(mapelEl.options).some(function(o) { return o.value === currentSelectedMapel; })) {
        mapelEl.value = currentSelectedMapel;
    } else {
        mapelEl.value = 'HARIAN';
    }
}

function getStudentsForClass(selectedClass) {
    var students = (window.appState && window.appState.students) ? window.appState.students : [];
    var target = String(selectedClass || '').trim().toLowerCase();
    return students.filter(function(s) {
        if (!s) return false;
        var sClassId = String(s.classId || s.kelas || '').trim().toLowerCase();
        var sClassName = String(s.className || s.namaKelas || '').trim().toLowerCase();
        return sClassId === target || (sClassName && sClassName === target);
    });
}

function loadPresensiTable() {
    var tbody = document.getElementById('presensi-table-body');
    if (!tbody) return;
    tbody.innerHTML = '';

    var selectedTgl = document.getElementById('presensi-tanggal') ? document.getElementById('presensi-tanggal').value : '';
    var selectedClass = document.getElementById('presensi-kelas-select') ? document.getElementById('presensi-kelas-select').value : '';
    var selectedMapel = document.getElementById('presensi-mapel-select') ? (document.getElementById('presensi-mapel-select').value || 'HARIAN') : 'HARIAN';

    if (!selectedClass || !selectedTgl) {
        tbody.innerHTML = '<tr><td colspan="5" class="p-8 text-center text-slate-400 font-medium italic">Pilih tanggal dan kelas terlebih dahulu.</td></tr>';
        updatePresensiSummary(0, 0, 0, 0, 0);
        return;
    }

    var studentsInClass = getStudentsForClass(selectedClass);
    if (studentsInClass.length === 0) {
        tbody.innerHTML = '<tr><td colspan="5" class="p-8 text-center text-slate-400 font-medium italic">Tidak ada siswa terdaftar di kelas ini.</td></tr>';
        updatePresensiSummary(0, 0, 0, 0, 0);
        return;
    }

    var harianKey = selectedTgl + '_' + selectedClass + '_HARIAN';
    var spesifikKey = selectedTgl + '_' + selectedClass + '_' + selectedMapel;

    if (!window.appState.presensiRecords) window.appState.presensiRecords = {};

    var baseRecord = window.appState.presensiRecords[harianKey] || {};
    var currentRecord = window.appState.presensiRecords[spesifikKey] || baseRecord;

    var countH = 0, countS = 0, countI = 0, countA = 0;

    studentsInClass.forEach(function(s, idx) {
        var sKey = String(s.id || s.nisn || idx);
        var rawStatus = currentRecord[s.id] || currentRecord[s.nisn] || currentRecord[sKey] || 'H';
        var status = normalizeStatusCode(rawStatus);

        if (status === 'H') countH++;
        else if (status === 'S') countS++;
        else if (status === 'I') countI++;
        else if (status === 'A') countA++;

        var namaSiswa = s.nama || s.name || '-';
        var initials = namaSiswa.split(' ').map(function(n) { return n[0]; }).filter(Boolean).slice(0, 2).join('').toUpperCase() || 'MS';

        var tr = document.createElement('tr');
        tr.setAttribute('data-student-id', sKey);
        tr.className = "hover:bg-indigo-50/40 transition border-b border-slate-100 text-xs";
        tr.innerHTML =
            '<td class="p-3 text-center text-slate-400 font-bold">' + (idx + 1) + '</td>' +
            '<td class="p-3">' +
                '<div class="flex items-center space-x-3">' +
                    '<div class="w-8 h-8 rounded-full bg-indigo-100 text-indigo-600 font-bold flex items-center justify-center text-[10px] shrink-0 border border-indigo-200">' + escPresensi(initials) + '</div>' +
                    '<div>' +
                        '<p class="font-bold text-slate-800">' + escPresensi(namaSiswa) + '</p>' +
                        '<p class="text-[10px] text-slate-400 font-mono">NISN: ' + escPresensi(s.nisn || '-') + '</p>' +
                    '</div>' +
                '</div>' +
            '</td>' +
            '<td class="p-3 text-center">' +
                '<span class="inline-block max-w-[150px] bg-indigo-50 text-indigo-700 px-3 py-1.5 rounded-xl text-[10px] font-bold border border-indigo-200 leading-snug text-center shadow-xs">' +
                    escPresensi(s.ketunaan || '-') +
                '</span>' +
            '</td>' +
            '<td class="p-3 text-center">' +
                '<div class="inline-flex rounded-xl p-1 bg-slate-100 border border-slate-200 gap-1 status-container" data-student-id="' + escPresensi(sKey) + '">' +
                    '<button type="button" onclick="setStudentStatus(\'' + escPresensi(sKey) + '\', \'H\')" class="btn-status-' + escPresensi(sKey) + ' px-3 py-1 rounded-lg text-xs font-bold transition cursor-pointer ' + (status === 'H' ? 'bg-emerald-600 text-white shadow-sm' : 'text-slate-600 hover:text-slate-900') + '">H</button>' +
                    '<button type="button" onclick="setStudentStatus(\'' + escPresensi(sKey) + '\', \'S\')" class="btn-status-' + escPresensi(sKey) + ' px-3 py-1 rounded-lg text-xs font-bold transition cursor-pointer ' + (status === 'S' ? 'bg-amber-500 text-white shadow-sm' : 'text-slate-600 hover:text-slate-900') + '">S</button>' +
                    '<button type="button" onclick="setStudentStatus(\'' + escPresensi(sKey) + '\', \'I\')" class="btn-status-' + escPresensi(sKey) + ' px-3 py-1 rounded-lg text-xs font-bold transition cursor-pointer ' + (status === 'I' ? 'bg-blue-600 text-white shadow-sm' : 'text-slate-600 hover:text-slate-900') + '">I</button>' +
                    '<button type="button" onclick="setStudentStatus(\'' + escPresensi(sKey) + '\', \'A\')" class="btn-status-' + escPresensi(sKey) + ' px-3 py-1 rounded-lg text-xs font-bold transition cursor-pointer ' + (status === 'A' ? 'bg-rose-600 text-white shadow-sm' : 'text-slate-600 hover:text-slate-900') + '">A</button>' +
                '</div>' +
            '</td>' +
            '<td class="p-3 text-center text-slate-400">-</td>';
        tbody.appendChild(tr);
    });

    updatePresensiSummary(countH, countS, countI, countA, studentsInClass.length);
}

// Status Massal: ubah seluruh murid pada kelas/tanggal/mapel aktif menjadi Hadir (H)
window.setSemuaHadir = function() {
    var selectedTgl = document.getElementById('presensi-tanggal') ? document.getElementById('presensi-tanggal').value : '';
    var selectedClass = document.getElementById('presensi-kelas-select') ? document.getElementById('presensi-kelas-select').value : '';
    var selectedMapel = document.getElementById('presensi-mapel-select') ? (document.getElementById('presensi-mapel-select').value || 'HARIAN') : 'HARIAN';

    if (!selectedTgl || !selectedClass) {
        if (typeof showToast === 'function') showToast("Pilih tanggal dan kelas terlebih dahulu!");
        else alert("Pilih tanggal dan kelas terlebih dahulu!");
        return;
    }

    var studentsInClass = getStudentsForClass(selectedClass);
    if (studentsInClass.length === 0) {
        if (typeof showToast === 'function') showToast("Tidak ada murid di kelas ini.");
        return;
    }

    var harianKey = selectedTgl + '_' + selectedClass + '_HARIAN';
    var targetKey = selectedTgl + '_' + selectedClass + '_' + selectedMapel;

    if (!window.appState.presensiRecords) window.appState.presensiRecords = {};
    if (!window.appState.presensiRecords[targetKey]) {
        window.appState.presensiRecords[targetKey] = Object.assign({}, window.appState.presensiRecords[harianKey] || {});
    }

    studentsInClass.forEach(function(s, idx) {
        var sKey = String(s.id || s.nisn || idx);
        window.appState.presensiRecords[targetKey][sKey] = 'H';
    });

    loadPresensiTable();
    if (typeof showToast === 'function') {
        showToast("Semua murid (" + studentsInClass.length + ") diatur Hadir (H). Klik Simpan Presensi untuk menyimpan.");
    }
};

function setStudentStatus(studentId, status) {
    var tanggalEl = document.getElementById('presensi-tanggal');
    var kelasEl = document.getElementById('presensi-kelas-select');
    var mapelEl = document.getElementById('presensi-mapel-select');

    var selectedTgl = tanggalEl ? tanggalEl.value : '';
    var selectedClass = kelasEl ? kelasEl.value : '';
    var selectedMapel = mapelEl ? (mapelEl.value || 'HARIAN') : 'HARIAN';

    if (!selectedTgl || !selectedClass) {
        if (typeof showToast === 'function') showToast("Pilih tanggal dan kelas terlebih dahulu!");
        else alert("Pilih tanggal dan kelas terlebih dahulu!");
        return;
    }

    var harianKey = selectedTgl + '_' + selectedClass + '_HARIAN';
    var targetKey = selectedTgl + '_' + selectedClass + '_' + selectedMapel;

    if (!window.appState.presensiRecords) window.appState.presensiRecords = {};
    if (!window.appState.presensiRecords[targetKey]) {
        window.appState.presensiRecords[targetKey] = Object.assign({}, window.appState.presensiRecords[harianKey] || {});
    }

    window.appState.presensiRecords[targetKey][studentId] = normalizeStatusCode(status);
    loadPresensiTable();
}

function updatePresensiSummary(hadirCount, sakitCount, izinCount, alpaCount, totalCount) {
    var elHadir = document.getElementById('summary-hadir');
    var elSakit = document.getElementById('summary-sakit');
    var elIzin  = document.getElementById('summary-izin');
    var elAlpa  = document.getElementById('summary-alpa');
    var elTotal = document.getElementById('summary-total');

    if (elHadir) elHadir.innerText = hadirCount || 0;
    if (elSakit) elSakit.innerText = sakitCount || 0;
    if (elIzin)  elIzin.innerText  = izinCount || 0;
    if (elAlpa)  elAlpa.innerText  = alpaCount || 0;
    if (elTotal) elTotal.innerText = totalCount || 0;
}

function hitungRekapDariRecord(recMap, studentsList) {
    var h = 0, s = 0, i = 0, a = 0;
    var list = Array.isArray(studentsList) ? studentsList : [];
    var rec = recMap || {};

    if (list.length > 0) {
        list.forEach(function(st, idx) {
            var key = String(st.id || st.nisn || idx);
            var val = rec[st.id] || rec[st.nisn] || rec[key] || 'H';
            var code = normalizeStatusCode(val);
            if (code === 'H') h++;
            else if (code === 'S') s++;
            else if (code === 'I') i++;
            else if (code === 'A') a++;
        });
    } else {
        Object.keys(rec).forEach(function(k) {
            var code = normalizeStatusCode(rec[k]);
            if (code === 'H') h++;
            else if (code === 'S') s++;
            else if (code === 'I') i++;
            else if (code === 'A') a++;
        });
    }

    return { H: h, S: s, I: i, A: a };
}

function parsePresensiSessionKey(key) {
    var parts = String(key || '').split('_');
    if (parts.length < 3) return null;
    var tanggal = parts[0];
    var rest = parts.slice(1);
    var mapel = 'HARIAN';
    var classId = rest.join('_');

    var harianIdx = rest.lastIndexOf('HARIAN');
    if (harianIdx > 0) {
        classId = rest.slice(0, harianIdx).join('_');
        mapel = rest.slice(harianIdx).join('_');
    } else if (rest.length >= 2) {
        var lastPart = rest[rest.length - 1];
        if (lastPart && !lastPart.startsWith('k_') && !lastPart.startsWith('kelas_')) {
            classId = rest.slice(0, rest.length - 1).join('_');
            mapel = lastPart;
        }
    }

    return { key: key, tanggal: tanggal, classId: classId, mapel: mapel };
}

function renderRekapPerTanggal() {
    var tbody = document.getElementById('presensi-rekap-tanggal-tbody');
    var infoEl = document.getElementById('presensi-rekap-tanggal-info');
    if (!tbody) return;

    var selectedTgl = document.getElementById('presensi-tanggal') ? document.getElementById('presensi-tanggal').value : '';
    var filterKelasEl = document.getElementById('presensi-riwayat-filter-kelas');
    var filterKelas = filterKelasEl ? filterKelasEl.value : 'ALL';
    var records = (window.appState && window.appState.presensiRecords) ? window.appState.presensiRecords : {};

    var user = (window.appState && window.appState.currentUser) ? window.appState.currentUser : null;
    var role = user ? String(user.role || '').trim().toLowerCase() : 'admin';

    if (infoEl) {
        var scopeText = 'Semua data';
        if (role === 'walikelas') scopeText = 'Kelas yang diampu';
        else if (role === 'gurumapel' || role === 'guru mapel' || role === 'guru') scopeText = 'Semua kelas · Mapel yang diampu';

        infoEl.textContent = selectedTgl
            ? 'Rekap & riwayat presensi tanggal ' + selectedTgl + ' (' + scopeText + ').'
            : 'Pilih tanggal untuk melihat rekap per tanggal (' + scopeText + ').';
    }

    var rows = [];
    Object.keys(records).forEach(function(key) {
        var parsed = parsePresensiSessionKey(key);
        if (!parsed) return;
        if (!canViewRekapSession(parsed)) return;
        if (selectedTgl && parsed.tanggal !== selectedTgl) return;
        if (filterKelas && filterKelas !== 'ALL' && String(parsed.classId) !== String(filterKelas)) return;

        var studentsInClass = getStudentsForClass(parsed.classId);
        var sum = hitungRekapDariRecord(records[key], studentsInClass);
        rows.push({
            tanggal: parsed.tanggal,
            classId: parsed.classId,
            mapel: parsed.mapel,
            sum: sum
        });
    });

    tbody.innerHTML = '';
    if (rows.length === 0) {
        tbody.innerHTML = '<tr><td colspan="6" class="p-4 text-center text-slate-400 italic">Belum ada data rekap pada tanggal ini sesuai akses peran Anda.</td></tr>';
        return;
    }

    rows.forEach(function(r) {
        var namaKelas = typeof window.getClassName === 'function' ? window.getClassName(r.classId) : r.classId;
        var tr = document.createElement('tr');
        tr.className = 'hover:bg-slate-50 border-b border-slate-100';
        tr.innerHTML =
            '<td class="p-2.5 font-semibold text-slate-700 whitespace-nowrap">' + escPresensi(r.tanggal) + ' <span class="text-[10px] text-indigo-600 font-bold">(' + escPresensi(getMapelLabel(r.mapel)) + ')</span></td>' +
            '<td class="p-2.5 font-bold text-slate-800">' + escPresensi(namaKelas) + '</td>' +
            '<td class="p-2.5 text-center font-bold text-emerald-700">' + r.sum.H + '</td>' +
            '<td class="p-2.5 text-center font-bold text-amber-700">' + r.sum.S + '</td>' +
            '<td class="p-2.5 text-center font-bold text-blue-700">' + r.sum.I + '</td>' +
            '<td class="p-2.5 text-center font-bold text-rose-700">' + r.sum.A + '</td>';
        tbody.appendChild(tr);
    });
}

function renderRiwayatPresensi() {
    var tbody = document.getElementById('presensi-riwayat-tbody');
    if (!tbody) return;

    var filterKelasEl = document.getElementById('presensi-riwayat-filter-kelas');
    var filterKelas = filterKelasEl ? filterKelasEl.value : 'ALL';
    var records = (window.appState && window.appState.presensiRecords) ? window.appState.presensiRecords : {};

    var sessions = [];
    Object.keys(records).forEach(function(key) {
        var parsed = parsePresensiSessionKey(key);
        if (!parsed) return;
        if (!canViewRekapSession(parsed)) return;
        if (filterKelas && filterKelas !== 'ALL' && String(parsed.classId) !== String(filterKelas)) return;

        var studentsInClass = getStudentsForClass(parsed.classId);
        var sum = hitungRekapDariRecord(records[key], studentsInClass);
        sessions.push({
            key: key,
            tanggal: parsed.tanggal,
            classId: parsed.classId,
            mapel: parsed.mapel,
            sum: sum
        });
    });

    sessions.sort(function(a, b) {
        return String(b.tanggal).localeCompare(String(a.tanggal));
    });

    var recent = sessions.slice(0, 12);
    tbody.innerHTML = '';

    if (recent.length === 0) {
        tbody.innerHTML = '<tr><td colspan="4" class="p-4 text-center text-slate-400 italic">Belum ada riwayat presensi tersimpan sesuai akses peran Anda.</td></tr>';
        return;
    }

    recent.forEach(function(s) {
        var namaKelas = typeof window.getClassName === 'function' ? window.getClassName(s.classId) : s.classId;
        var tr = document.createElement('tr');
        tr.className = 'hover:bg-slate-50 border-b border-slate-100';
        tr.innerHTML =
            '<td class="p-2.5">' +
                '<div class="font-bold text-slate-800">' + escPresensi(s.tanggal) + '</div>' +
                '<div class="text-[10px] text-indigo-600 font-semibold">' + escPresensi(getMapelLabel(s.mapel)) + '</div>' +
            '</td>' +
            '<td class="p-2.5 font-semibold text-slate-700">' + escPresensi(namaKelas) + '</td>' +
            '<td class="p-2.5 text-center whitespace-nowrap text-[11px] font-bold">' +
                '<span class="text-emerald-700">' + s.sum.H + 'H</span> · ' +
                '<span class="text-amber-700">' + s.sum.S + 'S</span> · ' +
                '<span class="text-blue-700">' + s.sum.I + 'I</span> · ' +
                '<span class="text-rose-700">' + s.sum.A + 'A</span>' +
            '</td>' +
            '<td class="p-2.5 text-center">' +
                '<button type="button" onclick="window.muatSesiPresensi(\'' + escPresensi(s.tanggal) + '\', \'' + escPresensi(s.classId) + '\', \'' + escPresensi(s.mapel) + '\')" class="px-2.5 py-1 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 rounded-lg font-bold text-[10px] cursor-pointer transition">Muat</button>' +
            '</td>';
        tbody.appendChild(tr);
    });
}

window.muatSesiPresensi = function(tanggal, classId, mapel) {
    var tglEl = document.getElementById('presensi-tanggal');
    var kelasEl = document.getElementById('presensi-kelas-select');
    var mapelEl = document.getElementById('presensi-mapel-select');

    if (tglEl && tanggal) tglEl.value = tanggal;
    if (kelasEl && classId) kelasEl.value = classId;
    updatePresensiMapelDropdown();
    if (mapelEl && mapel) mapelEl.value = mapel;

    loadPresensiTable();
    renderRekapPerTanggal();
    renderRiwayatPresensi();
    if (typeof window.showToast === 'function') {
        window.showToast("Sesi presensi " + tanggal + " dimuat.");
    }
};

function handleSavePresensi(e) {
    if (e && typeof e.preventDefault === 'function') {
        e.preventDefault();
    }

    var selectedTgl = document.getElementById('presensi-tanggal') ? document.getElementById('presensi-tanggal').value : '';
    var selectedClass = document.getElementById('presensi-kelas-select') ? document.getElementById('presensi-kelas-select').value : '';
    var selectedMapel = document.getElementById('presensi-mapel-select') ? (document.getElementById('presensi-mapel-select').value || 'HARIAN') : 'HARIAN';

    if (!selectedTgl || !selectedClass) {
        if (typeof showToast === 'function') showToast("Pilih tanggal dan kelas terlebih dahulu!");
        else alert("Pilih tanggal dan kelas terlebih dahulu!");
        return;
    }

    var harianKey = selectedTgl + '_' + selectedClass + '_HARIAN';
    var targetKey = selectedTgl + '_' + selectedClass + '_' + selectedMapel;

    if (!window.appState.presensiRecords) window.appState.presensiRecords = {};
    if (!window.appState.presensiRecords[targetKey]) {
        window.appState.presensiRecords[targetKey] = Object.assign({}, window.appState.presensiRecords[harianKey] || {});
    }

    var rows = document.querySelectorAll('#presensi-table-body tr');
    rows.forEach(function(tr) {
        var studentId = tr.getAttribute('data-student-id');
        if (studentId) {
            var activeBtn = tr.querySelector('.status-container button.bg-emerald-600, .status-container button.bg-amber-500, .status-container button.bg-blue-600, .status-container button.bg-rose-600');
            if (activeBtn) {
                window.appState.presensiRecords[targetKey][studentId] = normalizeStatusCode(activeBtn.textContent);
            }
        }
    });

    if (targetKey !== harianKey && !window.appState.presensiRecords[harianKey]) {
        window.appState.presensiRecords[harianKey] = Object.assign({}, window.appState.presensiRecords[targetKey]);
    }

    var studentsInClass = getStudentsForClass(selectedClass);
    var sum = hitungRekapDariRecord(window.appState.presensiRecords[targetKey], studentsInClass);

    if (!Array.isArray(window.appState.presensi)) window.appState.presensi = [];
    var logIdx = window.appState.presensi.findIndex(function(item) {
        return item && item.key === targetKey;
    });
    var logEntry = {
        id: 'p_' + selectedTgl + '_' + selectedClass + '_' + selectedMapel,
        key: targetKey,
        tanggal: selectedTgl,
        classId: selectedClass,
        mapel: selectedMapel,
        hadir: sum.H,
        sakit: sum.S,
        izin: sum.I,
        alpa: sum.A,
        updatedAt: new Date().toISOString()
    };
    if (logIdx >= 0) window.appState.presensi[logIdx] = logEntry;
    else window.appState.presensi.push(logEntry);

    if (typeof saveAppState === 'function') {
        saveAppState();
    } else {
        localStorage.setItem('simpatik_backup_state', JSON.stringify(window.appState));
    }

    if (typeof savePresensiData === 'function') {
        savePresensiData();
    } else if (typeof firebase !== 'undefined' && firebase.apps.length) {
        firebase.database().ref('simpatik_data/presensiRecords').set(window.appState.presensiRecords);
    }

    renderRekapPerTanggal();
    renderRiwayatPresensi();

    if (typeof showToast === 'function') {
        showToast("Presensi tanggal " + selectedTgl + " berhasil disimpan!");
    } else {
        alert("Presensi berhasil disimpan dan disinkronkan!");
    }
}
