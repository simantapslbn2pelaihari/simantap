// ==========================================================================
// CETAK LAPORAN TERSEMPURNA & BACKUP/RESTORE DATA - SIMANTAP SLBN 2 PELAIHARI
// ==========================================================================

(function () {
    function escLaporan(val) {
        return typeof window.escapeHtml === 'function' ? window.escapeHtml(val) : String(val || '');
    }

    function ensurePrintStyle() {
        if (document.getElementById('simpatik-print-style')) return;
        var style = document.createElement('style');
        style.id = 'simpatik-print-style';
        style.textContent =
            '@media print {' +
                'body > *:not(#simpatik-print-report-area) { display: none !important; }' +
                '#simpatik-print-report-area { display: block !important; position: static !important; width: 100% !important; margin: 0 !important; padding: 16px !important; background: #fff !important; color: #0f172a !important; }' +
                'table { width: 100% !important; border-collapse: collapse !important; }' +
                'tr, .print-avoid-break { break-inside: avoid !important; page-break-inside: avoid !important; }' +
                'thead { display: table-header-group !important; }' +
            '}';
        document.head.appendChild(style);
    }

    function ensurePrintArea() {
        ensurePrintStyle();
        var area = document.getElementById('simpatik-print-report-area');
        if (!area) {
            area = document.createElement('div');
            area.id = 'simpatik-print-report-area';
            area.className = 'hidden bg-white text-slate-900';
            document.body.appendChild(area);
        }
        return area;
    }

    function getPrintFilters() {
        var tglDari = document.getElementById('cetak-filter-tgl-dari');
        var tglSampai = document.getElementById('cetak-filter-tgl-sampai');
        var kelasSel = document.getElementById('cetak-filter-kelas');
        return {
            tglDari: tglDari && tglDari.value ? tglDari.value : '',
            tglSampai: tglSampai && tglSampai.value ? tglSampai.value : '',
            kelas: kelasSel && kelasSel.value ? kelasSel.value : 'ALL'
        };
    }

    function matchDateAndClass(tanggal, classId, filters) {
        var tgl = String(tanggal || '');
        if (filters.tglDari && tgl && tgl < filters.tglDari) return false;
        if (filters.tglSampai && tgl && tgl > filters.tglSampai) return false;

        if (filters.kelas && filters.kelas !== 'ALL') {
            var target = String(filters.kelas).trim().toLowerCase();
            var cId = String(classId || '').trim().toLowerCase();
            var cName = String(typeof window.getClassName === 'function' ? window.getClassName(classId) : classId).trim().toLowerCase();
            if (cId !== target && cName !== target) return false;
        }
        return true;
    }

    function buildPresensiPrintHtml(filters) {
        var records = (window.appState && window.appState.presensiRecords) ? window.appState.presensiRecords : {};
        var students = (window.appState && Array.isArray(window.appState.students)) ? window.appState.students : [];
        var keys = Object.keys(records).sort();

        var totalH = 0, totalS = 0, totalI = 0, totalA = 0;
        var rowsHtml = '';
        var no = 0;

        keys.forEach(function (k) {
            var parts = String(k).split('_');
            if (parts.length < 3) return;
            var tgl = parts[0] || '-';
            var classId = parts[1] || '-';
            var mapelCode = parts.slice(2).join('_') || 'HARIAN';

            if (!matchDateAndClass(tgl, classId, filters)) return;

            no++;
            var namaKelas = typeof window.getClassName === 'function' ? window.getClassName(classId) : classId;
            var namaMapel = mapelCode === 'HARIAN'
                ? 'Presensi Umum'
                : (typeof window.getSubjectName === 'function' ? window.getSubjectName(mapelCode) : mapelCode);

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
                var code = String(v || 'H').trim().toUpperCase();
                if (code === 'H' || code === 'HADIR') h++;
                else if (code === 'S' || code === 'SAKIT') s++;
                else if (code === 'I' || code === 'IZIN') iz++;
                else if (code === 'A' || code === 'ALPA') a++;
            });

            totalH += h;
            totalS += s;
            totalI += iz;
            totalA += a;

            rowsHtml +=
                '<tr>' +
                    '<td style="border:1px solid #94a3b8;padding:6px;text-align:center;">' + no + '</td>' +
                    '<td style="border:1px solid #94a3b8;padding:6px;white-space:nowrap;">' + escLaporan(tgl) + '</td>' +
                    '<td style="border:1px solid #94a3b8;padding:6px;">' + escLaporan(namaKelas) + '</td>' +
                    '<td style="border:1px solid #94a3b8;padding:6px;">' + escLaporan(namaMapel) + '</td>' +
                    '<td style="border:1px solid #94a3b8;padding:6px;text-align:center;font-weight:700;">' + h + '</td>' +
                    '<td style="border:1px solid #94a3b8;padding:6px;text-align:center;">' + s + '</td>' +
                    '<td style="border:1px solid #94a3b8;padding:6px;text-align:center;">' + iz + '</td>' +
                    '<td style="border:1px solid #94a3b8;padding:6px;text-align:center;">' + a + '</td>' +
                '</tr>';
        });

        if (!rowsHtml) {
            rowsHtml = '<tr><td colspan="8" style="border:1px solid #94a3b8;padding:12px;text-align:center;color:#64748b;">Tidak ada data presensi sesuai filter yang dipilih.</td></tr>';
        }

        return (
            '<h3 style="font-size:14px;font-weight:700;margin:10px 0 8px;text-transform:uppercase;">Laporan Rekapitulasi Presensi Murid</h3>' +
            '<table style="width:100%;border-collapse:collapse;font-size:11px;">' +
                '<thead>' +
                    '<tr style="background:#f1f5f9;">' +
                        '<th style="border:1px solid #94a3b8;padding:6px;width:36px;">No</th>' +
                        '<th style="border:1px solid #94a3b8;padding:6px;">Tanggal</th>' +
                        '<th style="border:1px solid #94a3b8;padding:6px;">Kelas</th>' +
                        '<th style="border:1px solid #94a3b8;padding:6px;">Jenis / Mapel</th>' +
                        '<th style="border:1px solid #94a3b8;padding:6px;width:38px;">H</th>' +
                        '<th style="border:1px solid #94a3b8;padding:6px;width:38px;">S</th>' +
                        '<th style="border:1px solid #94a3b8;padding:6px;width:38px;">I</th>' +
                        '<th style="border:1px solid #94a3b8;padding:6px;width:38px;">A</th>' +
                    '</tr>' +
                '</thead>' +
                '<tbody>' + rowsHtml + '</tbody>' +
                '<tfoot>' +
                    '<tr style="background:#f8fafc;font-weight:700;">' +
                        '<td colspan="4" style="border:1px solid #94a3b8;padding:6px;text-align:right;">Total Kumulatif</td>' +
                        '<td style="border:1px solid #94a3b8;padding:6px;text-align:center;">' + totalH + '</td>' +
                        '<td style="border:1px solid #94a3b8;padding:6px;text-align:center;">' + totalS + '</td>' +
                        '<td style="border:1px solid #94a3b8;padding:6px;text-align:center;">' + totalI + '</td>' +
                        '<td style="border:1px solid #94a3b8;padding:6px;text-align:center;">' + totalA + '</td>' +
                    '</tr>' +
                '</tfoot>' +
            '</table>'
        );
    }

    function buildJurnalPrintHtml(filters) {
        var journals = (window.appState && Array.isArray(window.appState.journals)) ? window.appState.journals : [];
        var rowsHtml = '';
        var no = 0;

        journals.forEach(function (j) {
            if (!j) return;
            var classVal = j.classId || j.kelas || '';
            if (!matchDateAndClass(j.tanggal, classVal, filters)) return;

            no++;
            var namaKelas = typeof window.getClassName === 'function' ? window.getClassName(classVal) : (classVal || '-');
            var namaMapel = typeof window.getSubjectName === 'function' ? window.getSubjectName(j.mapel || j.subjectId) : (j.mapel || j.subjectId || '-');
            var statusLabel = j.status || j.statusVerifikasi || 'Tercatat';

            rowsHtml +=
                '<tr>' +
                    '<td style="border:1px solid #94a3b8;padding:6px;text-align:center;">' + no + '</td>' +
                    '<td style="border:1px solid #94a3b8;padding:6px;white-space:nowrap;">' + escLaporan(j.tanggal || '-') + '</td>' +
                    '<td style="border:1px solid #94a3b8;padding:6px;">' + escLaporan(j.guru || j.namaGuru || '-') + '</td>' +
                    '<td style="border:1px solid #94a3b8;padding:6px;">' + escLaporan(namaKelas) + ' · ' + escLaporan(namaMapel) + '</td>' +
                    '<td style="border:1px solid #94a3b8;padding:6px;">' + escLaporan(j.materi || j.topik || j.kegiatan || '-') + '</td>' +
                    '<td style="border:1px solid #94a3b8;padding:6px;text-align:center;">' + escLaporan(statusLabel) + '</td>' +
                '</tr>';
        });

        if (!rowsHtml) {
            rowsHtml = '<tr><td colspan="6" style="border:1px solid #94a3b8;padding:12px;text-align:center;color:#64748b;">Tidak ada data jurnal sesuai filter yang dipilih.</td></tr>';
        }

        return (
            '<h3 style="font-size:14px;font-weight:700;margin:10px 0 8px;text-transform:uppercase;">Laporan Jurnal Pembelajaran Guru</h3>' +
            '<table style="width:100%;border-collapse:collapse;font-size:11px;">' +
                '<thead>' +
                    '<tr style="background:#f1f5f9;">' +
                        '<th style="border:1px solid #94a3b8;padding:6px;width:36px;">No</th>' +
                        '<th style="border:1px solid #94a3b8;padding:6px;">Tanggal</th>' +
                        '<th style="border:1px solid #94a3b8;padding:6px;">Guru</th>' +
                        '<th style="border:1px solid #94a3b8;padding:6px;">Kelas & Mapel</th>' +
                        '<th style="border:1px solid #94a3b8;padding:6px;">Materi / Kegiatan</th>' +
                        '<th style="border:1px solid #94a3b8;padding:6px;width:95px;">Status</th>' +
                    '</tr>' +
                '</thead>' +
                '<tbody>' + rowsHtml + '</tbody>' +
            '</table>'
        );
    }

    function buildEvaluasiPrintHtml(filters) {
        var evaluations = (window.appState && Array.isArray(window.appState.evaluations)) ? window.appState.evaluations : [];
        var rowsHtml = '';
        var no = 0;

        evaluations.forEach(function (ev) {
            if (!ev) return;
            var classVal = ev.classId || ev.kelas || '';
            if (!matchDateAndClass(ev.tanggal, classVal, filters)) return;

            no++;
            rowsHtml +=
                '<tr>' +
                    '<td style="border:1px solid #94a3b8;padding:6px;text-align:center;">' + no + '</td>' +
                    '<td style="border:1px solid #94a3b8;padding:6px;white-space:nowrap;">' + escLaporan(ev.tanggal || '-') + '</td>' +
                    '<td style="border:1px solid #94a3b8;padding:6px;">' + escLaporan(ev.guru || ev.namaGuru || '-') + '</td>' +
                    '<td style="border:1px solid #94a3b8;padding:6px;">' + escLaporan(ev.catatan || ev.status || '-') + '</td>' +
                '</tr>';
        });

        if (!rowsHtml) {
            rowsHtml = '<tr><td colspan="4" style="border:1px solid #94a3b8;padding:12px;text-align:center;color:#64748b;">Tidak ada data evaluasi/supervisi sesuai filter yang dipilih.</td></tr>';
        }

        return (
            '<h3 style="font-size:14px;font-weight:700;margin:10px 0 8px;text-transform:uppercase;">Laporan Evaluasi & Supervisi Akademik</h3>' +
            '<table style="width:100%;border-collapse:collapse;font-size:11px;">' +
                '<thead>' +
                    '<tr style="background:#f1f5f9;">' +
                        '<th style="border:1px solid #94a3b8;padding:6px;width:36px;">No</th>' +
                        '<th style="border:1px solid #94a3b8;padding:6px;">Tanggal</th>' +
                        '<th style="border:1px solid #94a3b8;padding:6px;">Guru</th>' +
                        '<th style="border:1px solid #94a3b8;padding:6px;">Catatan / Status</th>' +
                    '</tr>' +
                '</thead>' +
                '<tbody>' + rowsHtml + '</tbody>' +
            '</table>'
        );
    }

    function buildSignatureBlockHtml(dicetakOleh, tanggalCetak) {
        var kepsekNama = 'Maisyanti Disi Fatimah, S.Pd.I., M.Pd';
        var users = (window.appState && Array.isArray(window.appState.users)) ? window.appState.users : [];
        var kepsekUser = users.find(function (u) {
            if (!u) return false;
            var r = String(u.role || '').toLowerCase();
            return r === 'kepsek' || r === 'kepala sekolah';
        });
        if (kepsekUser && kepsekUser.nama) {
            kepsekNama = kepsekUser.nama;
        }

        return (
            '<div class="print-avoid-break" style="margin-top:28px;display:flex;justify-content:space-between;gap:24px;font-size:11px;">' +
                '<div style="width:45%;text-align:center;">' +
                    '<div>Mengetahui,</div>' +
                    '<div style="font-weight:700;margin-bottom:54px;">Kepala SLBN 2 Pelaihari</div>' +
                    '<div style="font-weight:700;text-decoration:underline;">' + escLaporan(kepsekNama) + '</div>' +
                '</div>' +
                '<div style="width:45%;text-align:center;">' +
                    '<div>Pelaihari, ' + escLaporan(tanggalCetak) + '</div>' +
                    '<div style="font-weight:700;margin-bottom:54px;">Petugas / Pelapor</div>' +
                    '<div style="font-weight:700;text-decoration:underline;">' + escLaporan(dicetakOleh) + '</div>' +
                '</div>' +
            '</div>'
        );
    }

    window.cetakLaporanSimpatik = function (jenisLaporan) {
        var tipe = jenisLaporan || 'presensi';
        var filters = getPrintFilters();
        var area = ensurePrintArea();

        var dicetakOleh = (window.appState && window.appState.currentUser)
            ? (window.appState.currentUser.nama || window.appState.currentUser.username || 'Administrator')
            : 'Administrator';

        var tanggalCetak = new Date().toLocaleDateString('id-ID', {
            day: '2-digit',
            month: 'long',
            year: 'numeric'
        });

        var periodeLabel = 'Semua Tanggal';
        if (filters.tglDari && filters.tglSampai) periodeLabel = filters.tglDari + ' s.d. ' + filters.tglSampai;
        else if (filters.tglDari) periodeLabel = 'Mulai ' + filters.tglDari;
        else if (filters.tglSampai) periodeLabel = 'Sampai ' + filters.tglSampai;

        var kelasLabel = filters.kelas === 'ALL'
            ? 'Semua Kelas'
            : (typeof window.getClassName === 'function' ? window.getClassName(filters.kelas) : filters.kelas);

        var bodyHtml = buildPresensiPrintHtml(filters);
        if (tipe === 'jurnal') bodyHtml = buildJurnalPrintHtml(filters);
        else if (tipe === 'evaluasi') bodyHtml = buildEvaluasiPrintHtml(filters);

        area.innerHTML =
            '<div style="border-bottom:2px solid #0f172a;padding-bottom:8px;margin-bottom:10px;text-align:center;">' +
                '<div style="font-size:15px;font-weight:800;letter-spacing:0.5px;">PEMERINTAH PROVINSI KALIMANTAN SELATAN</div>' +
                '<div style="font-size:16px;font-weight:800;letter-spacing:0.4px;">SLB NEGERI 2 PELAIHARI · SIMANTAP</div>' +
                '<div style="font-size:11px;color:#475569;margin-top:2px;">Periode: <strong>' + escLaporan(periodeLabel) + '</strong> · Kelas: <strong>' + escLaporan(kelasLabel) + '</strong> · Dicetak: ' + escLaporan(tanggalCetak) + '</div>' +
            '</div>' +
            bodyHtml +
            buildSignatureBlockHtml(dicetakOleh, tanggalCetak);

        area.classList.remove('hidden');
        setTimeout(function () {
            window.print();
            setTimeout(function () {
                area.classList.add('hidden');
            }, 350);
        }, 120);
    };

    window.downloadBackupSimpatik = function () {
        if (!window.appState) return;
        var payload = {
            app: 'SIMANTAP SLBN 2 PELAIHARI',
            version: 'fase-3-cetak-sempurna',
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

                syncCetakKelasOptions();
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

    function syncCetakKelasOptions() {
        var sel = document.getElementById('cetak-filter-kelas');
        if (!sel) return;
        var currentVal = sel.value || 'ALL';
        var classes = (window.appState && Array.isArray(window.appState.classes)) ? window.appState.classes : [];

        sel.innerHTML = '<option value="ALL">Semua Kelas</option>';
        classes.forEach(function (c) {
            var opt = document.createElement('option');
            opt.value = c.id || c.name || c.nama;
            opt.textContent = c.name || c.nama || c.id;
            sel.appendChild(opt);
        });

        if (Array.from(sel.options).some(function (o) { return o.value === currentVal; })) {
            sel.value = currentVal;
        }
    }

    function ensureReportAndBackupPanel() {
        var anchor = document.getElementById('modul-rekap') || document.getElementById('modul-master') || document.getElementById('screen-app');
        if (!anchor) return;

        if (!document.getElementById('simpatik-cetak-backup-panel')) {
            var panel = document.createElement('div');
            panel.id = 'simpatik-cetak-backup-panel';
            panel.className = 'mt-5 bg-white p-5 rounded-3xl shadow-sm border border-slate-200/80 space-y-4 no-print';
            panel.innerHTML =
                '<div class="flex flex-col md:flex-row md:items-center justify-between gap-3 border-b border-slate-100 pb-3">' +
                    '<div>' +
                        '<h3 class="font-bold text-xs text-slate-800 uppercase tracking-wider flex items-center gap-2">' +
                            '<i class="fa-solid fa-print text-indigo-600"></i> Cetak Laporan & Backup Data' +
                        '</h3>' +
                        '<p class="text-[11px] text-slate-500 mt-0.5">Filter tanggal & kelas sebelum mencetak, atau unduh/pulihkan cadangan JSON.</p>' +
                    '</div>' +
                    '<div class="flex flex-wrap items-center gap-2">' +
                        '<button type="button" onclick="window.downloadBackupSimpatik()" class="px-3 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs cursor-pointer transition">Backup JSON</button>' +
                        '<label class="px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs cursor-pointer transition">' +
                            'Restore JSON' +
                            '<input type="file" accept=".json,application/json" class="hidden" onchange="if(this.files && this.files[0]){ window.restoreBackupSimpatik(this.files[0]); this.value=\'\'; }">' +
                        '</label>' +
                    '</div>' +
                '</div>' +
                '<div class="grid grid-cols-1 sm:grid-cols-3 gap-2.5">' +
                    '<div>' +
                        '<label for="cetak-filter-tgl-dari" class="block text-[11px] font-bold text-slate-600 mb-1">Dari Tanggal</label>' +
                        '<input id="cetak-filter-tgl-dari" type="date" class="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-medium bg-white">' +
                    '</div>' +
                    '<div>' +
                        '<label for="cetak-filter-tgl-sampai" class="block text-[11px] font-bold text-slate-600 mb-1">Sampai Tanggal</label>' +
                        '<input id="cetak-filter-tgl-sampai" type="date" class="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-medium bg-white">' +
                    '</div>' +
                    '<div>' +
                        '<label for="cetak-filter-kelas" class="block text-[11px] font-bold text-slate-600 mb-1">Filter Kelas</label>' +
                        '<select id="cetak-filter-kelas" class="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-semibold bg-white">' +
                            '<option value="ALL">Semua Kelas</option>' +
                        '</select>' +
                    '</div>' +
                '</div>' +
                '<div class="flex flex-wrap items-center gap-2 pt-1">' +
                    '<button type="button" onclick="window.cetakLaporanSimpatik(\'presensi\')" class="px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs cursor-pointer transition">Cetak Presensi</button>' +
                    '<button type="button" onclick="window.cetakLaporanSimpatik(\'jurnal\')" class="px-3.5 py-2 rounded-xl bg-indigo-50 hover:bg-indigo-100 text-indigo-700 font-bold text-xs cursor-pointer transition">Cetak Jurnal</button>' +
                    '<button type="button" onclick="window.cetakLaporanSimpatik(\'evaluasi\')" class="px-3.5 py-2 rounded-xl bg-indigo-50 hover:bg-indigo-100 text-indigo-700 font-bold text-xs cursor-pointer transition">Cetak Evaluasi</button>' +
                '</div>';

            anchor.appendChild(panel);
        }

        syncCetakKelasOptions();
    }

    document.addEventListener('DOMContentLoaded', function () {
        ensurePrintArea();
        setTimeout(ensureReportAndBackupPanel, 450);
    });
})();
