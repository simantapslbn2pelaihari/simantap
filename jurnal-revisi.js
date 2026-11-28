// ==========================================================================
// ALUR REVISI JURNAL ("PERLU PERBAIKAN / CATATAN") - SIMANTAP SLBN 2 PELAIHARI
// ==========================================================================

(function () {
    var activeEditingJournalId = null;

    function escJurnalRevisi(val) {
        return typeof window.escapeHtml === 'function' ? window.escapeHtml(val) : String(val || '');
    }

    function isNeedsRevisionStatus(statusVal) {
        var s = String(statusVal || '').toLowerCase();
        return (
            s.includes('perbaikan') ||
            s.includes('revisi') ||
            s.includes('catatan') ||
            s.includes('tolak')
        );
    }

    function getKepsekNoteFromJournal(j) {
        if (!j) return '';
        return (
            j.catatanKepsek ||
            j.catatanRevisi ||
            j.catatanSupervisi ||
            j.catatan ||
            j.feedback ||
            ''
        );
    }

    function ensureRevisionBannerInForm() {
        if (document.getElementById('jurnal-revisi-banner')) return;
        var jurnalModul = document.getElementById('modul-jurnal');
        if (!jurnalModul) return;

        var form = jurnalModul.querySelector('form');
        var banner = document.createElement('div');
        banner.id = 'jurnal-revisi-banner';
        banner.className = 'hidden mb-4 p-4 rounded-2xl bg-amber-50 border border-amber-300 text-amber-900 text-xs space-y-2';
        banner.innerHTML =
            '<div class="flex items-center justify-between gap-2">' +
                '<div class="font-bold flex items-center gap-2">' +
                    '<i class="fa-solid fa-triangle-exclamation text-amber-600"></i>' +
                    '<span>Mode Revisi Jurnal</span>' +
                '</div>' +
                '<button type="button" onclick="window.batalRevisiJurnal()" class="px-2.5 py-1 rounded-lg bg-white border border-amber-300 text-amber-800 font-bold text-[11px] hover:bg-amber-100 cursor-pointer">Batal Revisi</button>' +
            '</div>' +
            '<p id="jurnal-revisi-catatan-teks" class="text-amber-800 bg-white/80 p-2.5 rounded-xl border border-amber-200 leading-relaxed"></p>';

        if (form && form.parentElement) {
            form.parentElement.insertBefore(banner, form);
        } else {
            jurnalModul.prepend(banner);
        }
    }

    function ensureRevisionPanelInJurnalList() {
        if (document.getElementById('jurnal-revisi-antrian-panel')) return;
        var jurnalModul = document.getElementById('modul-jurnal');
        if (!jurnalModul) return;

        var panel = document.createElement('div');
        panel.id = 'jurnal-revisi-antrian-panel';
        panel.className = 'mt-5 bg-white p-5 rounded-3xl shadow-sm border border-amber-200/90 space-y-3 no-print';
        panel.innerHTML =
            '<div class="flex items-center justify-between border-b border-amber-100 pb-2.5">' +
                '<div>' +
                    '<h3 class="font-bold text-xs text-slate-800 uppercase tracking-wider flex items-center gap-2">' +
                        '<i class="fa-solid fa-file-pen text-amber-600"></i> Jurnal Perlu Perbaikan / Catatan' +
                    '</h3>' +
                    '<p class="text-[11px] text-slate-500 mt-0.5">Daftar jurnal yang mendapat catatan atau arahan perbaikan dari Kepala Sekolah.</p>' +
                '</div>' +
                '<span id="jurnal-revisi-count-badge" class="px-2.5 py-1 rounded-full bg-amber-100 text-amber-800 font-bold text-[11px]">0</span>' +
            '</div>' +
            '<div id="jurnal-revisi-list-body" class="space-y-2.5"></div>';

        jurnalModul.appendChild(panel);
    }

    window.mulaiRevisiJurnal = function(journalId) {
        var journals = (window.appState && Array.isArray(window.appState.journals)) ? window.appState.journals : [];
        var target = journals.find(function (j) {
            return j && String(j.id) === String(journalId);
        });

        if (!target) {
            if (typeof window.showToast === 'function') window.showToast('Data jurnal tidak ditemukan.');
            return;
        }

        ensureRevisionBannerInForm();
        activeEditingJournalId = target.id;
        window.editingJournalId = target.id;

        if (typeof window.switchTab === 'function') {
            window.switchTab(null, 'jurnal');
        }

        var tglEl = document.getElementById('jurnal-tanggal');
        var kelasEl = document.getElementById('jurnal-kelas-select');
        var mapelEl = document.getElementById('jurnal-mapel-select');
        var guruEl = document.getElementById('jurnal-guru');
        var materiEl = document.getElementById('jurnal-materi') || document.getElementById('jurnal-topik') || document.getElementById('jurnal-kegiatan');
        var catatanEl = document.getElementById('jurnal-catatan') || document.getElementById('jurnal-kendala') || document.getElementById('jurnal-keterangan');

        if (tglEl && target.tanggal) tglEl.value = target.tanggal;
        if (kelasEl && (target.classId || target.kelas)) kelasEl.value = target.classId || target.kelas;
        if (mapelEl && (target.mapel || target.subjectId)) mapelEl.value = target.mapel || target.subjectId;
        if (guruEl && (target.guru || target.namaGuru)) guruEl.value = target.guru || target.namaGuru;
        if (materiEl) materiEl.value = target.materi || target.topik || target.kegiatan || '';
        if (catatanEl) catatanEl.value = target.catatanGuru || target.kendala || target.keterangan || '';

        var banner = document.getElementById('jurnal-revisi-banner');
        var noteText = document.getElementById('jurnal-revisi-catatan-teks');
        if (banner && noteText) {
            var note = getKepsekNoteFromJournal(target) || 'Silakan perbarui isi jurnal sesuai arahan supervisi.';
            noteText.innerHTML = '<strong>Catatan Kepala Sekolah:</strong> ' + escJurnalRevisi(note);
            banner.classList.remove('hidden');
        }

        if (banner) {
            banner.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }

        if (typeof window.showToast === 'function') {
            window.showToast('Jurnal dimuat untuk direvisi.');
        }
    };

    window.batalRevisiJurnal = function() {
        activeEditingJournalId = null;
        window.editingJournalId = null;
        var banner = document.getElementById('jurnal-revisi-banner');
        if (banner) banner.classList.add('hidden');
    };

    window.renderAntrianRevisiJurnal = function() {
        ensureRevisionBannerInForm();
        ensureRevisionPanelInJurnalList();

        var container = document.getElementById('jurnal-revisi-list-body');
        var badge = document.getElementById('jurnal-revisi-count-badge');
        if (!container) return;

        var journals = (window.appState && Array.isArray(window.appState.journals)) ? window.appState.journals : [];
        var currentUser = (window.appState && window.appState.currentUser) ? window.appState.currentUser : null;
        var role = currentUser ? String(currentUser.role || '').toLowerCase() : 'admin';
        var currentNama = currentUser ? String(currentUser.nama || currentUser.username || '').toLowerCase() : '';

        var needRevisionList = journals.filter(function (j) {
            if (!j || !isNeedsRevisionStatus(j.status || j.statusEvaluasi || j.statusVerifikasi)) return false;
            if (role === 'admin' || role === 'kepsek' || role === 'kepala sekolah') return true;
            var owner = String(j.guru || j.namaGuru || j.createdBy || '').toLowerCase();
            return !currentNama || owner.includes(currentNama) || currentNama.includes(owner);
        });

        if (badge) badge.textContent = String(needRevisionList.length);

        if (needRevisionList.length === 0) {
            container.innerHTML = '<div class="p-3.5 rounded-2xl bg-slate-50 text-slate-400 text-xs italic text-center">Tidak ada jurnal yang memerlukan perbaikan saat ini.</div>';
            return;
        }

        container.innerHTML = '';
        needRevisionList.forEach(function (j) {
            var namaKelas = typeof window.getClassName === 'function' ? window.getClassName(j.classId || j.kelas) : (j.classId || j.kelas || '-');
            var namaMapel = typeof window.getSubjectName === 'function' ? window.getSubjectName(j.mapel || j.subjectId) : (j.mapel || j.subjectId || '-');
            var catatan = getKepsekNoteFromJournal(j) || 'Perlu perbaikan/kelengkapan isian jurnal.';

            var card = document.createElement('div');
            card.className = 'p-3.5 rounded-2xl bg-amber-50/70 border border-amber-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3';
            card.innerHTML =
                '<div class="space-y-1 text-xs">' +
                    '<div class="flex flex-wrap items-center gap-2">' +
                        '<span class="px-2 py-0.5 rounded-lg bg-amber-200/80 text-amber-900 font-bold text-[10px]">PERLU PERBAIKAN</span>' +
                        '<span class="font-bold text-slate-800">' + escJurnalRevisi(j.tanggal || '-') + '</span>' +
                        '<span class="text-slate-600 font-semibold">· ' + escJurnalRevisi(namaKelas) + ' · ' + escJurnalRevisi(namaMapel) + '</span>' +
                    '</div>' +
                    '<p class="text-slate-700 font-medium"><strong>Materi:</strong> ' + escJurnalRevisi(j.materi || j.topik || j.kegiatan || '-') + '</p>' +
                    '<p class="text-amber-900 bg-white/90 px-3 py-1.5 rounded-xl border border-amber-200 text-[11px]"><strong>Catatan:</strong> ' + escJurnalRevisi(catatan) + '</p>' +
                '</div>' +
                '<button type="button" onclick="window.mulaiRevisiJurnal(\'' + escJurnalRevisi(j.id) + '\')" class="px-3.5 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs shrink-0 cursor-pointer transition">' +
                    '<i class="fa-solid fa-pen-to-square mr-1"></i> Revisi Jurnal' +
                '</button>';
            container.appendChild(card);
        });
    };

    // Kaitkan penyimpanan revisi saat form jurnal disubmit jika sedang dalam mode revisi
    document.addEventListener('submit', function (e) {
        var form = e.target;
        var editId = activeEditingJournalId || window.editingJournalId;
        if (!editId || !form || !form.closest || !form.closest('#modul-jurnal')) return;

        var journals = (window.appState && Array.isArray(window.appState.journals)) ? window.appState.journals : [];
        var idx = journals.findIndex(function (j) {
            return j && String(j.id) === String(editId);
        });
        if (idx === -1) return;

        var tglEl = document.getElementById('jurnal-tanggal');
        var kelasEl = document.getElementById('jurnal-kelas-select');
        var mapelEl = document.getElementById('jurnal-mapel-select');
        var guruEl = document.getElementById('jurnal-guru');
        var materiEl = document.getElementById('jurnal-materi') || document.getElementById('jurnal-topik') || document.getElementById('jurnal-kegiatan');
        var catatanEl = document.getElementById('jurnal-catatan') || document.getElementById('jurnal-kendala') || document.getElementById('jurnal-keterangan');

        var existing = journals[idx];
        var history = Array.isArray(existing.revisionHistory) ? existing.revisionHistory.slice() : [];
        history.push({
            revisedAt: new Date().toISOString(),
            previousStatus: existing.status || 'Perlu Perbaikan',
            previousNote: getKepsekNoteFromJournal(existing)
        });

        var updatedItem = Object.assign({}, existing, {
            tanggal: tglEl && tglEl.value ? tglEl.value : existing.tanggal,
            classId: kelasEl && kelasEl.value ? kelasEl.value : existing.classId,
            mapel: mapelEl && mapelEl.value ? mapelEl.value : existing.mapel,
            guru: guruEl && guruEl.value ? guruEl.value : existing.guru,
            materi: materiEl ? materiEl.value.trim() : existing.materi,
            catatanGuru: catatanEl ? catatanEl.value.trim() : existing.catatanGuru,
            status: 'Menunggu Verifikasi Ulang',
            statusVerifikasi: 'Menunggu Verifikasi Ulang',
            revisionHistory: history,
            updatedAt: new Date().toISOString()
        });

        journals[idx] = updatedItem;
        window.appState.journals = journals;

        if (typeof window.saveJournalsData === 'function') {
            window.saveJournalsData();
        } else if (typeof window.saveAppState === 'function') {
            window.saveAppState();
        }

        if (typeof addSystemNotification === 'function') {
            addSystemNotification(
                'kepsek',
                'Revisi Jurnal Masuk',
                'Jurnal ' + (updatedItem.guru || 'Guru') + ' tanggal ' + (updatedItem.tanggal || '-') + ' telah diperbarui dan menunggu verifikasi ulang.',
                updatedItem.id
            );
        }

        window.batalRevisiJurnal();
        window.renderAntrianRevisiJurnal();
        if (typeof window.renderJurnalList === 'function') {
            setTimeout(function () { window.renderJurnalList(); }, 80);
        }
        if (typeof window.showToast === 'function') {
            window.showToast('Revisi jurnal berhasil disimpan & dikirim untuk verifikasi ulang.');
        }
    }, true);

    document.addEventListener('DOMContentLoaded', function () {
        setTimeout(function () {
            window.renderAntrianRevisiJurnal();
        }, 400);
    });
})();
