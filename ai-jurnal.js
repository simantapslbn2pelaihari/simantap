// ==========================================================================
// TAHAP 1 AI: ASISTEN DRAF & REVISI JURNAL - SIMANTAP SLBN 2 PELAIHARI
// ==========================================================================

(function () {
    function escAi(val) {
        return typeof window.escapeHtml === 'function' ? window.escapeHtml(val) : String(val || '');
    }

    function getMateriInput() {
        return (
            document.getElementById('jurnal-materi') ||
            document.getElementById('jurnal-topik') ||
            document.getElementById('jurnal-kegiatan')
        );
    }

    function getCatatanInput() {
        return (
            document.getElementById('jurnal-catatan') ||
            document.getElementById('jurnal-kendala') ||
            document.getElementById('jurnal-keterangan')
        );
    }

    function buildLocalDraft(mode, context) {
        var mapelLabel = context.mapel || 'Pembelajaran';
        var kelasLabel = context.kelas || 'kelas';
        var materiAwal = context.materiAwal || ('kegiatan inti ' + mapelLabel);
        var catatanKepsek = context.catatanKepsek || '';

        if (mode === 'revisi') {
            return {
                materi: materiAwal + ' (disempurnakan sesuai arahan supervisi pada ' + mapelLabel + ')',
                catatan:
                    'Perbaikan dilakukan menindaklanjuti catatan: "' +
                    (catatanKepsek || 'penyesuaian langkah pembelajaran & pendampingan siswa') +
                    '". Pendampingan disesuaikan dengan kebutuhan siswa di ' +
                    kelasLabel +
                    '.'
            };
        }

        return {
            materi: 'Pengenalan & praktik terarah ' + materiAwal + ' (' + mapelLabel + ')',
            catatan:
                'Siswa di ' +
                kelasLabel +
                ' mengikuti kegiatan dengan bimbingan bertahap dan bahasa instruksi yang jelas; respon serta hambatan dicatat untuk tindak lanjut pertemuan berikutnya.'
        };
    }

    async function requestDraftFromApi(mode, context) {
        var cfg = window.SIMANTAP_AI_CONFIG;
        if (!cfg || !cfg.endpoint) {
            return buildLocalDraft(mode, context);
        }

        try {
            var res = await fetch(cfg.endpoint, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    mode: mode,
                    context: context
                })
            });
            if (!res.ok) throw new Error('HTTP ' + res.status);
            var data = await res.json();
            return {
                materi: (data && data.materi) ? String(data.materi) : buildLocalDraft(mode, context).materi,
                catatan: (data && data.catatan) ? String(data.catatan) : buildLocalDraft(mode, context).catatan
            };
        } catch (err) {
            console.warn('AI endpoint belum aktif/terjangkau, memakai draf lokal:', err);
            return buildLocalDraft(mode, context);
        }
    }

    function ensureAiJurnalHelperUI() {
        if (document.getElementById('simpatik-ai-jurnal-box')) return;
        var jurnalModul = document.getElementById('modul-jurnal');
        if (!jurnalModul) return;

        var materiInput = getMateriInput();
        var anchor = (materiInput && materiInput.parentElement) ? materiInput.parentElement : jurnalModul.querySelector('form');
        if (!anchor || !anchor.parentElement) return;

        var box = document.createElement('div');
        box.id = 'simpatik-ai-jurnal-box';
        box.className = 'mt-3 p-3.5 rounded-2xl bg-indigo-50/70 border border-indigo-200/80 space-y-2.5 no-print';
        box.innerHTML =
            '<div class="flex flex-wrap items-center justify-between gap-2">' +
                '<span class="text-[11px] font-bold text-indigo-900 flex items-center gap-1.5">' +
                    '<i class="fa-solid fa-wand-magic-sparkles text-indigo-600"></i> Asisten Draf & Revisi Jurnal (Tahap 1)' +
                '</span>' +
                '<div class="flex flex-wrap items-center gap-2">' +
                    '<button type="button" id="btn-ai-draf-jurnal" class="px-3 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-[11px] cursor-pointer transition">Buat Draf</button>' +
                    '<button type="button" id="btn-ai-revisi-jurnal" class="px-3 py-1.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-bold text-[11px] cursor-pointer transition">Bantu Revisi</button>' +
                '</div>' +
            '</div>' +
            '<div id="simpatik-ai-jurnal-preview" class="hidden bg-white p-3 rounded-xl border border-indigo-200 text-xs space-y-2">' +
                '<div><span class="font-bold text-slate-700">Usulan Materi:</span> <span id="ai-preview-materi" class="text-slate-800"></span></div>' +
                '<div><span class="font-bold text-slate-700">Usulan Catatan/Refleksi:</span> <span id="ai-preview-catatan" class="text-slate-800"></span></div>' +
                '<div class="flex items-center justify-end gap-2 pt-1">' +
                    '<button type="button" id="btn-ai-pakai-draf" class="px-3 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-[11px] cursor-pointer">Isi ke Form</button>' +
                '</div>' +
            '</div>';

        anchor.parentElement.insertBefore(box, anchor.nextSibling);

        var latestDraft = null;

        async function generate(mode) {
            var kelasVal = document.getElementById('jurnal-kelas-select') ? document.getElementById('jurnal-kelas-select').value : '';
            var mapelVal = document.getElementById('jurnal-mapel-select') ? document.getElementById('jurnal-mapel-select').value : '';
            var mInput = getMateriInput();
            var noteBanner = document.getElementById('jurnal-revisi-catatan-teks');

            var ctx = {
                kelas: typeof window.getClassName === 'function' ? window.getClassName(kelasVal) : kelasVal,
                mapel: typeof window.getSubjectName === 'function' ? window.getSubjectName(mapelVal) : mapelVal,
                materiAwal: mInput ? mInput.value.trim() : '',
                catatanKepsek: noteBanner ? noteBanner.textContent.replace(/^Catatan Kepala Sekolah:\s*/i, '').trim() : ''
            };

            latestDraft = await requestDraftFromApi(mode, ctx);

            var preview = document.getElementById('simpatik-ai-jurnal-preview');
            var pMateri = document.getElementById('ai-preview-materi');
            var pCatatan = document.getElementById('ai-preview-catatan');

            if (pMateri) pMateri.textContent = latestDraft.materi;
            if (pCatatan) pCatatan.textContent = latestDraft.catatan;
            if (preview) preview.classList.remove('hidden');
        }

        document.getElementById('btn-ai-draf-jurnal').addEventListener('click', function () {
            generate('draf');
        });

        document.getElementById('btn-ai-revisi-jurnal').addEventListener('click', function () {
            generate('revisi');
        });

        document.getElementById('btn-ai-pakai-draf').addEventListener('click', function () {
            if (!latestDraft) return;
            var mInput = getMateriInput();
            var cInput = getCatatanInput();
            if (mInput) mInput.value = latestDraft.materi;
            if (cInput) cInput.value = latestDraft.catatan;
            if (typeof window.showToast === 'function') {
                window.showToast('Draf AI disisipkan ke form jurnal. Silakan periksa sebelum disimpan.');
            }
        });
    }

    document.addEventListener('DOMContentLoaded', function () {
        setTimeout(ensureAiJurnalHelperUI, 450);
    });
})();
