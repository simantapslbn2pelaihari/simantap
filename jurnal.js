// ==========================================================================
// Modul Jurnal Mengajar & Supervisi Guru SIMPATIK SLBN 2 PELAIHARI
// ==========================================================================

function escJurnal(val) {
    return typeof window.escapeHtml === 'function' ? window.escapeHtml(val) : String(val || '');
}

function safeHrefJurnal(url) {
    return typeof window.sanitizeUrl === 'function' ? window.sanitizeUrl(url) : '';
}

function getSubjectName(subjectId) {
    if (!subjectId) return '-';
    var found = (window.appState && window.appState.subjects)
        ? window.appState.subjects.find(function(s) { return s.id === subjectId || s.name === subjectId || s.nama === subjectId; })
        : null;
    return found ? (found.name || found.nama) : subjectId;
}

window.renderJurnalList = function() {
    var tbody = document.getElementById('jurnal-table-body');
    if (!tbody) return;
    tbody.innerHTML = '';

    var journals = (window.appState && window.appState.journals) ? window.appState.journals : [];
    if (journals.length === 0) {
        tbody.innerHTML = '<tr><td colspan="9" class="p-4 text-center text-slate-400 font-medium">Belum ada riwayat jurnal mengajar.</td></tr>';
        return;
    }

    var currentUser = (window.appState && window.appState.currentUser) ? window.appState.currentUser : { role: 'admin', nama: '' };
    var currentRole = (currentUser.role || 'admin').toLowerCase();
    var currentNama = (currentUser.nama || currentUser.username || '').toLowerCase();

    var filteredJournals = journals.filter(function(j) {
        if (!j) return false;
        if (currentRole === 'admin' || currentRole === 'kepsek' || currentRole === 'kepala sekolah') return true;
        var namaGuruJurnal = (j.guru || '').toLowerCase();
        return namaGuruJurnal.includes(currentNama) || currentNama.includes(namaGuruJurnal);
    });

    if (filteredJournals.length === 0) {
        tbody.innerHTML = '<tr><td colspan="9" class="p-4 text-center text-slate-400 font-medium">Anda belum memiliki riwayat jurnal mengajar.</td></tr>';
        return;
    }

    var sortedJournals = filteredJournals.slice().reverse();

    sortedJournals.forEach(function(j, idx) {
        var realIndex = journals.indexOf(j);

        var tr = document.createElement('tr');
        tr.className = "hover:bg-slate-50 transition border-b border-slate-100 text-xs";

        var tglFormatted = j.tanggal || '-';
        if (j.tanggal) {
            var p = j.tanggal.split('-');
            if (p.length === 3) tglFormatted = p[2] + '/' + p[1] + '/' + p[0];
        }

        var pdfUrl = safeHrefJurnal(j.lampiranFile || j.filePdf || j.pdfUrl || j.lampiran);
        var btnPdf = pdfUrl
            ? '<a href="' + escJurnal(pdfUrl) + '" target="_blank" rel="noopener noreferrer" class="inline-flex items-center gap-1 px-2 py-1 bg-rose-50 text-rose-700 border border-rose-200 rounded-lg font-bold text-[10px] hover:bg-rose-100 transition" title="Buka Lampiran"><i class="fa-solid fa-file-pdf"></i> PDF</a>'
            : '<span class="text-slate-300">-</span>';

        var videoUrl = safeHrefJurnal(j.linkVideo || j.videoUrl || j.urlVideo);
        var btnVideo = videoUrl
            ? '<a href="' + escJurnal(videoUrl) + '" target="_blank" rel="noopener noreferrer" class="inline-flex items-center gap-1 px-2 py-1 bg-emerald-50 text-emerald-700 border border-emerald-200 rounded-lg font-bold text-[10px] hover:bg-emerald-100 transition" title="Buka Video Drive"><i class="fa-brands fa-google-drive"></i> Video</a>'
            : '<span class="text-slate-300">-</span>';

        var statusSupervisi = j.supervisi
            ? '<button type="button" onclick="window.showHasilSupervisi(' + realIndex + ')" class="inline-flex items-center gap-1 px-2 py-1 bg-emerald-100 text-emerald-800 rounded-full font-bold text-[10px] cursor-pointer" title="Lihat Catatan Kepsek"><i class="fa-solid fa-circle-check"></i> Sudah Disupervisi</button>'
            : '<span class="inline-flex items-center gap-1 px-2 py-1 bg-amber-50 text-amber-700 border border-amber-200 rounded-full font-semibold text-[10px]">Belum Disupervisi</span>';

        var actionButtons = '';
        if (currentRole === 'kepsek' || currentRole === 'admin' || currentRole === 'kepala sekolah') {
            actionButtons += '<button type="button" onclick="window.openModalSupervisi(' + realIndex + ')" class="text-indigo-600 hover:text-indigo-800 p-1.5 rounded-lg hover:bg-indigo-50 transition cursor-pointer" title="Beri Supervisi"><i class="fa-solid fa-clipboard-check"></i> Supervisi</button> ';
        }

        if (currentRole === 'admin') {
            actionButtons += '<button type="button" onclick="window.handleDeleteJurnal(' + realIndex + ')" class="text-rose-600 hover:text-rose-800 p-1.5 rounded-lg hover:bg-rose-50 transition cursor-pointer" title="Hapus Jurnal"><i class="fa-solid fa-trash"></i></button>';
        }

        if (!actionButtons) actionButtons = '<span class="text-slate-400 font-medium text-[10px]">Akses Terbatas</span>';

        var namaKelas = typeof getClassName === 'function' ? getClassName(j.classId) : j.classId;
        var namaMapelLengkap = getSubjectName(j.mapel);

        tr.innerHTML =
            '<td class="p-3 text-center text-slate-500 font-bold">' + (filteredJournals.length - idx) + '</td>' +
            '<td class="p-3 font-semibold text-slate-700 whitespace-nowrap">' + escJurnal(tglFormatted) + '</td>' +
            '<td class="p-3 font-bold text-slate-800 whitespace-nowrap">' + escJurnal(j.guru || '-') + '</td>' +
            '<td class="p-3 text-slate-600 font-medium whitespace-nowrap">' + escJurnal(namaKelas) + '</td>' +
            '<td class="p-3 text-indigo-700 font-semibold whitespace-nowrap">' + escJurnal(namaMapelLengkap) + '</td>' +
            '<td class="p-3 text-slate-700 min-w-[180px] max-w-[260px] break-words">' + escJurnal(j.materi || '-') + '</td>' +
            '<td class="p-3 text-center space-x-1 whitespace-nowrap">' + btnPdf + ' ' + btnVideo + '</td>' +
            '<td class="p-3 text-center whitespace-nowrap">' + statusSupervisi + '</td>' +
            '<td class="p-3 text-center space-x-1 whitespace-nowrap">' + actionButtons + '</td>';
        tbody.appendChild(tr);
    });
};

window.handleSaveJurnal = async function(e) {
    if (e && typeof e.preventDefault === 'function') {
        e.preventDefault();
        e.stopPropagation();
    }

    var submitBtn = document.querySelector('#form-jurnal-mengajar button[type="submit"]');
    if (submitBtn) {
        if (submitBtn.dataset.isSubmitting === 'true') return;
        submitBtn.dataset.isSubmitting = 'true';
    }

    var tglInput = document.getElementById('jurnal-tanggal');
    var kelasInput = document.getElementById('jurnal-kelas-select');
    var mapelInput = document.getElementById('jurnal-mapel-select');
    var materiInput = document.getElementById('jurnal-materi');
    var filePdfInput = document.getElementById('jurnal-file-pdf');
    var linkVideoInput = document.getElementById('jurnal-link-video');

    var tgl = tglInput ? tglInput.value : '';
    var classId = kelasInput ? kelasInput.value : '';
    var mapel = mapelInput ? mapelInput.value : '';
    var materi = materiInput ? materiInput.value.trim() : '';
    var linkVideo = linkVideoInput ? linkVideoInput.value.trim() : '';

    if (!tgl || !materi) {
        alert("Tanggal dan Aktivitas Pembelajaran wajib diisi!");
        if (submitBtn) submitBtn.dataset.isSubmitting = 'false';
        return;
    }

    if (linkVideo && !safeHrefJurnal(linkVideo)) {
        alert("Link video pembelajaran harus menggunakan format URL http:// atau https:// yang valid.");
        if (submitBtn) submitBtn.dataset.isSubmitting = 'false';
        return;
    }

    var activeTeacherName = "Guru SLBN 2 Pelaihari";
    if (window.appState && window.appState.currentUser) {
        activeTeacherName = window.appState.currentUser.nama || window.appState.currentUser.username || activeTeacherName;
    }

    var lampiranUrl = '';
    var namaFile = '';

    if (filePdfInput && filePdfInput.files && filePdfInput.files[0]) {
        var file = filePdfInput.files[0];
        var allowedExt = /\.(pdf|doc|docx)$/i;
        if (!allowedExt.test(file.name)) {
            alert("Format lampiran harus berupa PDF, DOC, atau DOCX.");
            if (submitBtn) submitBtn.dataset.isSubmitting = 'false';
            return;
        }
        if (file.size > 2 * 1024 * 1024) {
            alert("Ukuran file terlalu besar! Harap unggah file berukuran maksimal 2 MB.");
            if (submitBtn) submitBtn.dataset.isSubmitting = 'false';
            return;
        }
        namaFile = file.name;
        lampiranUrl = await new Promise(function(resolve) {
            var reader = new FileReader();
            reader.onload = function(evt) { resolve(evt.target.result); };
            reader.readAsDataURL(file);
        });
    }

    var newJurnal = {
        id: "j_" + Date.now(),
        tanggal: tgl,
        guru: activeTeacherName,
        classId: classId,
        mapel: mapel,
        materi: materi,
        lampiranFile: lampiranUrl,
        namaFile: namaFile,
        linkVideo: linkVideo,
        supervisi: null,
        createdAt: new Date().toISOString()
    };

    if (!window.appState.journals) window.appState.journals = [];
    window.appState.journals.push(newJurnal);

    if (typeof addSystemNotification === 'function') {
        var namaKelasFormatted = typeof getClassName === 'function' ? getClassName(classId) : classId;
        addSystemNotification(
            'kepsek',
            'Jurnal Mengajar Baru',
            activeTeacherName + ' telah mengunggah jurnal mengajar baru untuk Kelas ' + namaKelasFormatted
        );
    }

    if (typeof saveAppState === 'function') saveAppState();
    if (typeof saveJournalsData === 'function') saveJournalsData();

    if (document.getElementById('form-jurnal-mengajar')) {
        document.getElementById('form-jurnal-mengajar').reset();
    }
    if (tglInput) tglInput.value = new Date().toISOString().split('T')[0];
    if (document.getElementById('jurnal-guru')) {
        document.getElementById('jurnal-guru').value = activeTeacherName;
    }

    window.renderJurnalList();
    if (typeof renderEvaluasiSupervisiDashboard === 'function') renderEvaluasiSupervisiDashboard();
    if (typeof showToast === 'function') showToast("Jurnal mengajar berhasil disimpan!");

    if (submitBtn) {
        setTimeout(function() {
            submitBtn.dataset.isSubmitting = 'false';
        }, 500);
    }
};

window.handleDeleteJurnal = function(index) {
    if (typeof index !== 'number' || index < 0 || !window.appState.journals || !window.appState.journals[index]) return;

    var currentRole = window.appState.currentUser ? (window.appState.currentUser.role || '').toLowerCase() : '';
    if (currentRole !== 'admin') {
        alert("Akses Ditolak: Hanya Administrator yang berhak menghapus jurnal.");
        return;
    }

    if (!confirm("Apakah Anda yakin ingin menghapus catatan jurnal ini?")) return;

    window.appState.journals.splice(index, 1);
    if (typeof saveAppState === 'function') saveAppState();
    if (typeof saveJournalsData === 'function') saveJournalsData();

    window.renderJurnalList();
    if (typeof renderEvaluasiSupervisiDashboard === 'function') renderEvaluasiSupervisiDashboard();
    if (typeof showToast === 'function') showToast("Jurnal berhasil dihapus.");
};

window.openModalSupervisi = function(index) {
    var currentRole = window.appState.currentUser ? (window.appState.currentUser.role || '').toLowerCase() : '';
    if (currentRole !== 'kepsek' && currentRole !== 'admin' && currentRole !== 'kepala sekolah') {
        alert("Akses Ditolak: Hanya Kepala Sekolah atau Administrator yang dapat melakukan supervisi.");
        return;
    }

    if (!window.appState.journals || !window.appState.journals[index]) return;
    var j = window.appState.journals[index];

    var idEl = document.getElementById('supervisi-jurnal-id');
    if (idEl) idEl.value = index;

    var infoBox = document.getElementById('supervisi-target-info');
    if (infoBox) {
        var namaKelas = typeof getClassName === 'function' ? getClassName(j.classId) : j.classId;
        infoBox.innerHTML =
            '<div><strong>Guru:</strong> ' + escJurnal(j.guru || '-') + '</div>' +
            '<div><strong>Kelas / Mapel:</strong> ' + escJurnal(namaKelas) + ' | ' + escJurnal(getSubjectName(j.mapel)) + '</div>' +
            '<div><strong>Materi:</strong> ' + escJurnal(j.materi || '-') + '</div>';
    }

    var mediaEl = document.getElementById('supervisi-aspek-media') || document.getElementById('supervisi-status');
    var catatanEl = document.getElementById('supervisi-catatan-kepsek') || document.getElementById('supervisi-catatan');

    if (j.supervisi) {
        if (mediaEl) mediaEl.value = j.supervisi.penilaianMedia || 'Disetujui';
        if (catatanEl) catatanEl.value = j.supervisi.catatanKepsek || '';
    } else {
        if (mediaEl) mediaEl.value = 'Disetujui';
        if (catatanEl) catatanEl.value = '';
    }

    var modal = document.getElementById('modal-supervisi');
    if (modal) {
        modal.classList.remove('hidden');
        modal.classList.add('flex');
    }
};

window.closeModalSupervisi = function(e) {
    if (e) e.preventDefault();
    var modal = document.getElementById('modal-supervisi');
    if (modal) {
        modal.classList.add('hidden');
        modal.classList.remove('flex');
    }
};

window.handleSaveSupervisi = function(e) {
    if (e) e.preventDefault();

    var currentRole = window.appState.currentUser ? (window.appState.currentUser.role || '').toLowerCase() : '';
    if (currentRole !== 'kepsek' && currentRole !== 'admin' && currentRole !== 'kepala sekolah') {
        alert("Akses Ditolak: Hanya Kepala Sekolah atau Administrator yang dapat menyimpan supervisi.");
        return;
    }

    var idField = document.getElementById('supervisi-jurnal-id');
    if (!idField || idField.value === '') return;

    var index = parseInt(idField.value, 10);
    if (isNaN(index) || !window.appState.journals || !window.appState.journals[index]) return;

    var mediaEl = document.getElementById('supervisi-aspek-media') || document.getElementById('supervisi-status');
    var catatanEl = document.getElementById('supervisi-catatan-kepsek') || document.getElementById('supervisi-catatan');

    var penilaianMedia = mediaEl ? mediaEl.value : 'Disetujui';
    var catatanKepsek = catatanEl ? catatanEl.value.trim() : '';

    var currentEvaluator = "Maisyanti Disi Fatimah, S.Pd.I., M.Pd";
    if (window.appState.currentUser && window.appState.currentUser.nama) {
        currentEvaluator = window.appState.currentUser.nama;
    }

    window.appState.journals[index].supervisi = {
        tanggalSupervisi: new Date().toISOString().split('T')[0],
        evaluator: currentEvaluator,
        penilaianMedia: penilaianMedia,
        catatanKepsek: catatanKepsek
    };

    var targetGuru = window.appState.journals[index].guru;
    if (typeof addSystemNotification === 'function') {
        addSystemNotification(
            targetGuru,
            'Supervisi Akademik Baru',
            'Kepala Sekolah (' + currentEvaluator + ') telah memberikan catatan supervisi pada jurnal KBM Anda.'
        );
    }

    if (typeof saveAppState === 'function') saveAppState();
    if (typeof saveJournalsData === 'function') saveJournalsData();
    window.closeModalSupervisi();

    window.renderJurnalList();
    if (typeof renderEvaluasiSupervisiDashboard === 'function') renderEvaluasiSupervisiDashboard();
    if (typeof showToast === 'function') showToast("Supervisi Kepala Sekolah berhasil disimpan!");
};

window.showHasilSupervisi = function(index) {
    if (!window.appState.journals || !window.appState.journals[index]) return;
    var j = window.appState.journals[index];
    if (!j || !j.supervisi) return;

    var sup = j.supervisi;
    alert(
        "--- HASIL SUPERVISI AKADEMIK ---\n" +
        "Evaluator: " + (sup.evaluator || 'Kepala Sekolah') + "\n" +
        "Tanggal: " + (sup.tanggalSupervisi || '-') + "\n" +
        "Status/Penilaian: " + (sup.penilaianMedia || '-') + "\n\n" +
        "Catatan Pembinaan:\n\"" + (sup.catatanKepsek || 'Tidak ada catatan.') + "\""
    );
};

document.addEventListener('DOMContentLoaded', function() {
    var formJurnal = document.getElementById('form-jurnal-mengajar');
    if (formJurnal) {
        formJurnal.removeAttribute('onsubmit');
        formJurnal.onsubmit = window.handleSaveJurnal;
    }
    window.renderJurnalList();
});
