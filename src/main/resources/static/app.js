/* ============================================================
   PassLens — password analysis, generation, and reuse guard
   Everything runs locally. No password ever leaves this page.
   ============================================================ */

(() => {
    "use strict";

    const HISTORY_KEY = "passlens.reuse-history.v1";
    const MAX_HISTORY = 20;
    const CRACK_RATE = 1e10; // 10 billion guesses per second

    const COMMON_PASSWORDS = new Set([
        "123456", "123456789", "12345678", "1234567", "12345", "1234", "123123",
        "111111", "000000", "654321", "666666", "121212", "112233", "123321",
        "password", "password1", "password123", "passw0rd", "p@ssw0rd", "p@ssword",
        "qwerty", "qwerty123", "qwertyuiop", "1q2w3e4r", "1qaz2wsx", "qazwsx",
        "abc123", "abcd1234", "letmein", "welcome", "welcome1", "admin", "admin123",
        "root", "login", "guest", "master", "shadow", "superman", "batman",
        "monkey", "dragon", "football", "baseball", "iloveyou", "princess",
        "sunshine", "trustno1", "whatever", "freedom", "starwars", "michael",
        "jennifer", "jordan", "hunter", "buster", "soccer", "harley", "ranger",
        "mustang", "killer", "george", "computer", "michelle", "jessica",
        "pepper", "cookie", "chocolate", "flower", "hello", "hello123",
        "secret", "changeme", "default", "temp123", "test123", "user123"
    ]);

    const COMMON_WORDS = [
        "password", "passw0rd", "qwerty", "admin", "welcome", "letmein",
        "iloveyou", "dragon", "monkey", "football", "baseball", "princess",
        "sunshine", "trustno", "whatever", "freedom", "starwars", "superman",
        "batman", "shadow", "master", "login", "secret", "changeme", "computer"
    ];

    const SEQUENCES = [
        "0123456789", "9876543210",
        "abcdefghijklmnopqrstuvwxyz", "zyxwvutsrqponmlkjihgfedcba",
        "qwertyuiop", "poiuytrewq", "asdfghjkl", "lkjhgfdsa",
        "zxcvbnm", "mnbvcxz", "qazwsx", "wsxedc", "edcrfv"
    ];

    const KEYBOARD_RUNS = ["qwer", "wert", "erty", "rtyu", "tyui", "yuio",
        "asdf", "sdfg", "dfgh", "fghj", "ghjk", "hjkl",
        "zxcv", "xcvb", "cvbn", "vbnm", "qaz", "wsx", "edc"];

    const WORDS = [
        "amber", "anchor", "aspen", "atlas", "autumn", "bamboo", "beacon",
        "birch", "bison", "blossom", "breeze", "canyon", "cedar", "cobalt",
        "comet", "copper", "coral", "cosmos", "cricket", "crystal", "dawn",
        "delta", "dune", "ember", "falcon", "fern", "fjord", "forest", "fossil",
        "frost", "galaxy", "garnet", "glacier", "granite", "harbor", "hazel",
        "heron", "horizon", "indigo", "island", "ivory", "jade", "jasmine",
        "juniper", "kestrel", "lagoon", "lantern", "larch", "lunar", "maple",
        "marble", "meadow", "meteor", "mosaic", "moss", "nectar", "nebula",
        "oasis", "ocean", "olive", "onyx", "orbit", "pebble", "pine", "planet",
        "plum", "prism", "quartz", "raven", "reef", "river", "robin", "saffron",
        "sage", "sapphire", "sequoia", "silver", "sparrow", "spruce", "summit",
        "thunder", "timber", "topaz", "tundra", "turtle", "valley", "velvet",
        "violet", "willow", "wolf", "zephyr"
    ];

    const SYMBOLS = "!@#$%^&*()-_=+[]{};:,.?/";
    const LOWER_CHARS = "abcdefghijkmnopqrstuvwxyz";
    const UPPER_CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZ";
    const DIGIT_CHARS = "23456789";

    const els = {
        input: document.getElementById("passwordInput"),
        toggleVisibility: document.getElementById("toggleVisibility"),
        visibilityIcon: document.getElementById("visibilityIcon"),
        clearButton: document.getElementById("clearButton"),
        charCount: document.getElementById("charCount"),
        uniqueCharCount: document.getElementById("uniqueCharCount"),
        scoreRing: document.getElementById("scoreRing"),
        scoreValue: document.getElementById("scoreValue"),
        verdictBadge: document.getElementById("verdictBadge"),
        verdictCopy: document.getElementById("verdictCopy"),
        entropyInline: document.getElementById("entropyInline"),
        strengthMeter: document.getElementById("strengthMeter"),
        crackTime: document.getElementById("crackTime"),
        checksGrid: document.getElementById("checksGrid"),
        checksMet: document.getElementById("checksMet"),
        entropyValue: document.getElementById("entropyValue"),
        poolValue: document.getElementById("poolValue"),
        patternValue: document.getElementById("patternValue"),
        suggestionList: document.getElementById("suggestionList"),
        suggestionCount: document.getElementById("suggestionCount"),
        signalIndicator: document.getElementById("signalIndicator"),
        livePill: document.getElementById("livePill"),
        liveLabel: document.getElementById("liveLabel"),
        reuseGuard: document.getElementById("reuseGuard"),
        reuseMessage: document.getElementById("reuseMessage"),
        reuseStatusDot: document.getElementById("reuseStatusDot"),
        saveFingerprint: document.getElementById("saveFingerprint"),
        clearHistory: document.getElementById("clearHistory"),
        historyCount: document.getElementById("historyCount"),
        generatorGrid: document.getElementById("generatorGrid"),
        regenerateButton: document.getElementById("regenerateButton"),
        strengthAnnouncement: document.getElementById("strengthAnnouncement"),
        toast: document.getElementById("toast")
    };

    const meterSegments = Array.from(els.strengthMeter.querySelectorAll("span"));
    const checkItems = Array.from(els.checksGrid.querySelectorAll(".check"));

    const state = {
        password: "",
        analysis: null,
        history: [],
        reused: false,
        reuseToken: 0,
        generated: [],
        savedThisSession: false,
        justSaved: false
    };

    let announceTimer = 0;
    let toastTimer = 0;

    /* ============================================================
       Analysis
       ============================================================ */

    const STRENGTH_LEVELS = [
        { max: 19, label: "Critical", color: "#ff6b7e", segments: 1, copy: "This password is highly predictable. Start again with a longer, unique phrase." },
        { max: 44, label: "Weak", color: "#ff9568", segments: 2, copy: "Too easy to guess. Add length first, then mix in more character types." },
        { max: 64, label: "Fair", color: "#f6c85f", segments: 3, copy: "Moving in the right direction. A longer phrase and a few more character types will help." },
        { max: 84, label: "Strong", color: "#c9ff6a", segments: 4, copy: "Solid protection for most accounts. A little more length would make it exceptional." },
        { max: 100, label: "Elite", color: "#56e1c0", segments: 5, copy: "Excellent. This is long, varied, and free of obvious patterns. Keep it unique." }
    ];

    function normalizeForDictionary(value) {
        return value
            .toLowerCase()
            .replace(/[4@]/g, "a")
            .replace(/3/g, "e")
            .replace(/[1!|]/g, "l")
            .replace(/0/g, "o")
            .replace(/[5$]/g, "s")
            .replace(/[7+]/g, "t");
    }

    function buildSequenceFragments() {
        const fragments = new Set();
        for (const sequence of SEQUENCES) {
            for (let i = 0; i <= sequence.length - 3; i += 1) {
                fragments.add(sequence.slice(i, i + 3));
            }
        }
        return fragments;
    }

    const SEQUENCE_FRAGMENTS = buildSequenceFragments();

    function findPatterns(password) {
        const lower = password.toLowerCase();
        const normalized = normalizeForDictionary(password);
        const chars = Array.from(password);

        const commonExact = COMMON_PASSWORDS.has(normalized);
        const commonWord = COMMON_WORDS.some((word) => normalized.includes(word));
        const common = commonExact || commonWord;

        let sequence = false;
        for (let i = 0; i <= lower.length - 3; i += 1) {
            if (SEQUENCE_FRAGMENTS.has(lower.slice(i, i + 3))) {
                sequence = true;
                break;
            }
        }

        const keyboard = KEYBOARD_RUNS.some((run) => lower.includes(run));

        let repeated = false;
        let repeatRun = false;
        for (let i = 2; i < chars.length; i += 1) {
            if (chars[i] === chars[i - 1] && chars[i] === chars[i - 2]) {
                repeated = true;
                repeatRun = true;
                break;
            }
        }
        if (!repeated && chars.length >= 4) {
            for (let blockSize = 2; blockSize <= Math.floor(chars.length / 2); blockSize += 1) {
                for (let start = 0; start + blockSize * 2 <= chars.length; start += 1) {
                    const block = chars.slice(start, start + blockSize).join("");
                    if (block.repeat(2) === chars.slice(start, start + blockSize * 2).join("")) {
                        repeated = true;
                        break;
                    }
                }
                if (repeated) break;
            }
        }

        const date = /(?:19|20)\d{2}/.test(password);

        const patternCount = [common, sequence, keyboard, repeated, date].filter(Boolean).length;

        return { common, sequence, keyboard, repeated, repeatRun, date, patternCount };
    }

    function analyzePassword(password) {
        const chars = Array.from(password);
        const length = chars.length;

        if (!length) {
            return {
                empty: true,
                password: "",
                length: 0,
                uniqueCount: 0,
                entropy: 0,
                rawEntropy: 0,
                pool: 0,
                score: 0,
                level: null,
                crackTime: "—",
                checks: {},
                patterns: { common: false, sequence: false, keyboard: false, repeated: false, repeatRun: false, date: false, patternCount: 0 },
                hasLower: false,
                hasUpper: false,
                hasDigit: false,
                hasSymbol: false
            };
        }

        const hasLower = /[a-z]/.test(password);
        const hasUpper = /[A-Z]/.test(password);
        const hasDigit = /[0-9]/.test(password);
        const hasSymbol = /[^A-Za-z0-9\s]/.test(password);
        const hasSpace = /\s/.test(password);
        const hasNonAscii = chars.some((char) => (char.codePointAt(0) || 0) > 127);

        let pool = 0;
        if (hasLower) pool += 26;
        if (hasUpper) pool += 26;
        if (hasDigit) pool += 10;
        if (hasSymbol) pool += 33;
        if (hasSpace) pool += 1;
        if (hasNonAscii) pool += 100;
        pool = Math.max(pool, 1);

        const uniqueCount = new Set(chars).size;
        const patterns = findPatterns(password);
        const rawEntropy = length * Math.log2(pool);

        let penalty = 0;
        if (patterns.common) penalty += 40;
        if (patterns.sequence) penalty += 15;
        if (patterns.keyboard) penalty += 16;
        if (patterns.repeated) penalty += 20;
        if (patterns.date) penalty += 10;

        const entropy = Math.max(0, rawEntropy - penalty);

        let score = Math.min(70, (entropy / 90) * 70);
        let bonus = 0;
        if (length >= 12) bonus += 6;
        if (length >= 16) bonus += 6;
        if (hasLower && hasUpper) bonus += 4;
        if (hasDigit) bonus += 4;
        if (hasSymbol) bonus += 6;
        if (uniqueCount >= Math.min(8, Math.ceil(length * 0.6))) bonus += 4;
        score += bonus;

        if (length < 4) score = Math.min(score, 8);
        else if (length < 8) score = Math.min(score, 40);
        else if (length < 10) score = Math.min(score, 60);
        else if (length < 12) score = Math.min(score, 80);

        if (patterns.common) score = Math.min(score, 28);
        if (patterns.repeatRun && uniqueCount <= 4) score = Math.min(score, 12);
        else if (patterns.repeatRun) score = Math.min(score, 45);
        if (hasDigit && !hasLower && !hasUpper && length < 16) score = Math.min(score, 42);

        score = Math.max(0, Math.min(100, Math.round(score)));

        const level = STRENGTH_LEVELS.find((entry) => score <= entry.max) || STRENGTH_LEVELS[STRENGTH_LEVELS.length - 1];

        const checks = {
            length: length >= 12,
            case: hasLower && hasUpper,
            number: hasDigit,
            symbol: hasSymbol,
            uniqueness: uniqueCount >= Math.min(8, Math.ceil(length * 0.6)) && !patterns.repeatRun,
            sequence: !patterns.sequence && !patterns.keyboard && !patterns.date,
            common: !patterns.common
        };

        return {
            empty: false,
            password,
            length,
            uniqueCount,
            entropy,
            rawEntropy,
            pool,
            score,
            level,
            crackTime: formatCrackTime(entropy),
            checks,
            patterns,
            hasLower,
            hasUpper,
            hasDigit,
            hasSymbol
        };
    }

    function formatCrackTime(entropy) {
        if (!Number.isFinite(entropy) || entropy <= 1) return "Instantly";

        const logYears = ((entropy - 1) * Math.log10(2)) - Math.log10(CRACK_RATE) - Math.log10(31536000);
        if (logYears >= 12) {
            const exponent = Math.floor(logYears);
            return `> 10${toSuperscript(exponent)} years`;
        }

        const seconds = Math.pow(2, entropy - 1) / CRACK_RATE;
        if (seconds < 1) return "Instantly";
        if (seconds < 60) return `${Math.round(seconds)} sec`;
        if (seconds < 3600) return `${formatNumber(seconds / 60)} min`;
        if (seconds < 86400) return `${formatNumber(seconds / 3600)} hr`;
        if (seconds < 31536000) return `${formatNumber(seconds / 86400)} days`;

        const years = seconds / 31536000;
        if (years < 1000) return `${formatNumber(years)} years`;
        if (years < 1e6) return `${formatNumber(years / 1e3)}k years`;
        if (years < 1e9) return `${formatNumber(years / 1e6)}M years`;
        return `${formatNumber(years / 1e9)}B years`;
    }

    function toSuperscript(value) {
        const digits = "⁰¹²³⁴⁵⁶⁷⁸⁹";
        return String(value)
            .split("")
            .map((character) => digits[Number(character)] || character)
            .join("");
    }

    function formatNumber(value) {
        if (value >= 1000) {
            return new Intl.NumberFormat("en-US", { maximumFractionDigits: 0 }).format(value);
        }
        if (value >= 10) return String(Math.round(value));
        if (value >= 1) return String(Math.round(value * 10) / 10);
        return String(Math.round(value * 100) / 100);
    }

    /* ============================================================
       Rendering
       ============================================================ */

    function render(password) {
        const analysis = analyzePassword(password);
        state.password = password;
        state.analysis = analysis;
        state.reused = false;
        state.justSaved = false;
        state.reuseToken += 1;

        document.documentElement.style.setProperty(
            "--score-color",
            analysis.empty ? "#5b675e" : analysis.level.color
        );
        els.scoreRing.style.setProperty("--score", String(analysis.empty ? 0 : analysis.score));
        els.scoreRing.style.setProperty("--score-color", analysis.empty ? "#5b675e" : analysis.level.color);
        els.scoreValue.textContent = String(analysis.empty ? 0 : analysis.score);
        els.verdictBadge.textContent = analysis.empty ? "Awaiting input" : analysis.level.label;
        els.verdictCopy.textContent = analysis.empty
            ? "Enter a password to uncover its strengths and weak spots."
            : analysis.level.copy;

        const activeSegments = analysis.empty ? 0 : analysis.level.segments;
        meterSegments.forEach((segment, index) => {
            segment.classList.toggle("is-on", index < activeSegments);
        });

        els.charCount.textContent = String(analysis.length);
        els.uniqueCharCount.textContent = String(analysis.uniqueCount);
        els.entropyInline.textContent = `${Math.round(analysis.entropy)} bits`;
        els.entropyValue.textContent = String(Math.round(analysis.entropy));
        els.poolValue.textContent = String(analysis.empty ? 0 : poolForDisplay(analysis));
        els.patternValue.textContent = String(analysis.patterns.patternCount);
        els.crackTime.textContent = analysis.empty ? "—" : analysis.crackTime;

        renderChecks(analysis);
        renderSuggestions(analysis, false);
        renderReuseState(analysis);
        updateReuseMessage();

        els.clearButton.disabled = analysis.empty;
        els.livePill.classList.toggle("is-live", !analysis.empty);
        els.liveLabel.textContent = analysis.empty ? "Ready" : "Live";
        els.signalIndicator.textContent = analysis.empty ? "Ready" : "Analyzed";
        els.signalIndicator.classList.toggle("is-active", !analysis.empty);

        scheduleAnnouncement(analysis);

        if (analysis.empty) {
            els.saveFingerprint.disabled = true;
            els.saveFingerprint.textContent = "Save as used";
            if (!state.history.length) {
                els.reuseMessage.textContent = "Save a fingerprint to detect when a password is used again.";
            }
            return;
        }

        if (state.history.length) {
            els.reuseGuard.classList.remove("is-safe", "is-danger");
            els.reuseMessage.textContent = "Checking saved fingerprints…";
            els.saveFingerprint.disabled = true;
        }

        checkReuse(password);
    }

    function poolForDisplay(analysis) {
        if (analysis.empty) return 0;
        let count = 0;
        if (analysis.hasLower) count += 26;
        if (analysis.hasUpper) count += 26;
        if (analysis.hasDigit) count += 10;
        if (analysis.hasSymbol) count += 33;
        return count;
    }

    function renderChecks(analysis) {
        let met = 0;
        for (const item of checkItems) {
            const key = item.dataset.check;
            const passed = Boolean(analysis.checks[key]);
            item.classList.toggle("is-pass", passed);
            item.classList.toggle("is-fail", !analysis.empty && !passed);
            if (passed) met += 1;
        }
        els.checksMet.textContent = `${met} / ${checkItems.length} met`;
    }

    function buildSuggestions(analysis, reused) {
        if (analysis.empty) {
            return [
                "Use at least 12 characters. Length is the strongest defense.",
                "Mix uppercase, lowercase, numbers, and symbols.",
                "Avoid names, dates, keyboard runs, and common words."
            ];
        }

        const suggestions = [];
        const patterns = analysis.patterns;

        if (reused) {
            suggestions.push("This password is already in your saved history. Choose a password you have not used.");
        }

        if (analysis.score >= 80 && !reused && !patterns.common) {
            return [
                "Excellent balance. Store this in a password manager, never in a note.",
                "Use a unique password for every account.",
                "Enable two-factor authentication wherever it is available."
            ];
        }

        if (patterns.common) {
            suggestions.push("It contains a common password or word. Symbol swaps do not make it safe.");
        }
        if (analysis.length < 12) {
            suggestions.push(`Add ${12 - analysis.length} more character${12 - analysis.length === 1 ? "" : "s"}. Length has the biggest impact.`);
        } else if (analysis.length < 16) {
            suggestions.push("Push the length to 16+ characters for a larger safety margin.");
        }
        if (!analysis.hasLower || !analysis.hasUpper) {
            suggestions.push("Mix uppercase and lowercase letters to widen the character pool.");
        }
        if (!analysis.hasDigit) {
            suggestions.push("Add a number to increase the number of possible combinations.");
        }
        if (!analysis.hasSymbol) {
            suggestions.push("Add a symbol such as !, %, or # to make guessing harder.");
        }
        if (patterns.sequence || patterns.keyboard) {
            suggestions.push("Remove sequences and keyboard runs like 1234, abcd, or qwerty.");
        }
        if (patterns.date) {
            suggestions.push("Avoid years and dates — attackers try those early.");
        }
        if (patterns.repeated) {
            suggestions.push("Break up repeated characters or repeated blocks.");
        }
        if (analysis.uniqueCount < Math.min(8, Math.ceil(analysis.length * 0.6))) {
            suggestions.push("Use more varied characters instead of repeating the same ones.");
        }

        if (!suggestions.length) {
            suggestions.push("Excellent balance. Store this in a password manager, never in a note.");
            suggestions.push("Use a unique password for every account.");
            suggestions.push("Enable two-factor authentication wherever it is available.");
        }

        return suggestions.slice(0, 4);
    }

    function renderSuggestions(analysis, reused) {
        const suggestions = buildSuggestions(analysis, reused);
        els.suggestionList.replaceChildren();

        suggestions.forEach((text, index) => {
            const item = document.createElement("li");
            if (analysis.empty === false && analysis.score >= 80 && !reused && index === 0) {
                item.classList.add("is-positive");
            }
            const number = document.createElement("span");
            number.className = "suggestion-index";
            number.textContent = String(index + 1).padStart(2, "0");
            const copy = document.createElement("span");
            copy.textContent = text;
            item.append(number, copy);
            els.suggestionList.append(item);
        });

        els.suggestionCount.textContent = `${suggestions.length} item${suggestions.length === 1 ? "" : "s"}`;
    }

    function renderReuseState(analysis) {
        els.reuseGuard.classList.remove("is-safe", "is-danger");
        els.saveFingerprint.disabled = analysis.empty || state.reused;
        els.saveFingerprint.textContent = state.reused ? "Already saved" : "Save as used";
        els.clearHistory.disabled = state.history.length === 0;
        els.historyCount.textContent = String(state.history.length);
        els.reuseStatusDot.setAttribute("aria-label", state.reused ? "Reused password detected" : "No reuse detected");
    }

    function updateReuseMessage() {
        const analysis = state.analysis;
        if (!analysis || analysis.empty) {
            if (state.history.length) {
                els.reuseMessage.textContent = `${state.history.length} fingerprint${state.history.length === 1 ? "" : "s"} saved. Enter a password to check for reuse.`;
            } else {
                els.reuseMessage.textContent = "Save a fingerprint to detect when a password is used again.";
            }
            els.reuseGuard.classList.remove("is-safe", "is-danger");
            return;
        }

        if (state.reused && state.justSaved) {
            els.reuseGuard.classList.add("is-safe");
            els.reuseMessage.textContent = "Fingerprint saved. This password will now be flagged if you try to reuse it.";
            return;
        }

        if (state.reused) {
            els.reuseGuard.classList.add("is-danger");
            els.reuseMessage.textContent = "Reuse detected. This password matches one of your saved fingerprints. Choose something new.";
            return;
        }

        if (state.history.length) {
            els.reuseGuard.classList.add("is-safe");
            els.reuseMessage.textContent = `No match across ${state.history.length} saved fingerprint${state.history.length === 1 ? "" : "s"}. This password looks new.`;
        } else {
            els.reuseGuard.classList.remove("is-safe", "is-danger");
            els.reuseMessage.textContent = "No saved fingerprints yet. Save this password as used to detect future reuse.";
        }
    }

    function scheduleAnnouncement(analysis) {
        window.clearTimeout(announceTimer);
        announceTimer = window.setTimeout(() => {
            if (analysis.empty) {
                els.strengthAnnouncement.textContent = "";
                return;
            }
            els.strengthAnnouncement.textContent = `Strength: ${analysis.level.label}, ${analysis.score} out of 100. Estimated time to crack: ${analysis.crackTime}.`;
        }, 450);
    }

    /* ============================================================
       Reuse guard — salted SHA-256 fingerprints in localStorage
       ============================================================ */

    function loadHistory() {
        try {
            const raw = window.localStorage.getItem(HISTORY_KEY);
            if (!raw) return [];
            const parsed = JSON.parse(raw);
            if (!Array.isArray(parsed)) return [];
            return parsed
                .filter((entry) => entry && typeof entry.salt === "string" && typeof entry.hash === "string")
                .slice(0, MAX_HISTORY);
        } catch {
            return [];
        }
    }

    function persistHistory() {
        try {
            window.localStorage.setItem(HISTORY_KEY, JSON.stringify(state.history));
            return true;
        } catch {
            return false;
        }
    }

    function randomHex(byteLength = 16) {
        const bytes = new Uint8Array(byteLength);
        if (window.crypto && window.crypto.getRandomValues) {
            window.crypto.getRandomValues(bytes);
        } else {
            for (let i = 0; i < bytes.length; i += 1) {
                bytes[i] = Math.floor(Math.random() * 256);
            }
        }
        return Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");
    }

    function bytesToHex(buffer) {
        return Array.from(new Uint8Array(buffer), (byte) => byte.toString(16).padStart(2, "0")).join("");
    }

    function fallbackHash(value) {
        // Used only when SubtleCrypto is unavailable (e.g. an insecure context).
        let h1 = 0x811c9dc5;
        let h2 = 0x9e3779b9;
        for (let i = 0; i < value.length; i += 1) {
            const code = value.charCodeAt(i);
            h1 ^= code;
            h1 = Math.imul(h1, 0x01000193) >>> 0;
            h2 ^= code + i;
            h2 = Math.imul(h2, 0x85ebca6b) >>> 0;
        }
        return `${h1.toString(16).padStart(8, "0")}${h2.toString(16).padStart(8, "0")}`;
    }

    async function fingerprintPassword(password, salt) {
        const value = `${salt}:${password}`;
        if (window.crypto && window.crypto.subtle && window.TextEncoder) {
            try {
                const encoded = new TextEncoder().encode(value);
                const digest = await window.crypto.subtle.digest("SHA-256", encoded);
                return bytesToHex(digest);
            } catch {
                return fallbackHash(value);
            }
        }
        return fallbackHash(value);
    }

    async function checkReuse(password) {
        if (!password || !state.history.length) {
            state.reused = false;
            renderReuseState(state.analysis);
            updateReuseMessage();
            renderSuggestions(state.analysis, false);
            return;
        }

        const token = ++state.reuseToken;
        const checks = state.history.map(async (entry) => {
            const hash = await fingerprintPassword(password, entry.salt);
            return hash === entry.hash;
        });

        let matches = [];
        try {
            matches = await Promise.all(checks);
        } catch {
            matches = [];
        }

        if (token !== state.reuseToken) return;

        state.reused = matches.some(Boolean);
        renderReuseState(state.analysis);
        updateReuseMessage();
        renderSuggestions(state.analysis, state.reused && !state.justSaved);

        if (state.reused && !state.justSaved && state.analysis && !state.analysis.empty) {
            els.verdictCopy.textContent = "Reuse detected. This password works, but it is not safe to use again.";
        }
    }

    async function saveFingerprint() {
        if (!state.password) return;

        const salt = randomHex(16);
        const hash = await fingerprintPassword(state.password, salt);
        const isDuplicate = state.history.some((entry) => entry.hash === hash && entry.salt === salt);

        if (!isDuplicate) {
            state.history.unshift({
                salt,
                hash,
                createdAt: new Date().toISOString()
            });
            state.history = state.history.slice(0, MAX_HISTORY);
            persistHistory();
        }

        state.savedThisSession = true;
        state.justSaved = true;
        await checkReuse(state.password);
        updateReuseMessage();
        showToast("Fingerprint saved. Future reuse will be flagged.");
    }

    function clearHistory() {
        if (!state.history.length) return;
        state.history = [];
        try {
            window.localStorage.removeItem(HISTORY_KEY);
        } catch {
            // History remains cleared in memory for this session.
        }
        state.reused = false;
        renderReuseState(state.analysis);
        updateReuseMessage();
        renderSuggestions(state.analysis, false);
        showToast("Reuse history cleared.");
    }

    /* ============================================================
       Generator
       ============================================================ */

    function secureRandomInt(min, max) {
        if (max === undefined) {
            max = min;
            min = 0;
        }
        if (!Number.isInteger(min) || !Number.isInteger(max) || max <= min) return min;
        const range = max - min;
        if (window.crypto && window.crypto.getRandomValues) {
            const ceiling = Math.floor(0x100000000 / range) * range;
            const values = new Uint32Array(1);
            let value = 0;
            do {
                window.crypto.getRandomValues(values);
                value = values[0];
            } while (value >= ceiling);
            return min + (value % range);
        }
        return min + Math.floor(Math.random() * range);
    }

    function pick(source) {
        return source[secureRandomInt(source.length)];
    }

    function shuffle(items) {
        for (let i = items.length - 1; i > 0; i -= 1) {
            const j = secureRandomInt(i + 1);
            [items[i], items[j]] = [items[j], items[i]];
        }
        return items;
    }

    function generateRandomPassword(length, includeSymbols = true) {
        const lower = LOWER_CHARS;
        const upper = UPPER_CHARS;
        const digits = DIGIT_CHARS;
        const symbols = SYMBOLS;
        const all = lower + upper + digits + (includeSymbols ? symbols : "");

        const characters = [
            pick(lower),
            pick(upper),
            pick(digits)
        ];
        if (includeSymbols) characters.push(pick(symbols));

        while (characters.length < length) {
            characters.push(pick(all));
        }

        return shuffle(characters).slice(0, length).join("");
    }

    function capitalize(word) {
        return word.charAt(0).toUpperCase() + word.slice(1);
    }

    function generatePassphrase() {
        const chosen = [];
        while (chosen.length < 4) {
            const word = pick(WORDS);
            if (!chosen.includes(word)) chosen.push(word);
        }
        const phrase = `${capitalize(chosen[0])}-${chosen[1]}-${chosen[2]}-${chosen[3]}-${secureRandomInt(10, 90)}${pick("!?%#")}`;
        return phrase;
    }

    function buildGeneratorCard(spec, index) {
        const password = spec.passphrase
            ? generatePassphrase()
            : generateRandomPassword(spec.length, true);
        const analysis = analyzePassword(password);
        state.generated.push(password);

        const card = document.createElement("article");
        card.className = "generator-card";
        card.dataset.tone = spec.tone;
        card.dataset.number = String(index + 1).padStart(2, "0");

        const top = document.createElement("div");
        top.className = "generator-card-top";
        const type = document.createElement("span");
        type.className = "generator-type";
        type.textContent = spec.type;
        const badge = document.createElement("span");
        badge.className = "generator-badge";
        badge.textContent = analysis.level ? analysis.level.label : "Ready";
        top.append(type, badge);

        const generated = document.createElement("div");
        generated.className = "generated-password";
        generated.textContent = password;

        const bottom = document.createElement("div");
        bottom.className = "generator-card-bottom";
        const meta = document.createElement("div");
        meta.className = "generator-meta";
        const length = document.createElement("strong");
        length.textContent = `${password.length} characters`;
        const entropy = document.createElement("span");
        entropy.textContent = `${Math.round(analysis.entropy)} bits of entropy`;
        meta.append(length, entropy);

        const copy = document.createElement("button");
        copy.type = "button";
        copy.className = "copy-button";
        copy.dataset.copyIndex = String(index);
        copy.setAttribute("aria-label", `Copy ${spec.type.toLowerCase()} password`);
        copy.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><use href="#icon-copy"></use></svg><span>Copy</span>';
        bottom.append(meta, copy);

        card.append(top, generated, bottom);
        return card;
    }

    function renderGenerator() {
        state.generated = [];
        els.generatorGrid.replaceChildren();
        const specs = [
            { type: "Balanced", length: 18, tone: "lime" },
            { type: "Fortress", length: 28, tone: "teal" },
            { type: "Passphrase", passphrase: true, tone: "amber" }
        ];
        specs.forEach((spec, index) => {
            els.generatorGrid.append(buildGeneratorCard(spec, index));
        });
    }

    async function copyText(text) {
        try {
            if (navigator.clipboard && window.isSecureContext) {
                await navigator.clipboard.writeText(text);
                return true;
            }
        } catch {
            // Fall through to the legacy approach.
        }

        try {
            const area = document.createElement("textarea");
            area.value = text;
            area.setAttribute("readonly", "");
            area.style.position = "fixed";
            area.style.top = "-1000px";
            area.style.opacity = "0";
            document.body.append(area);
            area.select();
            const copied = document.execCommand("copy");
            area.remove();
            return copied;
        } catch {
            return false;
        }
    }

    /* ============================================================
       UI helpers and event wiring
       ============================================================ */

    function showToast(message, isDanger = false) {
        els.toast.textContent = message;
        els.toast.classList.toggle("is-danger", isDanger);
        els.toast.classList.add("is-visible");
        window.clearTimeout(toastTimer);
        toastTimer = window.setTimeout(() => {
            els.toast.classList.remove("is-visible");
        }, 2600);
    }

    function handleInput() {
        render(els.input.value);
    }

    function setPassword(value) {
        els.input.value = value;
        handleInput();
        els.input.focus({ preventScroll: true });
        const end = els.input.value.length;
        els.input.setSelectionRange(end, end);
    }

    const samples = {
        weak: "summer2024",
        fair: "BlueTiger!7",
        strong: "violet-Harbor-42-Cedar!"
    };

    function initEvents() {
        els.input.addEventListener("input", handleInput);

        els.toggleVisibility.addEventListener("click", () => {
            const isVisible = els.input.type === "text";
            els.input.type = isVisible ? "password" : "text";
            els.toggleVisibility.setAttribute("aria-pressed", String(!isVisible));
            els.toggleVisibility.setAttribute("aria-label", isVisible ? "Show password" : "Hide password");
            els.visibilityIcon.setAttribute("href", isVisible ? "#icon-eye" : "#icon-eye-off");
            els.input.focus({ preventScroll: true });
        });

        els.clearButton.addEventListener("click", () => {
            setPassword("");
            els.input.focus({ preventScroll: true });
        });

        document.querySelectorAll("[data-sample]").forEach((button) => {
            button.addEventListener("click", () => {
                const sample = samples[button.dataset.sample];
                if (sample) setPassword(sample);
            });
        });

        els.saveFingerprint.addEventListener("click", saveFingerprint);
        els.clearHistory.addEventListener("click", clearHistory);
        els.regenerateButton.addEventListener("click", renderGenerator);

        els.generatorGrid.addEventListener("click", async (event) => {
            const button = event.target.closest("[data-copy-index]");
            if (!button) return;
            const index = Number(button.dataset.copyIndex);
            const password = state.generated[index];
            if (!password) return;

            const copied = await copyText(password);
            if (copied) {
                showToast("Generated password copied to clipboard.");
            } else {
                showToast("Copy failed. Select the password manually.", true);
            }
        });
    }

    function init() {
        state.history = loadHistory();
        els.reuseStatusDot.setAttribute("role", "img");
        renderReuseState({ empty: true });
        updateReuseMessage();
        initEvents();
        renderGenerator();
        render("");
    }

    init();
})();
