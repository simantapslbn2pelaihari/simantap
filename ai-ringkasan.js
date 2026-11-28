// ==========================================================================
// TAHAP 2 AI: RINGKASAN EVALUASI & REKAP (KEPSEK & ADMIN) - SIMANTAP SLBN 2
// ==========================================================================

(function () {
    function escRingkasan(val) {
        return typeof window.escapeHtml === 'function' ? window.escapeHtml(val) : String(val || '');
    }

    function canAccessSummaryPanel() {
        var user = (window.appState && window.appState.currentUser) ? window.appState.currentUser : null;
        if (!user) return true;
        var role = String(user.role || '').trim().toLowerCase();
        return role === 'admin' || role === 'kepsek' || role === 'kepala sekolah';
    }

    function collectAcademicMetrics() {
        var state = window.appState || {};
        var records = state.presensiRecords || {};
        var students = Array.isArray(state.students) ? state.students : [];
        var journals = Array.isArray(state.journals) ? state.journals : [];
        var evaluations = Array.isArray(state.evaluations) ? state.evaluations : [];

        var sessionKeys = Object.keys(records);
        var countH = 0, countS = 0, countI = 0, countA = 0;

        sessionKeys.forEach(function (k) {
            var rec = records[k] || {};
            var vals = Object.values(rec);
            vals.forEach(function (v) {
                var code = String(v || 'H').trim().toUpperCase();
                if (code === 'H' || code === 'HADIR') countH++;
                else if (code === 'S' || code === 'SAKIT') countS++;
                else if (code === 'I' || code === 'IZIN') countI++;
                else if (code === 'A' || code === 'ALPA' || code === 'ALPHA') countA++;
            });
        });

        var perluPerbaikan = 0;
        var tungguVerifikasi = 0;
        journals.forEach(function (j) {
            if (!j) return;
            var st = String(j.status || j.statusEvaluasi || j.statusVerifikasi || '').toLowerCase();
            if (st.includes('perbaikan') || st.includes('revisi') || st.includes('catatan') || st.includes('tolak')) {
                perluPerbaikan++;
            } else if (st.includes('verifikasi ulang') || st.includes('menunggu')) {
                tungguVerifikasi++;
            }
        });

        var totalAbsen = countH + countS + countI + countA;
        var rasioHadir = totalAbsen > 0 ? Math.round((countH / totalAbsen) * 100) : 0;

        return {
            totalSiswa: students.length,
            totalSesiPresensi: sessionKeys.length,
            hadir: countH,
            sakit: countS,
            izin: countI,
            alpa: countA,
            rasioHadir: rasioHadir,
            totalJurnal: journals.length,
            perluPerbaikan: perluPerbaikan,
            tungguVerifikasi: tungguVerifikasi,
            totalEvaluasi: evaluations.length
        };
    }

    function buildLocalSummaryText(metrics, focusMode) {
        var lines = [];
        lines.push(
            'Kehadiran tercatat: ' + metrics.hadir + 'H, ' + metrics.sakit + 'S, ' +
            metrics.izin + 'I, ' + metrics.alpa + 'A (' + metrics.rasioHadir + '% hadir dari ' +
            metrics.totalSesiPresensi + ' sesi).'
        );
        lines.push(
            'Jurnal mengajar: ' + metrics.totalJurnal + ' entri (' +
            metrics.perluPerbaikan + ' perlu perbaikan/catatan, ' +
            metrics.tungguVerifikasi + ' menunggu verifikasi ulang).'
        );
        lines.push('Supervisi/Evaluasi terdokumentasi: ' + metrics.totalEvaluasi + ' catatan.');

        if (focusMode === 'tindaklanjut') {
            if (metrics.perluPerbaikan > 0) {
                lines.push('Tindak lanjut prioritas: pantau penyelesaian ' + metrics.perluPerbaikan + ' jurnal berstatus perbaikan dan cek ketidakhadiran (S/I/A) siswa.');
            } else {
                lines.push('Tindak lanjut: tidak ada tunggakan jurnal perbaikan; pertahankan konsistensi pengisian presensi & jurnal.');
            }
        }
        return lines.join(' ');
    }

    async function generateSummaryText(focusMode) {
        var metrics = collectAcademicMetrics();
        var fallback = buildLocalSummaryText(metrics, focusMode);
        var cfg = window.SIMANTAP_AI_CONFIG;

        if (!cfg || !cfg.endpoint) {
            return { metrics: metrics, text: fallback };
        }

        try {
            var res = await fetch(cfg.endpoint, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    mode: 'ringkasan_evaluasi',
                    focus: focusMode || 'umum',
                    metrics: metrics
                })
            });
            if (!res.ok) throw new Error('HTTP ' + res.status);
            var data = await res.json();
            return {
                metrics: metrics,
                text: (data && data.summary) ? String(data.summary) : fallback
            };
        } catch (err) {
            console.warn('Endpoint AI belum aktif/terjangkau, memakai ringkasan lokal:', err);
            return { metrics: metrics, text: fallback };
        }
    }

    function ensureSummaryPanelUI() {
        if (!canAccessSummaryPanel()) {
            var existing = document.getElementById('simpatik-ai-ringkasan-panel');
            if (existing) existing.classList.add('hidden');
            return;
        }

        var anchor = document.getElementById('modul-evaluasi') || document.getElementById('modul-rekap');
        if (!anchor) return;

        var panel = document.getElementById('simpatik-ai-ringkasan-panel');
        if (!panel) {
            panel = document.createElement('div');
            panel.id = 'simpatik-ai-ringkasan-panel';
            panel.className = 'mt-5 bg-white p-5 rounded-3xl shadow-sm border border-indigo-200/80 space-y-3.5 no-print';
            panel.innerHTML =
                '<div class="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 border-b border-slate-100 pb-3">' +
                    '<div>' +
                        '<h3 class="font-bold text-xs text-slate-800 uppercase tracking-wider flex items-center gap-2">' +
                            '<i class="fa-solid fa-sparkles text-indigo-600"></i> Ringkasan Evaluasi & Rekap (Tahap 2)' +
                        '</h3>' +
                        '<p class="text-[11px] text-slate-500 mt-0.5">Ringkasan cepat kehadiran, status jurnal, dan supervisi untuk Kepala Sekolah & Admin.</p>' +
                    '</div>' +
                    '<div class="flex flex-wrap items-center gap-2">' +
                        '<button type="button" id="btn-ai-ringkas-umum" class="px-3 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-[11px] cursor-pointer transition">Ringkas Kondisi</button>' +
                        '<button type="button" id="btn-ai-ringkas-tindaklanjut" class="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-[11px] cursor-pointer transition">Poin Tindak Lanjut</button>' +
                    '</div>' +
                '</div>' +
                '<div id="simpatik-ai-ringkasan-kpi" class="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs"></div>' +
                '<div id="simpatik-ai-ringkasan-teks" class="p-3.5 rounded-2xl bg-indigo-50/60 border border-indigo-100 text-xs text-slate-800 leading-relaxed"></div>';

            anchor.appendChild(panel);

            document.getElementById('btn-ai-ringkas-umum').addEventListener('click', function () {
                window.renderRingkasanEvaluasiAI('umum');
            });
            document.getElementById('btn-ai-ringkas-tindaklanjut').addEventListener('click', function () {
                window.renderRingkasanEvaluasiAI('tindaklanjut');
            });
        }

        panel.classList.remove('hidden');
    }

    window.renderRingkasanEvaluasiAI = async function (focusMode) {
        ensureSummaryPanelUI();
        if (!canAccessSummaryPanel()) return;

        var result = await generateSummaryText(focusMode || 'umum');
        var m = result.metrics;
        var kpiEl = document.getElementById('simpatik-ai-ringkasan-kpi');
        var textEl = document.getElementById('simpatik-ai-ringkasan-teks');

        if (kpiEl) {
            kpiEl.innerHTML =
                '<div class="p-2.5 rounded-xl bg-slate-50 border border-slate-200">' +
                    '<div class="text-[10px] text-slate-500 font-semibold">Rasio Hadir</div>' +
                    '<div class="text-sm font-extrabold text-emerald-700 mt-0.5">' + escRingkasan(m.rasioHadir) + '%</div>' +
                '</div>' +
                '<div class="p-2.5 rounded-xl bg-slate-50 border border-slate-200">' +
                    '<div class="text-[10px] text-slate-500 font-semibold">Total Jurnal</div>' +
                    '<div class="text-sm font-extrabold text-slate-800 mt-0.5">' + escRingkasan(m.totalJurnal) + '</div>' +
                '</div>' +
                '<div class="p-2.5 rounded-xl bg-amber-50/70 border border-amber-200">' +
                    '<div class="text-[10px] text-amber-800 font-semibold">Perlu Perbaikan</div>' +
                    '<div class="text-sm font-extrabold text-amber-700 mt-0.5">' + escRingkasan(m.perluPerbaikan) + '</div>' +
                '</div>' +
                '<div class="p-2.5 rounded-xl bg-indigo-50/70 border border-indigo-200">' +
                    '<div class="text-[10px] text-indigo-800 font-semibold">Evaluasi Tercatat</div>' +
                    '<div class="text-sm font-extrabold text-indigo-700 mt-0.5">' + escRingkasan(m.totalEvaluasi) + '</div>' +
                '</div>';
        }

        if (textEl) {
            textEl.textContent = result.text;
        }
    };

    document.addEventListener('DOMContentLoaded', function () {
        setTimeout(function () {
            window.renderRingkasanEvaluasiAI('umum');
        }, 500);
    });
})();
