// ==========================================================================
// CONFIGURATIONS & HYBRID STORAGE CONNECTOR - SIMPATIK SLBN 2 PELAIHARI
// ==========================================================================

window.escapeHtml = function(str) {
    if (str === null || str === undefined) return '';
    return String(str)
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#039;");
};

window.sanitizeUrl = function(url) {
    if (!url || typeof url !== 'string') return '';
    var trimmed = url.trim();
    if (
        trimmed.startsWith('https://') ||
        trimmed.startsWith('http://') ||
        trimmed.startsWith('data:application/pdf;base64,')
    ) {
        return trimmed;
    }
    return '';
};

// 1. Inisialisasi State Aplikasi Global
window.appState = {
    currentUser: null,
    users: [
        { id: 'admin-default', nama: 'Administrator SLBN 2', username: 'admin', password: 'admin', role: 'admin', kelasAmpuan: 'ALL', mapelAmpuan: 'ALL' },
        { id: 'u_kepsek_default', nama: 'Maisyanti Disi Fatimah, S.Pd.I., M.Pd', username: 'kepsek', password: '123', role: 'kepsek', kelasAmpuan: 'ALL', mapelAmpuan: 'ALL' }
    ],
    classes: [],
    subjects: [],
    students: [],
    journals: [],
    presensi: [],
    presensiRecords: {},
    evaluations: [],
    jadwalMaster: [],
    notifications: [],
    ketunaanList: [
        "Tuna Netra", "Tuna Rungu", "Tuna Grahita", "Tuna Grahita Sedang",
        "Tuna Daksa", "Autis", "Down Syndrome", "Hiperaktif", "Kesulitan Belajar"
    ]
};

// 2. Konfigurasi SDK Firebase Realtime Database
const firebaseConfig = {
  apiKey: "AIzaSyDo7HJQTNgH2OyOjVetYajtR-gIdsWwj_0",
  authDomain: "sispko-sekolah.firebaseapp.com",
  databaseURL: "https://sispko-sekolah-default-rtdb.asia-southeast1.firebasedatabase.app",
  projectId: "sispko-sekolah",
  storageBucket: "sispko-sekolah.firebasestorage.app",
  messagingSenderId: "280921949204",
  appId: "1:280921949204:web:94781a66e1d16f72911301",
  measurementId: "G-NHZLZGTSD0"
};

if (typeof firebase !== 'undefined' && !firebase.apps.length) {
    firebase.initializeApp(firebaseConfig);
}

// ==========================================================================
// 3. FUNGSI PENANGANAN SESI LOGIN & MEMUNCULKAN DASHBOARD
// ==========================================================================
window.checkUserSession = function() {
    var loginSection = document.getElementById('screen-login') || document.getElementById('loginSection');
    var mainDashboard = document.getElementById('screen-app') || document.getElementById('mainDashboard');

    var nameElem = document.getElementById('user-display-name');
    var roleElem = document.getElementById('user-display-role');

    if (window.appState && window.appState.currentUser) {
        if (loginSection) {
            loginSection.style.display = 'none';
            loginSection.classList.add('hidden');
        }

        if (mainDashboard) {
            mainDashboard.style.display = 'flex';
            mainDashboard.classList.remove('hidden');
        }

        if (nameElem) nameElem.textContent = window.appState.currentUser.nama || window.appState.currentUser.username;
        if (roleElem) roleElem.textContent = (window.appState.currentUser.role || 'ADMIN').toUpperCase();

        if (typeof window.switchTab === 'function') {
            window.switchTab(null, window.currentActiveTab || 'presensi');
        }
    } else {
        if (loginSection) {
            loginSection.style.display = 'flex';
            loginSection.classList.remove('hidden');
        }
        if (mainDashboard) {
            mainDashboard.style.display = 'none';
            mainDashboard.classList.add('hidden');
        }
    }
};

// ==========================================================================
// 4. FUNGSI SIMPAN DATA LOKAL & FIREBASE (HYBRID STORAGE)
// ==========================================================================
function updateLocalBackup() {
    try {
        localStorage.setItem('simpatik_backup_state', JSON.stringify(window.appState));
    } catch (e) {
        console.error("Gagal backup lokal:", e);
    }
}

window.saveAppState = function() {
    updateLocalBackup();
    if (typeof firebase === 'undefined' || !firebase.apps.length) return;

    var dataToSave = {
        users: window.appState.users || [],
        classes: window.appState.classes || [],
        subjects: window.appState.subjects || [],
        students: window.appState.students || [],
        journals: window.appState.journals || [],
        presensi: window.appState.presensi || [],
        presensiRecords: window.appState.presensiRecords || {},
        evaluations: window.appState.evaluations || [],
        jadwalMaster: window.appState.jadwalMaster || [],
        notifications: window.appState.notifications || [],
        ketunaanList: window.appState.ketunaanList || []
    };

    firebase.database().ref('simpatik_data').set(dataToSave).catch(function(err) {
        console.warn("Gagal sinkronisasi ke Firebase, menggunakan Local Backup:", err);
    });
};

window.savePresensiData = function() {
    updateLocalBackup();
    if (typeof firebase !== 'undefined' && firebase.apps.length) {
        firebase.database().ref('simpatik_data/presensiRecords').set(window.appState.presensiRecords || {});
    }
};

window.saveJournalsData = function() {
    updateLocalBackup();
    if (typeof firebase !== 'undefined' && firebase.apps.length) {
        firebase.database().ref('simpatik_data/journals').set(window.appState.journals || []);
    }
};

// ==========================================================================
// 5. FUNGSI MUAT DATA SAAT REFRESH
// ==========================================================================
window.loadAppState = function(callback) {
    var savedSession = localStorage.getItem('sispko_session_user');
    if (savedSession) {
        try { window.appState.currentUser = JSON.parse(savedSession); } catch (e) {}
    }

    var localBackup = localStorage.getItem('simpatik_backup_state');
    if (localBackup) {
        try {
            var parsedLocal = JSON.parse(localBackup);
            if (parsedLocal.students) window.appState.students = parsedLocal.students;
            if (parsedLocal.classes) window.appState.classes = parsedLocal.classes;
            if (parsedLocal.subjects) window.appState.subjects = parsedLocal.subjects;
            if (parsedLocal.users && parsedLocal.users.length > 0) window.appState.users = parsedLocal.users;
            if (parsedLocal.journals) window.appState.journals = parsedLocal.journals;
            if (parsedLocal.presensi) window.appState.presensi = parsedLocal.presensi;
            if (parsedLocal.presensiRecords) window.appState.presensiRecords = parsedLocal.presensiRecords;
            if (parsedLocal.evaluations) window.appState.evaluations = parsedLocal.evaluations;
            if (parsedLocal.jadwalMaster) window.appState.jadwalMaster = parsedLocal.jadwalMaster;
            if (parsedLocal.notifications) window.appState.notifications = parsedLocal.notifications;
            if (parsedLocal.ketunaanList) window.appState.ketunaanList = parsedLocal.ketunaanList;
        } catch (e) {}
    }

    if (typeof firebase === 'undefined' || !firebase.apps.length) {
        triggerUIRender();
        if (callback) callback();
        return;
    }

    firebase.database().ref('simpatik_data').once('value')
        .then(function(snapshot) {
            var data = snapshot.val();
            if (data) {
                window.appState.students = data.students || [];
                window.appState.journals = data.journals || [];
                window.appState.classes = data.classes || [];
                window.appState.subjects = data.subjects || [];
                window.appState.users = (data.users && data.users.length > 0) ? data.users : window.appState.users;
                window.appState.presensi = data.presensi || [];
                window.appState.presensiRecords = data.presensiRecords || {};
                window.appState.evaluations = data.evaluations || [];
                window.appState.jadwalMaster = data.jadwalMaster || window.appState.jadwalMaster || [];
                window.appState.notifications = data.notifications || window.appState.notifications || [];
                window.appState.ketunaanList = data.ketunaanList || window.appState.ketunaanList;

                updateLocalBackup();
            } else {
                window.saveAppState();
            }

            triggerUIRender();
            if (callback) callback();
        })
        .catch(function(err) {
            console.warn("Gagal memuat dari Firebase, menggunakan Local Backup:", err);
            triggerUIRender();
            if (callback) callback();
        });
};

function triggerUIRender() {
    window.checkUserSession();
    if (typeof renderAllMasterData === 'function') renderAllMasterData();
    if (typeof renderJurnalList === 'function') renderJurnalList();
    if (typeof renderPresensiForm === 'function') renderPresensiForm();
    if (typeof renderNotificationsUI === 'function') renderNotificationsUI();
}

document.addEventListener('DOMContentLoaded', function() {
    window.loadAppState();
});
