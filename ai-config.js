// ==========================================================================
// TAHAP 3 AI: KONFIGURASI KONEKSI, TIMEOUT & FALLBACK AMAN - SIMANTAP SLBN 2
// ==========================================================================

(function () {
    var STORAGE_KEY = 'simantap_ai_endpoint';

    var savedEndpoint = '';
    try {
        savedEndpoint = localStorage.getItem(STORAGE_KEY) || '';
    } catch (e) {}

    // Konfigurasi global AI (tanpa menyimpan API key rahasia di sisi klien)
    window.SIMANTAP_AI_CONFIG = Object.assign(
        {
            endpoint: savedEndpoint,
            timeoutMs: 8000,
            fallbackMode: 'local'
        },
        window.SIMANTAP_AI_CONFIG || {}
    );

    window.setSimantapAiEndpoint = function (newUrl) {
        var cleaned = String(newUrl || '').trim();
        if (cleaned && !/^https:\/\/.+/i.test(cleaned)) {
            if (typeof window.showToast === 'function') {
                window.showToast('Endpoint AI harus memakai awalan https://');
            }
            return false;
        }
        window.SIMANTAP_AI_CONFIG.endpoint = cleaned;
        try {
            if (cleaned) localStorage.setItem(STORAGE_KEY, cleaned);
            else localStorage.removeItem(STORAGE_KEY);
        } catch (e) {}

        updateStatusBadge();
        if (typeof window.showToast === 'function') {
            window.showToast(cleaned ? 'Endpoint AI disimpan.' : 'Endpoint AI dikosongkan (mode lokal aktif).');
        }
        return true;
    };

    // Helper fetch ber-timeout agar layar tablet tidak menggantung saat jaringan lambat
    window.callSimantapAi = async function (payload, localFallbackFn) {
        var cfg = window.SIMANTAP_AI_CONFIG || {};
        var endpoint = String(cfg.endpoint || '').trim();
        var timeoutMs = Number(cfg.timeoutMs) || 8000;

        if (!endpoint) {
            return typeof localFallbackFn === 'function' ? localFallbackFn() : null;
        }

        var controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
        var timer = null;

        if (controller) {
            timer = setTimeout(function () {
                controller.abort();
            }, timeoutMs);
        }

        try {
            var res = await fetch(endpoint, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload || {}),
                signal: controller ? controller.signal : undefined
            });
            if (timer) clearTimeout(timer);
            if (!res.ok) throw new Error('HTTP ' + res.status);
            return await res.json();
        } catch (err) {
            if (timer) clearTimeout(timer);
            console.warn('AI fallback ke mode lokal:', err && err.message ? err.message : err);
            return typeof localFallbackFn === 'function' ? localFallbackFn() : null;
        }
    };

    function isAdminUser() {
        var user = (window.appState && window.appState.currentUser) ? window.appState.currentUser : null;
        if (!user) return true;
        return String(user.role || '').trim().toLowerCase() === 'admin';
    }

    function updateStatusBadge() {
        var badge = document.getElementById('simantap-ai-status-badge');
        if (!badge) return;
        var hasEndpoint = Boolean(window.SIMANTAP_AI_CONFIG && window.SIMANTAP_AI_CONFIG.endpoint);
        if (hasEndpoint) {
            badge.textContent = 'Mode: Endpoint Terhubung';
            badge.className = 'px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-800 font-bold text-[10px]';
        } else {
            badge.textContent = 'Mode: Lokal / Cadangan Aman';
            badge.className = 'px-2.5 py-1 rounded-full bg-slate-100 text-slate-700 font-bold text-[10px]';
        }
    }

    function ensureAiConfigPanel() {
        if (!isAdminUser()) {
            var existing = document.getElementById('simpatik-ai-config-panel');
            if (existing) existing.classList.add('hidden');
            return;
        }

        var anchor = document.getElementById('modul-master') || document.getElementById('modul-evaluasi');
        if (!anchor) return;

        var panel = document.getElementById('simpatik-ai-config-panel');
        if (!panel) {
            panel = document.createElement('div');
            panel.id = 'simpatik-ai-config-panel';
            panel.className = 'mt-5 bg-white p-5 rounded-3xl shadow-sm border border-slate-200/80 space-y-3 no-print';
            panel.innerHTML =
                '<div class="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-2.5">' +
                    '<div>' +
                        '<h3 class="font-bold text-xs text-slate-800 uppercase tracking-wider flex items-center gap-2">' +
                            '<i class="fa-solid fa-sliders text-indigo-600"></i> Konfigurasi Koneksi AI (Tahap 3)' +
                        '</h3>' +
                        '<p class="text-[11px] text-slate-500 mt-0.5">Opsional: hubungkan endpoint HTTPS milik Anda. Jika kosong atau gangguan jaringan, otomatis memakai mode lokal.</p>' +
                    '</div>' +
                    '<span id="simantap-ai-status-badge" class="px-2.5 py-1 rounded-full bg-slate-100 text-slate-700 font-bold text-[10px]">Mode: Lokal / Cadangan Aman</span>' +
                '</div>' +
                '<div class="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">' +
                    '<input id="simantap-ai-endpoint-input" type="url" placeholder="https://..." class="flex-1 px-3.5 py-2 rounded-xl border border-slate-200 text-xs font-medium bg-white">' +
                    '<button type="button" id="btn-simpan-ai-endpoint" class="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs cursor-pointer transition">Simpan</button>' +
                    '<button type="button" id="btn-reset-ai-endpoint" class="px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs cursor-pointer transition">Mode Lokal</button>' +
                '</div>';

            anchor.appendChild(panel);

            var inputEl = document.getElementById('simantap-ai-endpoint-input');
            if (inputEl && window.SIMANTAP_AI_CONFIG.endpoint) {
                inputEl.value = window.SIMANTAP_AI_CONFIG.endpoint;
            }

            document.getElementById('btn-simpan-ai-endpoint').addEventListener('click', function () {
                var val = inputEl ? inputEl.value : '';
                window.setSimantapAiEndpoint(val);
            });

            document.getElementById('btn-reset-ai-endpoint').addEventListener('click', function () {
                if (inputEl) inputEl.value = '';
                window.setSimantapAiEndpoint('');
            });
        }

        panel.classList.remove('hidden');
        updateStatusBadge();
    }

    document.addEventListener('DOMContentLoaded', function () {
        setTimeout(ensureAiConfigPanel, 550);
    });
})();
