// ==========================================================================
// CETAK LAPORAN & BACKUP/RESTORE DATA - SIMANTAP SLBN 2 PELAIHARI
// ==========================================================================

(function () {
    function escLaporan(val) {
        return typeof window.escapeHtml === 'function' ? window.escapeHtml(val) : String(val || '');
    }

    function ensurePrintArea() {
        var area = document.getElementById('simpatik-print-report-area');
        if (!area) {
            area = document.createElement('div');
            area.id = 'simpatik-print-report-area';
            area.className = 'hidden print:block bg-white text-slate-900 p-6';
            document.body.appendChild(area);
        }
        return area;
    }

    function buildPresensiPrintHtml() {
        var records = (window.appState && window.appState.presensiRecords) ? window.appState.presensiRecords : {};
        var students = (window.appState && Array.isArray(window.appState.students)) ? window.appState.students : [];
        var keys = Object.keys(records).sort();

        var rowsHtml = '';
        if (keys.length === 0) {
            rowsHtml = '<tr><td colspan="6" style="padding:10px;text-align:center;color:#64748b;">Belum ada data presensi tersimpan.</td></tr>';
        } else {
            keys.forEach(function (k, i) {
                var parts = String(k).split('_');
                var tgl = parts[0] || '-';
                var classId = parts[1] || '-';
                var mapelCode = parts.slice(2).join('_') || 'HARIAN';
                var namaKelas = typeof window.getClassName === 'function' ? window.getClassName(classId) : classId;
                var namaMapel = mapelCode === 'HARIAN' ? 'Presensi Umum' : (typeof window.getSubjectName === 'function' ? window.getSubjectName(mapelCode) : mapelCode);

                var rec = records[k] || {};
                var h = 0, s = 0, iz = 0, a = 0;
                var classStudents = students.filter(function (st) {
                    var sc = String(st.classId || st.kelas || '').toLowerCase();
                    return sc === String(classId).toLowerCase() || sc === String(namaKelas).toLowerCase();
                });

                var vals = classStudents.length > 0
                    ? classStudents.map(function (st, idx) {
                        var key = String(st.id || st.nisn || idx);
                        return rec[st.id] || rec[st.nisn] || rec[key] || 'H';
                    })
                    : Object.values(rec);

                vals.forEach(function (v) {
                    var code = String(v || 'H').toUpperCase();
                    if (code === 'H' || code === 'HADIR') h++;
                    else if (code === 'S' || code === 'SAKIT') s++;
                    else if (code === 'I' || code === 'IZIN') iz++;
                    else if (code === 'A' || code === 'ALPA') a++;
                });

                rowsHtml +=
                    '<tr>' +
                        '<td style="border:1px solid #cbd5e1;padding:6px;text-align:center;">' + (i + 1) + '</td>' +
                        '<td style="border:1px solid #cbd5e1;padding:6px;">' + escLaporan(tgl) + '</td>' +
                        '<td style="border:1px solid #cbd5e1;padding:6px;">' + escLaporan(namaKelas) + ' · ' + escLaporan(namaMapel) + '</td>' +
                        '<td style="border:1px solid #cbd5e1;padding:6px;text-align:center;">' + h + '</td>' +
                        '<td style="border:1px solid #cbd5e1;padding:6px;text-align:center;">' + s + '</td>' +
                        '<td style="border:1px solid #cbd5e1;padding:6px;text-align:center;">' + iz + '</td>' +
                        '<td style="border:1px solid #cbd5e1;padding:6px;text-align:center;">' + a + '</td>' +
                    '</tr>';
            });
        }

        return (
            '<h3 style="font-size:14px;font-weight:700;margin:12px 0 8px;">Laporan Rekapitulasi Presensi Murid</h3>' +
            '<table style="width:100%;border-collapse:collapse;font-size:11px;">' +
                '<thead>' +
                    '<tr style="background:#f1f5f9;">' +
                        '<th style="border:1px solid #cbd5e1;padding:6px;width:36px;">No</th>' +
                        '<th style="border:1px solid #cbd5e1;padding:6px;">Tanggal</th>' +
                        '<th style="border:1px solid #cbd5e1;padding:6px;">Kelas & Mapel</th>' +
                        '<th style="border:1px solid #cbd5e1;padding:6px;width:44px;">H</th>' +
                        '<th style="border:1px solid #cbd5e1;padding:6px;width:44px;">S</th>' +
                        '<th style="border:1px solid #cbd5e1;padding:6px;width:44px;">I</th>' +
                        '<th style="border:1px solid #cbd5e1;padding:6px;width:44px;">A</th>' +
                    '</tr>' +
                '</thead>' +
                '<tbody>' + rowsHtml + '</tbody>' +
            '</table>'
        );
    }

    function buildJurnalPrintHtml() {
        var journals = (window.appState && Array.isArray(window.appState.journals)) ? window.appState.journals : [];
        var rowsHtml = '';

        if (journals.length === 0) {
            rowsHtml = '<tr><td colspan="5" style="padding:10px;text-align:center;color:#64748b;">Belum ada data jurnal mengajar.</td></tr>';
        } else {
            journals.forEach(function (j, i) {
                var namaKelas = typeof window.getClassName === 'function' ? window.getClassName(j.classId || j.kelas) : (j.classId || j.kelas || '-');
                var namaMapel = typeof window.getSubjectName === 'function' ? window.getSubjectName(j.mapel || j.subjectId) : (j.mapel || j.subjectId || '-');
                rowsHtml +=
                    '<tr>' +
                        '<td style="border:1px solid #cbd5e1;padding:6px;text-align:center;">' + (i + 1) + '</td>' +
                        '<td style="border:1px solid #cbd5e1;padding:6px;">' + escLaporan(j.tanggal || '-') + '</td>' +
                        '<td style="border:1px solid #cbd5e1;padding:6px;">' + escLaporan(j.guru || j.namaGuru || '-') + '</td>' +
                        '<td style="border:1px solid #cbd5e1;padding:6px;">' + escLaporan(namaKelas) + ' · ' + escLaporan(namaMapel) + '</td>' +
                        '<td style="border:1px solid #cbd5e1;padding:6px;">' + escLaporan(j.materi || j.topik || j.kegiatan || '-') + '</td>' +
                    '</tr>';
            });
        }

        return (
            '<h3 style="font-size:14px;font-weight:700;margin:12px 0 8px;">Laporan Jurnal Pembelajaran Guru</h3>' +
            '<table style="width:100%;border-collapse:collapse;font-size:11px;">' +
                '<thead>' +
                    '<tr style="background:#f1f5f9;">' +
                        '<th style="border:1px solid #cbd5e1;padding:6px;width:36px;">No</th>' +
                        '<th style="border:1px solid #cbd5e1;padding:6px;">Tanggal</th>' +
                        '<th style="border:1px solid #cbd5e1;padding:6px;">Guru</th>' +
                        '<th style="border:1px solid #cbd5e1;padding:6px;">Kelas & Mapel</th>' +
                        '<th style="border:1px solid #cbd5e1;padding:6px;">Materi / Kegiatan</th>' +
                    '</tr>' +
                '</thead>' +
                '<tbody>' + rowsHtml + '</tbody>' +
            '</table>'
        );
    }

    function buildEvaluasiPrintHtml() {
        var evaluations = (window.appState && Array.isArray(window.appState.evaluations)) ? window.appState.evaluations : [];
        var rowsHtml = '';

        if (evaluations.length === 0) {
            rowsHtml = '<tr><td colspan="4" style="padding:10px;text-align:center;color:#64748b;">Belum ada data evaluasi / supervisi.</td></tr>';
        } else {
            evaluations.forEach(function (ev, i) {
                rowsHtml +=
                    '<tr>' +
                        '<td style="border:1px solid #cbd5e1;padding:6px;text-align:center;">' + (i + 1) + '</td>' +
                        '<td style="border:1px solid #cbd5e1;padding:6px;">' + escLaporan(ev.tanggal || '-') + '</td>' +
                        '<td style="border:1px solid #cbd5e1;padding:6px;">' + escLaporan(ev.guru || ev.namaGuru || '-') + '</td>' +
                        '<td style="border:1px solid #cbd5e1;padding:6px;">' + escLaporan(ev.catatan || ev.status || '-') + '</td>' +
                    '</tr>';
            });
        }

        return (
            '<h3 style="font-size:14px;font-weight:700;margin:12px 0 8px;">Laporan Evaluasi & Supervisi</h3>' +
            '<table style="width:100%;border-collapse:collapse;font-size:11px;">' +
                '<thead>' +
                    '<tr style="background:#f1f5f9;">' +
                        '<th style="border:1px solid #cbd5e1;padding:6px;width:36px;">No</th>' +
                        '<th style="border:1px solid #cbd5e1;padding:6px;">Tanggal</th>' +
                        '<th style="border:1px solid #cbd5e1;padding:6px;">Guru</th>' +
                        '<th style="border:1px solid #cbd5e1;padding:6px;">Catatan / Status</th>' +
                    '</tr>' +
                '</thead>' +
                '<tbody>' + rowsHtml + '</tbody>' +
            '</table>'
        );
    }

    window.cetakLaporanSimpatik = function (jenisLaporan) {
        var tipe = jenisLaporan || 'presensi';
        var area = ensurePrintArea();
        var dicetakOleh = (window.appState && window.appState.currentUser)
            ? (window.appState.currentUser.nama || window.appState.currentUser.username || '-')
            : 'Administrator';
        var tanggalCetak = new Date().toLocaleDateString('id-ID', {
            day: '2-digit',
            month: 'long',
            year: 'numeric'
        });

        var bodyHtml = buildPresensiPrintHtml();
        if (tipe === 'jurnal') bodyHtml = buildJurnalPrintHtml();
        else if (tipe === 'evaluasi') bodyHtml = buildEvaluasiPrintHtml();

        area.innerHTML =
            '<div style="border-bottom:2px solid #1e293b;padding-bottom:10px;margin-bottom:12px;">' +
                '<div style="font-size:16px;font-weight:800;letter-spacing:0.4px;">SIMANTAP SLBN 2 PELAIHARI</div>' +
                '<div style="font-size:11px;color:#475569;">Sistem Informasi Manajemen & Pemantauan Akademik · Tanggal Cetak: ' + escLaporan(tanggalCetak) + ' · Oleh: ' + escLaporan(dicetakOleh) + '</div>' +
            '</div>' +
            bodyHtml;

        area.classList.remove('hidden');
        setTimeout(function () {
            window.print();
            setTimeout(function () {
                area.classList.add('hidden');
            }, 300);
        }, 120);
    };

    window.downloadBackupSimpatik = function () {
        if (!window.appState) return;
        var payload = {
            app: 'SIMANTAP SLBN 2 PELAIHARI',
            version: 'fase-3',
            exportedAt: new Date().toISOString(),
            data: {
                users: window.appState.users || [],
                classes: window.appState.classes || [],
                subjects: window.appState.subjects || [],
                students: window.appState.students || [],
                journals: window.appState.journals || [],
                presensi: window.appState.presensi || [],
                presensiRecords: window.appState.presensiRecords || {},
                evaluations: window.appState.evaluations || [],
                notifications: window.appState.notifications || [],
                ketunaanList: window.appState.ketunaanList || []
            }
        };

        var jsonStr = JSON.stringify(payload, null, 2);
        var blob = new Blob([jsonStr], { type: 'application/json' });
        var url = URL.createObjectURL(blob);
        var stamp = new Date().toISOString().slice(0, 10);

        var a = document.createElement('a');
        a.href = url;
        a.download = 'backup-simantap-slbn2-' + stamp + '.json';
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);

        if (typeof window.showToast === 'function') {
            window.showToast('File backup SIMANTAP berhasil diunduh.');
        }
    };

    window.restoreBackupSimpatik = function (file) {
        if (!file) return;
        var reader = new FileReader();
        reader.onload = function (evt) {
            try {
                var parsed = JSON.parse(evt.target.result);
                var src = (parsed && parsed.data && typeof parsed.data === 'object') ? parsed.data : parsed;

                if (!src || typeof src !== 'object') {
                    alert('Format file backup tidak valid.');
                    return;
                }

                if (!confirm('Restore data akan menimpa data aktif saat ini. Lanjutkan?')) {
                    return;
                }

                var currentUser = window.appState.currentUser || null;
                window.appState = Object.assign({}, window.appState, {
                    currentUser: currentUser,
                    users: Array.isArray(src.users) ? src.users : (window.appState.users || []),
                    classes: Array.isArray(src.classes) ? src.classes : [],
                    subjects: Array.isArray(src.subjects) ? src.subjects : [],
                    students: Array.isArray(src.students) ? src.students : [],
                    journals: Array.isArray(src.journals) ? src.journals : [],
                    presensi: Array.isArray(src.presensi) ? src.presensi : [],
                    presensiRecords: (src.presensiRecords && typeof src.presensiRecords === 'object') ? src.presensiRecords : {},
                    evaluations: Array.isArray(src.evaluations) ? src.evaluations : [],
                    notifications: Array.isArray(src.notifications) ? src.notifications : [],
                    ketunaanList: Array.isArray(src.ketunaanList) ? src.ketunaanList : (window.appState.ketunaanList || [])
                });

                if (typeof window.saveAppState === 'function') {
                    window.saveAppState();
                } else {
                    localStorage.setItem('simpatik_backup_state', JSON.stringify(window.appState));
                }

                if (typeof window.refreshCurrentTabUI === 'function') {
                    window.refreshCurrentTabUI();
                }
                if (typeof window.showToast === 'function') {
                    window.showToast('Data backup berhasil dipulihkan!');
                } else {
                    alert('Data backup berhasil dipulihkan.');
                }
            } catch (err) {
                alert('Gagal membaca file backup: ' + err.message);
            }
        };
        reader.readAsText(file);
    };

    function ensureReportAndBackupPanel() {
        if (document.getElementById('simpatik-cetak-backup-panel')) return;
        var anchor = document.getElementById('modul-rekap') || document.getElementById('modul-master') || document.getElementById('screen-app');
        if (!anchor) return;

        var panel = document.createElement('div');
        panel.id = 'simpatik-cetak-backup-panel';
        panel.className = 'mt-5 bg-white p-5 rounded-3xl shadow-sm border border-slate-200/80 space-y-4 no-print';
        panel.innerHTML =
            '<div class="flex flex-col md:flex-row md:items-center justify-between gap-3 border-b border-slate-100 pb-3">' +
                '<div>' +
                    '<h3 class="font-bold text-xs text-slate-800 uppercase tracking-wider flex items-center gap-2">' +
                        '<i class="fa-solid fa-print text-indigo-600"></i> Cetak Laporan & Backup Data' +
                    '</h3>' +
                    '<p class="text-[11px] text-slate-500 mt-0.5">Cetak laporan resmi atau unduh/pulihkan cadangan data JSON.</p>' +
                '</div>' +
                '<div class="flex flex-wrap items-center gap-2">' +
                    '<button type="button" onclick="window.cetakLaporanSimpatik(\'presensi\')" class="px-3 py-2 rounded-xl bg-indigo-50 hover:bg-indigo-100 text-indigo-700 font-bold text-xs cursor-pointer transition">Cetak Presensi</button>' +
                    '<button type="button" onclick="window.cetakLaporanSimpatik(\'jurnal\')" class="px-3 py-2 rounded-xl bg-indigo-50 hover:bg-indigo-100 text-indigo-700 font-bold text-xs cursor-pointer transition">Cetak Jurnal</button>' +
                    '<button type="button" onclick="window.cetakLaporanSimpatik(\'evaluasi\')" class="px-3 py-2 rounded-xl bg-indigo-50 hover:bg-indigo-100 text-indigo-700 font-bold text-xs cursor-pointer transition">Cetak Evaluasi</button>' +
                    '<button type="button" onclick="window.downloadBackupSimpatik()" class="px-3 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs cursor-pointer transition">Backup JSON</button>' +
                    '<label class="px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs cursor-pointer transition">' +
                        'Restore JSON' +
                        '<input type="file" accept=".json,application/json" class="hidden" onchange="if(this.files && this.files[0]){ window.restoreBackupSimpatik(this.files[0]); this.value=\'\'; }">' +
                    '</label>' +
                '</div>' +
            '</div>';

        anchor.appendChild(panel);
    }

    document.addEventListener('DOMContentLoaded', function () {
        ensurePrintArea();
        setTimeout(ensureReportAndBackupPanel, 450);
    });
})();
