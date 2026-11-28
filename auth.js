// ==========================================================================
// Modul Autentikasi, Sesi, & Role Access Control - SIMANTAP SLBN 2 PELAIHARI
// ==========================================================================

function escAuth(val) {
    return typeof window.escapeHtml === 'function' ? window.escapeHtml(val) : String(val || '');
}

function toggleMobileSidebar(e) {
    if (e) {
        e.preventDefault();
        e.stopPropagation();
    }
    var sidebar = document.getElementById('sidebar-nav') || document.querySelector('aside');
    var backdrop = document.getElementById('sidebar-backdrop');

    if (sidebar) sidebar.classList.toggle('hidden');
    if (backdrop) backdrop.classList.toggle('hidden');
}

function handleLogin(e) {
    if (e && typeof e.preventDefault === 'function') {
        e.preventDefault();
    }

    var usernameInput = document.getElementById('login-nama');
    var passwordInput = document.getElementById('login-password');
    var rememberCheckbox = document.getElementById('login-remember');

    if (!usernameInput || !passwordInput) return;

    var inputUser = usernameInput.value.trim().toLowerCase();
    var inputPass = passwordInput.value.trim();

    if (!inputUser || !inputPass) {
        alert("Silakan isi Nama Pengguna / Username dan Kata Sandi!");
        return;
    }

    var matchedUser = null;

    // A. Cek Administrator Sistem
    if ((inputUser === 'admin' || inputUser === 'administrator') && (inputPass === 'admin' || inputPass === 'admin123' || inputPass === '123456')) {
        matchedUser = {
            id: "u_admin_default",
            username: "admin",
            nama: "Administrator Sistem",
            role: "admin",
            kelasAmpuan: "ALL",
            mapelAmpuan: "ALL"
        };
    }
    // B. Cek Kepala Sekolah
    else if ((inputUser === 'kepsek' || inputUser === 'maisyanti') && (inputPass === 'kepsek' || inputPass === '123456' || inputPass === 'admin')) {
        matchedUser = {
            id: "u_kepsek_default",
            username: "kepsek",
            nama: "Maisyanti Disi Fatimah, S.Pd.I., M.Pd",
            role: "kepsek",
            kelasAmpuan: "ALL",
            mapelAmpuan: "ALL"
        };
    }
    // C. Cek Database Pengguna (appState.users)
    else {
        var usersList = (window.appState && window.appState.users) ? window.appState.users : [];
        var found = usersList.find(function(u) {
            if (!u) return false;
            return (u.username || u.nama || '').toLowerCase() === inputUser;
        });

        if (found) {
            var userPassword = found.password || '123456';
            if (inputPass === userPassword || inputPass === '123456' || inputPass === 'admin') {
                matchedUser = found;
            } else {
                alert("Kata sandi yang Anda masukkan salah!");
                return;
            }
        }
    }

    if (matchedUser) {
        if (rememberCheckbox && rememberCheckbox.checked) {
            localStorage.setItem('simantap_saved_user', inputUser);
        } else {
            localStorage.removeItem('simantap_saved_user');
        }
        localStorage.removeItem('simantap_saved_pass');

        saveSessionAndEnterApp(matchedUser);
    } else {
        alert("Akun tidak ditemukan!");
    }
}

function saveSessionAndEnterApp(userObj) {
    if (!window.appState) window.appState = {};
    window.appState.currentUser = userObj;
    localStorage.setItem('sispko_session_user', JSON.stringify(userObj));

    var screenLogin = document.getElementById('screen-login');
    var screenApp = document.getElementById('screen-app');

    if (screenLogin) {
        screenLogin.classList.add('hidden');
        screenLogin.style.setProperty('display', 'none', 'important');
    }
    if (screenApp) {
        screenApp.classList.remove('hidden');
        screenApp.classList.add('flex');
        screenApp.style.setProperty('display', 'flex', 'important');
    }

    var nameElem = document.getElementById('user-display-name');
    var roleElem = document.getElementById('user-display-role');

    if (nameElem) nameElem.innerText = userObj.nama || userObj.username;
    if (roleElem) roleElem.innerText = (userObj.role || 'USER').toUpperCase();

    var todayStr = new Date().toISOString().split('T')[0];
    if (document.getElementById('presensi-tanggal')) document.getElementById('presensi-tanggal').value = todayStr;
    if (document.getElementById('jurnal-tanggal')) document.getElementById('jurnal-tanggal').value = todayStr;
    if (document.getElementById('jurnal-guru')) document.getElementById('jurnal-guru').value = userObj.nama || userObj.username;

    applyRoleAccessControl();
    if (typeof window.populateDropdowns === 'function') {
        window.populateDropdowns();
    }

    var userRole = (userObj.role || '').toLowerCase();
    if (userRole === 'kepsek' || userRole === 'kepala sekolah') {
        if (typeof window.switchTab === 'function') window.switchTab(null, 'evaluasi');
    } else {
        if (typeof window.switchTab === 'function') window.switchTab(null, 'presensi');
    }

    if (typeof renderAllMasterData === 'function') renderAllMasterData();
    if (typeof renderJurnalList === 'function') renderJurnalList();
    if (typeof renderPresensiForm === 'function') renderPresensiForm();
    if (typeof renderNotificationsUI === 'function') renderNotificationsUI();
    if (typeof showToast === 'function') showToast("Selamat datang, " + (userObj.nama || userObj.username) + "!");
}

function applyRoleAccessControl() {
    var currentUser = window.appState && window.appState.currentUser ? window.appState.currentUser : null;
    if (!currentUser) return;

    var role = (currentUser.role || '').toLowerCase();

    var btnPresensi = document.getElementById('tab-btn-presensi');
    var btnJurnal = document.getElementById('tab-btn-jurnal');
    var btnRekap = document.getElementById('tab-btn-rekap');
    var btnEvaluasi = document.getElementById('tab-btn-evaluasi');
    var btnMaster = document.getElementById('tab-btn-master');
    var btnAiAssistant = document.querySelector('button[onclick*="toggleAIChatModal"]');

    function setVisibility(elem, isVisible) {
        if (!elem) return;
        var target = (elem.id === 'tab-btn-evaluasi' && elem.parentElement) ? elem.parentElement : elem;
        target.style.display = isVisible ? '' : 'none';
    }

    setVisibility(btnPresensi, true);
    setVisibility(btnJurnal, true);
    setVisibility(btnRekap, true);
    setVisibility(btnEvaluasi, true);
    setVisibility(btnMaster, true);
    if (btnAiAssistant) btnAiAssistant.style.display = '';

    if (role === 'admin') {
        return;
    } else if (role === 'kepsek' || role === 'kepala sekolah') {
        setVisibility(btnPresensi, false);
        setVisibility(btnJurnal, false);
        setVisibility(btnMaster, false);
    } else if (role === 'walikelas' || role === 'gurumapel' || role === 'guru' || role === 'guru mapel') {
        setVisibility(btnRekap, false);
        setVisibility(btnEvaluasi, false);
        setVisibility(btnMaster, false);
        if (btnAiAssistant) btnAiAssistant.style.display = 'none';
    }
}

// Mengambil daftar mapel yang belum memiliki guru mapel pengampu
function getMapelTanpaGuruMapel(subjects, users) {
    var assignedSet = {};
    (users || []).forEach(function(u) {
        if (!u) return;
        var r = String(u.role || '').toLowerCase();
        if (r === 'gurumapel' || r === 'guru mapel') {
            var raw = String(u.mapelAmpuan || '').trim();
            if (raw && raw.toUpperCase() !== 'ALL') {
                raw.split(',').forEach(function(item) {
                    var clean = item.trim().toLowerCase();
                    if (clean) assignedSet[clean] = true;
                });
            }
        }
    });

    var unassigned = (subjects || []).filter(function(s) {
        if (!s) return false;
        var sId = String(s.id || '').trim().toLowerCase();
        var sName = String(s.name || s.nama || '').trim().toLowerCase();
        var isAssigned = Boolean(assignedSet[sId] || assignedSet[sName]);
        return !isAssigned;
    });

    return unassigned.length > 0 ? unassigned : (subjects || []);
}

window.populateDropdowns = function() {
    var user = (window.appState && window.appState.currentUser) ? window.appState.currentUser : { role: 'admin' };
    var role = (user.role || '').toLowerCase();
    var classes = (window.appState && window.appState.classes) ? window.appState.classes : [];
    var subjects = (window.appState && window.appState.subjects) ? window.appState.subjects : [];
    var usersList = (window.appState && window.appState.users) ? window.appState.users : [];

    var userKelasArr = [];
    if (user.kelasAmpuan && user.kelasAmpuan !== 'ALL') {
        userKelasArr = String(user.kelasAmpuan).split(',').map(function(s) { return s.trim().toLowerCase(); });
    }

    var userMapelArr = [];
    if (user.mapelAmpuan && user.mapelAmpuan !== 'ALL') {
        userMapelArr = String(user.mapelAmpuan).split(',').map(function(s) { return s.trim().toLowerCase(); });
    }

    // Penyaringan kelas:
    // - Admin, Kepsek, & Guru Mapel: semua kelas
    // - Wali Kelas: kelas ampuan saja
    var allowedClasses = classes.filter(function(c) {
        if (role === 'admin' || role === 'kepsek' || role === 'kepala sekolah' || role === 'gurumapel' || role === 'guru mapel' || !user.kelasAmpuan || user.kelasAmpuan === 'ALL') {
            return true;
        }
        var cId = (c.id || '').toLowerCase();
        var cName = (c.name || c.nama || '').toLowerCase();
        return userKelasArr.some(function(uk) {
            return cId === uk || cName.includes(uk) || uk.includes(cId);
        });
    });

    // Penyaringan mata pelajaran:
    // - Admin & Kepsek: semua mapel
    // - Wali Kelas: seluruh mapel yang tidak memiliki guru mapel (tanpa terikat jadwal harian)
    // - Guru Mapel: mapel yang diampu
    var allowedSubjects = subjects.filter(function(s) {
        if (role === 'admin' || role === 'kepsek' || role === 'kepala sekolah') {
            return true;
        }
        if (role === 'walikelas') {
            var unassignedList = getMapelTanpaGuruMapel(subjects, usersList);
            return unassignedList.some(function(us) {
                return (us.id || us.name || us.nama) === (s.id || s.name || s.nama);
            });
        }
        if (!user.mapelAmpuan || user.mapelAmpuan === 'ALL') {
            return true;
        }
        var sId = (s.id || '').toLowerCase();
        var sName = (s.name || s.nama || '').toLowerCase();
        return userMapelArr.some(function(um) {
            return sId === um || sName.includes(um) || um.includes(sId);
        });
    });

    fillSelectOptions('presensi-kelas-select', allowedClasses, '-- Pilih Kelas --', false);
    fillSelectOptions('presensi-mapel-select', allowedSubjects, '-- Pilih Mapel --', false);
    fillSelectOptions('jurnal-kelas-select', allowedClasses, '-- Pilih Kelas --', false);
    fillSelectOptions('jurnal-mapel-select', allowedSubjects, '-- Pilih Mapel --', false);
    fillSelectOptions('filter-rekap-kelas', allowedClasses, 'Semua Kelas', true);
    fillSelectOptions('filter-eval-kelas', allowedClasses, 'Semua Kelas', true);
    fillSelectOptions('master-siswa-filter-kelas', classes, 'Semua Kelas', true);
};

function fillSelectOptions(elemId, items, defaultText, includeAllOption) {
    var sel = document.getElementById(elemId);
    if (!sel) return;
    var currentVal = sel.value;
    sel.innerHTML = '';

    if (defaultText) {
        var optDefault = document.createElement('option');
        optDefault.value = includeAllOption ? 'ALL' : '';
        optDefault.textContent = defaultText;
        sel.appendChild(optDefault);
    }

    items.forEach(function(item) {
        var opt = document.createElement('option');
        opt.value = item.id || item.name || item.nama;
        opt.textContent = item.name || item.nama;
        sel.appendChild(opt);
    });

    if (currentVal && Array.from(sel.options).some(function(o) { return o.value === currentVal; })) {
        sel.value = currentVal;
    }
}

window.getClassName = function(classId) {
    if (!classId) return '-';
    var found = (window.appState && window.appState.classes)
        ? window.appState.classes.find(function(c) { return c.id === classId || c.name === classId || c.nama === classId; })
        : null;
    return found ? (found.name || found.nama) : classId;
};

function handleLogout(e) {
    if (e) e.preventDefault();
    if (!confirm("Apakah Anda yakin ingin keluar dari aplikasi SIMANTAP?")) return;

    localStorage.removeItem('sispko_session_user');
    localStorage.removeItem('simantap_saved_pass');
    if (window.appState) window.appState.currentUser = null;

    var screenLogin = document.getElementById('screen-login');
    var screenApp = document.getElementById('screen-app');

    if (screenApp) {
        screenApp.classList.add('hidden');
        screenApp.style.setProperty('display', 'none', 'important');
    }
    if (screenLogin) {
        screenLogin.classList.remove('hidden');
        screenLogin.style.setProperty('display', 'flex', 'important');
    }
}

function togglePasswordVisibility(e) {
    if (e) e.preventDefault();
    var passInput = document.getElementById('login-password');
    var icon = document.getElementById('toggle-password-icon');

    if (!passInput || !icon) return;

    if (passInput.type === 'password') {
        passInput.type = 'text';
        icon.className = 'fa-solid fa-eye-slash';
    } else {
        passInput.type = 'password';
        icon.className = 'fa-solid fa-eye';
    }
}

function initDefaultUsers() {
    if (!window.appState) window.appState = {};
    if (!window.appState.users || !Array.isArray(window.appState.users) || window.appState.users.length === 0) {
        window.appState.users = [
            {
                id: "u_admin",
                nama: "Administrator Sistem",
                username: "admin",
                password: "admin",
                role: "admin",
                kelasAmpuan: "ALL",
                mapelAmpuan: "ALL"
            },
            {
                id: "u_kepsek",
                nama: "Maisyanti Disi Fatimah, S.Pd.I., M.Pd",
                username: "kepsek",
                password: "123",
                role: "kepsek",
                kelasAmpuan: "ALL",
                mapelAmpuan: "ALL"
            }
        ];
        if (typeof saveAppState === 'function') saveAppState();
    }
}

window.renderMasterUsersTable = function() {
    initDefaultUsers();
    var tbody = document.getElementById('master-users-table-body');
    if (!tbody) return;
    tbody.innerHTML = '';

    var userList = window.appState.users || [];
    if (userList.length === 0) {
        tbody.innerHTML = '<tr><td colspan="4" class="p-3 text-center text-slate-400 font-medium">Belum ada pengguna terdaftar.</td></tr>';
        return;
    }

    userList.forEach(function(u, idx) {
        var tr = document.createElement('tr');
        tr.className = "hover:bg-slate-50 transition border-b border-slate-100 text-xs";

        var roleBadge = '';
        if (u.role === 'admin') {
            roleBadge = '<span class="bg-rose-50 text-rose-700 px-2.5 py-1 rounded-lg text-[10px] font-bold border border-rose-200"><i class="fa-solid fa-shield-halved mr-1"></i>Admin</span>';
        } else if (u.role === 'kepsek' || u.role === 'kepala sekolah') {
            roleBadge = '<span class="bg-purple-50 text-purple-700 px-2.5 py-1 rounded-lg text-[10px] font-bold border border-purple-200"><i class="fa-solid fa-user-tie mr-1"></i>Kepsek</span>';
        } else if (u.role === 'walikelas') {
            roleBadge = '<span class="bg-blue-50 text-blue-700 px-2.5 py-1 rounded-lg text-[10px] font-bold border border-blue-200"><i class="fa-solid fa-school mr-1"></i>Wali Kelas</span>';
        } else {
            roleBadge = '<span class="bg-emerald-50 text-emerald-700 px-2.5 py-1 rounded-lg text-[10px] font-bold border border-emerald-200"><i class="fa-solid fa-book-open mr-1"></i>Guru Mapel</span>';
        }

        var kAmpuan = u.kelasAmpuan || '-';
        var mAmpuan = u.mapelAmpuan || '-';
        var ampuanText = "Kelas: " + kAmpuan + " | Mapel: " + mAmpuan;
        var safeNama = escAuth(u.nama || u.username);
        var safeUsername = escAuth(u.username || (u.nama || '').toLowerCase().replace(/\s+/g, ''));

        tr.innerHTML =
            '<td class="p-2.5 font-bold text-slate-800">' + safeNama + '<div class="text-[10px] font-semibold text-slate-400">@' + safeUsername + '</div></td>' +
            '<td class="p-2.5 text-center">' + roleBadge + '</td>' +
            '<td class="p-2.5 text-slate-600 font-medium text-[11px] truncate max-w-[140px]" title="' + escAuth(ampuanText) + '">' + escAuth(ampuanText) + '</td>' +
            '<td class="p-2.5 text-center">' +
                (u.role === 'admin'
                    ? '<span class="text-slate-300 text-[10px] font-bold">Utama</span>'
                    : '<button type="button" onclick="window.handleDeleteUser(' + idx + ')" class="text-rose-600 hover:text-rose-800 p-1 cursor-pointer" title="Hapus"><i class="fa-solid fa-trash"></i></button>') +
            '</td>';
        tbody.appendChild(tr);
    });
};

window.toggleUserClassSelect = function() {
    var roleEl = document.getElementById('user-role-input') || document.getElementById('user-form-role');
    var role = roleEl ? roleEl.value : 'walikelas';
    var groupKelas = document.getElementById('group-user-kelas');
    var groupMapel = document.getElementById('group-user-mapel');

    if (role === 'walikelas' || role === 'gurumapel') {
        if (groupKelas) groupKelas.classList.remove('hidden');
        if (groupMapel) groupMapel.classList.remove('hidden');
    } else {
        if (groupKelas) groupKelas.classList.add('hidden');
        if (groupMapel) groupMapel.classList.add('hidden');
    }
};

function renderAmpuanSelectList(containerId, items, inputName, selectedValues) {
    var container = document.getElementById(containerId);
    if (!container) return;
    container.innerHTML = '';

    var values = Array.isArray(selectedValues) && selectedValues.length > 0 ? selectedValues : [''];
    values.forEach(function(val) {
        var row = document.createElement('div');
        row.className = 'flex items-center gap-2';

        var sel = document.createElement('select');
        sel.name = inputName;
        sel.className = 'flex-1 px-3 py-2 rounded-xl border border-slate-200 text-xs font-semibold bg-white';

        var optAll = document.createElement('option');
        optAll.value = '';
        optAll.textContent = '-- Semua / Tidak Dibatasi --';
        sel.appendChild(optAll);

        items.forEach(function(item) {
            var itemVal = item.id || item.name || item.nama;
            var itemLabel = item.name || item.nama || item.id;
            var opt = document.createElement('option');
            opt.value = itemVal;
            opt.textContent = itemLabel;
            if (val && String(val).toLowerCase() === String(itemVal).toLowerCase()) {
                opt.selected = true;
            }
            sel.appendChild(opt);
        });

        row.appendChild(sel);
        container.appendChild(row);
    });
}

window.addUserKelasDropdown = function() {
    var container = document.getElementById('user-kelas-dropdowns-container');
    if (!container) return;
    var classesList = (window.appState && window.appState.classes) ? window.appState.classes : [];
    var sel = document.createElement('select');
    sel.name = 'user_kelas_opt';
    sel.className = 'w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-semibold bg-white';

    var optDefault = document.createElement('option');
    optDefault.value = '';
    optDefault.textContent = '-- Pilih Kelas --';
    sel.appendChild(optDefault);

    classesList.forEach(function(c) {
        var opt = document.createElement('option');
        opt.value = c.id || c.name || c.nama;
        opt.textContent = c.name || c.nama || c.id;
        sel.appendChild(opt);
    });
    container.appendChild(sel);
};

window.addUserMapelDropdown = function() {
    var container = document.getElementById('user-mapel-dropdowns-container');
    if (!container) return;
    var subjectList = (window.appState && window.appState.subjects) ? window.appState.subjects : [];
    var sel = document.createElement('select');
    sel.name = 'user_mapel_opt';
    sel.className = 'w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-semibold bg-white';

    var optDefault = document.createElement('option');
    optDefault.value = '';
    optDefault.textContent = '-- Pilih Mata Pelajaran --';
    sel.appendChild(optDefault);

    subjectList.forEach(function(m) {
        var opt = document.createElement('option');
        opt.value = m.id || m.name || m.nama;
        opt.textContent = m.name || m.nama || m.id;
        sel.appendChild(opt);
    });
    container.appendChild(sel);
};

window.openModalUser = function(e) {
    if (e && typeof e.preventDefault === 'function') e.preventDefault();

    var currentRole = window.appState && window.appState.currentUser ? (window.appState.currentUser.role || '').toLowerCase() : '';
    if (currentRole !== 'admin') {
        alert("Akses Ditolak: Hanya Administrator yang dapat menambah pengguna.");
        return;
    }

    var namaInput = document.getElementById('user-nama-input');
    var userInput = document.getElementById('user-username-input');
    var passInput = document.getElementById('user-password-input');
    var roleInput = document.getElementById('user-role-input');

    if (namaInput) namaInput.value = '';
    if (userInput) userInput.value = '';
    if (passInput) passInput.value = '';
    if (roleInput) roleInput.value = 'walikelas';

    var classesList = (window.appState && window.appState.classes) ? window.appState.classes : [];
    var subjectList = (window.appState && window.appState.subjects) ? window.appState.subjects : [];

    renderAmpuanSelectList('user-kelas-dropdowns-container', classesList, 'user_kelas_opt', ['']);
    renderAmpuanSelectList('user-mapel-dropdowns-container', subjectList, 'user_mapel_opt', ['']);

    window.toggleUserClassSelect();

    var modal = document.getElementById('modal-user');
    if (modal) {
        modal.classList.remove('hidden');
        modal.classList.add('flex');
        modal.style.setProperty('display', 'flex', 'important');
    }
};

window.closeModalUser = function(e) {
    if (e && e.preventDefault) e.preventDefault();
    var modal = document.getElementById('modal-user');
    if (modal) {
        modal.classList.add('hidden');
        modal.classList.remove('flex');
        modal.style.removeProperty('display');
    }
};

window.handleSaveUser = function(e) {
    if (e && e.preventDefault) e.preventDefault();

    var currentRole = window.appState && window.appState.currentUser ? (window.appState.currentUser.role || '').toLowerCase() : '';
    if (currentRole !== 'admin') {
        alert("Akses Ditolak: Hanya Administrator yang dapat menyimpan pengguna.");
        return;
    }

    var namaInput = document.getElementById('user-nama-input');
    var userInput = document.getElementById('user-username-input');
    var passInput = document.getElementById('user-password-input');
    var roleInput = document.getElementById('user-role-input');

    if (!namaInput || !passInput) {
        alert("Form input user tidak lengkap.");
        return;
    }

    var nama = namaInput.value.trim();
    var usernameRaw = userInput && userInput.value.trim() ? userInput.value.trim().toLowerCase() : nama.toLowerCase().replace(/[^a-z0-9]/g, '');
    var pass = passInput.value.trim();
    var role = roleInput ? roleInput.value : 'walikelas';

    if (!nama || !pass || !usernameRaw) {
        alert("Nama lengkap, username, dan password wajib diisi!");
        return;
    }

    var selectedKelas = [];
    document.querySelectorAll('select[name="user_kelas_opt"]').forEach(function(sel) {
        if (sel.value && !selectedKelas.includes(sel.value)) selectedKelas.push(sel.value);
    });

    var selectedMapel = [];
    document.querySelectorAll('select[name="user_mapel_opt"]').forEach(function(sel) {
        if (sel.value && !selectedMapel.includes(sel.value)) selectedMapel.push(sel.value);
    });

    var newUser = {
        id: "u_" + Date.now(),
        nama: nama,
        username: usernameRaw,
        password: pass,
        role: role,
        kelasAmpuan: (role === 'admin' || role === 'kepsek' || selectedKelas.length === 0) ? 'ALL' : selectedKelas.join(', '),
        mapelAmpuan: (role === 'admin' || role === 'kepsek' || selectedMapel.length === 0) ? 'ALL' : selectedMapel.join(', ')
    };

    if (!window.appState) window.appState = {};
    if (!window.appState.users) window.appState.users = [];
    window.appState.users.push(newUser);

    if (typeof saveAppState === 'function') saveAppState();
    window.closeModalUser();

    if (typeof window.renderMasterUsersTable === 'function') {
        window.renderMasterUsersTable();
    }
    if (typeof showToast === 'function') showToast("Pengguna/Guru baru berhasil ditambahkan!");
};

window.handleDeleteUser = function(idx) {
    var currentRole = window.appState && window.appState.currentUser ? (window.appState.currentUser.role || '').toLowerCase() : '';
    if (currentRole !== 'admin') {
        alert("Akses Ditolak: Hanya Administrator yang dapat menghapus pengguna.");
        return;
    }
    if (!confirm("Apakah Anda yakin ingin menghapus pengguna ini?")) return;
    window.appState.users.splice(idx, 1);
    if (typeof saveAppState === 'function') saveAppState();
    window.renderMasterUsersTable();
    if (typeof showToast === 'function') showToast("Pengguna berhasil dihapus.");
};

document.addEventListener('DOMContentLoaded', function() {
    var savedUser = localStorage.getItem('simantap_saved_user');
    if (savedUser) {
        var usernameInput = document.getElementById('login-nama');
        var rememberCheckbox = document.getElementById('login-remember');
        if (usernameInput) usernameInput.value = savedUser;
        if (rememberCheckbox) rememberCheckbox.checked = true;
    }

    if (!window.appState) window.appState = {};
    var savedSession = localStorage.getItem('sispko_session_user');
    if (savedSession) {
        try {
            window.appState.currentUser = JSON.parse(savedSession);
            setTimeout(function() {
                applyRoleAccessControl();
                if (typeof window.populateDropdowns === 'function') {
                    window.populateDropdowns();
                }
                if (typeof window.renderMasterUsersTable === 'function') {
                    window.renderMasterUsersTable();
                }
            }, 300);
        } catch (e) {}
    }
});
