'use strict';

const FEED = 'https://api.rss2json.com/v1/api.json?rss_url=https://blog.privkey.io/rss/';

const merged = repo => `https://github.com/${repo}/pulls?q=is%3Apr+is%3Amerged+author%3Akwsantiago`;
const DATA = {
    services: [
        { title: "Software Development", desc: "Full-cycle development from design to production. Systems work in Rust, Zig, and C, plus the web and mobile layers on top of it.", features: ["Full-Stack Development", "Security-First Architecture", "Open Source Contributions", "API & Protocol Implementation"], expandedContent: "Building since 2018, from high-throughput systems to the apps in front of them.", useCases: ["Enterprise applications", "Bitcoin & Lightning tooling", "Web & mobile development", "Custom integrations"] },
        { title: "Key Management & Custody", desc: "Self-sovereign key infrastructure with FROST threshold signing, TEE enclave protection, and hidden volumes for plausible deniability.", features: ["FROST Threshold Signatures", "TEE Enclave Security", "Hidden Volumes", "NIP-46 Remote Signing"], expandedContent: "Keep delivers 2-of-3 multisig as a single Taproot signature with FROST, and with distributed key generation no single device, relay, or server holds or sees the full key. It adds TEE enclave protection, NIP-46 remote signing, and hidden volumes in one open-source stack.", useCases: ["Enterprise self-custody setup", "Multi-party signing infrastructure", "AI agent key constraints", "Institutional wallet architecture"] },
        { title: "Lightning Infrastructure", desc: "Lightning Network deployment, node hardening, channel management, and payment routing.", features: ["Node Deployment & Hardening", "Channel Security", "Liquidity Management", "Payment Routing"], expandedContent: "We run Lightning infrastructure in production and help you do the same.", useCases: ["Institutional Lightning nodes", "Payment processing infrastructure", "Cross-border settlement", "Liquidity provisioning"] },
        { title: "Security Auditing", desc: "Audits for Bitcoin infrastructure, key management, Lightning nodes, and custody operations.", features: ["Key Management Audits", "Node Security Assessment", "Penetration Testing", "Compliance Review"], expandedContent: "We audit what matters: keys, signing infrastructure, and custody operations.", useCases: ["Custody infrastructure audits", "Lightning node security review", "Key management assessment", "Pre-deployment security review"] },
        { title: "Nostr Infrastructure", desc: "Relay deployment, NIP implementations, and decentralized identity built on Nostr.", features: ["Relay Deployment (Wisp)", "NIP Implementation", "Blossom Media Storage", "Decentralized Identity"], expandedContent: "Wisp is our Zig relay, built for high throughput on modest hardware and self-hostable in one binary.", useCases: ["Enterprise relay deployment", "Private communication infrastructure", "Decentralized identity systems", "Lightning-integrated Nostr apps"] },
        { title: "Consulting", desc: "Strategic guidance for Bitcoin adoption, self-custody implementation, and sovereign infrastructure planning.", features: ["Self-Custody Strategy", "Infrastructure Architecture", "Regulatory Guidance", "Technology Selection"], expandedContent: "We help you own your infrastructure, from treasury strategy to full-stack deployment.", useCases: ["Bitcoin treasury planning", "Self-custody roadmap", "Infrastructure architecture", "Vendor-free sovereignty"] }
    ],
    highlights: [
        { title: "Open Source First", description: "Trust through transparency. Audit and self-host our core tools." },
        { title: "AI + Policy", description: "AI agents need guardrails. We build signing with policy controls." },
        { title: "Self-Sovereign", description: "Own your data, identity, and money without third-party custody." }
    ],
    ecosystems: [
        {
            name: "Keep Ecosystem",
            description: "Self-custodial key management for Nostr and Bitcoin. An encrypted vault with FROST threshold signing and NIP-46 remote signing, spanning CLI, desktop, mobile, hardware, and cloud enclaves. With distributed key generation, 2-of-3 multisig survives the loss of any one share and the full key is never assembled: any two shares produce one ordinary Taproot signature, smaller than script multisig and indistinguishable from single-sig on chain.",
            url: "https://github.com/privkeyio/keep",
            docs: "https://docs.privkey.io/keep/",
            components: [
                { name: "Keep", role: "Encrypted vault: CLI, desktop app & Nitro Enclave signing", language: "Rust", url: "https://github.com/privkeyio/keep" },
                { name: "Keep Android", role: "FROST mobile signer with NIP-55 and NIP-46", language: "Kotlin", url: "https://github.com/privkeyio/keep-android" },
                { name: "Keep ESP32", role: "Air-gapped ESP32-S3 hardware signer", language: "C", url: "https://github.com/privkeyio/keep-esp32" },
                { name: "Keep StartOS", role: "Always-on FROST co-signer node", language: "TypeScript", url: "https://github.com/start9-community/keep-startos" },
                { name: "Keep Node", role: "Threshold-unlocked appliance running Keep and Vaultwarden", language: "NixOS", url: "https://docs.privkey.io/keep-node/" }
            ]
        }
    ],
    products: {
        "Libraries": [
            { name: "libnostr-c", description: "Portable C library for Nostr with NIP-44 encryption, Lightning zaps, and full relay-side support for embedded systems.", language: "C", url: "https://github.com/privkeyio/libnostr-c" },
            { name: "libnostr-z", description: "Zig library for the Nostr protocol with broad NIP coverage, from events and relays to NIP-46 signing and NWC.", language: "Zig", url: "https://github.com/privkeyio/libnostr-z" }
        ],
        "Apps & Tools": [
            { name: "wisp", description: "Fast, lightweight self-hostable Nostr relay with spider mode that syncs notes from people you follow.", language: "Zig", url: "https://github.com/privkeyio/wisp" },
            { name: "Readstr", description: "Google Reader-style app combining RSS, Nostr long-form, and video feeds, with Nostr sync and a Chrome extension.", language: "TypeScript", url: "https://github.com/privkeyio/readstr" },
            { name: "puck", description: "Nostr Wallet Connect (NIP-47) server so apps like Alby, Amethyst, and Damus can pay from your LNbits wallet.", language: "Zig", url: "https://github.com/privkeyio/puck" },
            { name: "Taproot Assets Gateway", description: "REST proxy that makes Lightning Labs' tapd usable from web apps with CORS and simplified macaroon auth.", language: "Rust", url: "https://github.com/privkeyio/taproot-assets-rest-gateway" },
            { name: "noz", description: "Small, fast Nostr command-line tool for signing, publishing, querying, and decoding NIP-19 entities.", language: "Zig", url: "https://github.com/privkeyio/noz" },
            { name: "bosun", description: "Tracks PR review and triage status across Bitcoin forks.", language: "Python", url: "https://bosun.privkey.io" }
        ]
    },
    contributions: {
        "Bitcoin Infrastructure": [
            { name: "Bitcoin Knots", url: "https://github.com/bitcoinknots/bitcoin/releases", count: 51, summary: "Consensus, mempool policy, P2P, and GUI fixes across six releases", links: [
                { name: "v29.5.1 (5)", url: "https://github.com/bitcoinknots/bitcoin/releases/tag/v29.5.1.knots20260508" },
                { name: "v29.5 (4)", url: "https://github.com/bitcoinknots/bitcoin/releases/tag/v29.5.knots20260508" },
                { name: "v29.4.3 (10)", url: "https://github.com/bitcoinknots/bitcoin/releases/tag/v29.4.3.knots20260508" },
                { name: "v29.4.1 (5)", url: "https://github.com/bitcoinknots/bitcoin/releases/tag/v29.4.1.knots20260508" },
                { name: "v29.4 (14)", url: "https://github.com/bitcoinknots/bitcoin/releases/tag/v29.4.knots20260508" },
                { name: "v29.3 (13)", url: "https://github.com/bitcoinknots/bitcoin/releases/tag/v29.3.knots20260508" }
            ] },
            { name: "Bitcoin Core", url: merged("bitcoin/bitcoin"), count: 3, summary: "External signer fingerprint validation, pruned-node recovery guidance, and RPC console wallet sync", links: [
                { name: "Merged PRs (2)", url: merged("bitcoin/bitcoin") },
                { name: "GUI (1)", url: merged("bitcoin-core/gui") }
            ] },
            { name: "Fulcrum", maintained: true, url: "https://github.com/privkeyio/Fulcrum/releases", summary: "Electrum server releases we maintain, also packaged for StartOS", links: [
                { name: "Releases", url: "https://github.com/privkeyio/Fulcrum/releases" },
                { name: "StartOS package", url: "https://github.com/privkeyio/fulcrum-startos/releases" }
            ] }
        ],
        "Bitcoin Libraries": [
            { name: "Rust Bitcoin", url: merged("rust-bitcoin/rust-bitcoin"), count: 2, summary: "Witness item size limit and relative locktime off-by-one fix" },
            { name: "Rust Miniscript", url: "https://github.com/rust-bitcoin/rust-miniscript/pull/906", summary: "Taptree-native policy compilation" },
            { name: "BDK", url: merged("bitcoindevkit/bdk"), count: 2, summary: "Rustdoc examples and RPC emitter documentation" },
            { name: "DLC Dev Kit", url: merged("bennyhodl/dlcdevkit"), count: 2, summary: "Oracle announcement creation and hardcoded credential removal" },
            { name: "embit", maintained: true, url: "https://github.com/privkeyio/embit/releases", summary: "Python Bitcoin library releases we maintain for our SeedSigner builds" }
        ],
        "Bitcoin Wallets": [
            { name: "Coldcard", url: merged("Coldcard/firmware"), count: 2, summary: "RNG self-test fault handling before VM init and multisig test ordering fix", links: [
                { name: "Merged PRs (2)", url: merged("Coldcard/firmware") },
                { name: "Our builds", url: "https://github.com/privkeyio/cc-firmware/releases" }
            ] },
            { name: "SeedSigner", url: "https://github.com/SeedSigner/seedsigner/pull/1042", summary: "Parse OP_RETURN push opcode in PSBT outputs", links: [
                { name: "Merged PR", url: "https://github.com/SeedSigner/seedsigner/pull/1042" },
                { name: "Our builds", url: "https://github.com/privkeyio/seedsigner/releases" }
            ] },
            { name: "Sparrow", url: "https://github.com/sparrowwallet/sparrow/releases/tag/2.3.1", summary: "Hide amounts, and the base of our Shrike wallet", links: [
                { name: "v2.3.1", url: "https://github.com/sparrowwallet/sparrow/releases/tag/2.3.1" },
                { name: "Shrike", url: "https://shrikewallet.com" }
            ] },
            { name: "Trezor", maintained: true, url: "https://github.com/privkeyio/trezor-firmware/releases", summary: "Firmware releases we maintain" },
            { name: "Zeus", url: "https://github.com/ZeusLN/zeus/pull/3380", summary: "Reload invoice on restart" },
            { name: "Bull Bitcoin", url: "https://github.com/SatoshiPortal/bullbitcoin-mobile/pull/1345", summary: "Hide exchange features for restricted regions" },
            { name: "Cove", url: "https://github.com/bitcoinppl/cove/pull/1296", summary: "Self-signed Electrum certificate pinning for self-hosted servers (co-author)" },
            { name: "Liana", url: "https://github.com/wizardsardine/liana/pull/1902", summary: "User-Agent header support" },
            { name: "Catcard", url: merged("TibaneLabs/catcard"), count: 9, summary: "Clean-room Coldcard firmware: PSBT, descriptor, USB, and PIN-handling hardening" },
            { name: "Canary", url: "https://github.com/schjonhaug/canary/pull/616", summary: "Drop compromised emSign CA root from TLS trust" }
        ],
        "Lightning": [
            { name: "LDK (Rust Lightning)", url: "https://git.rust-bitcoin.org/lightningdevkit/rust-lightning/releases/tag/v0.2.5", count: 3, summary: "Reported security fixes and blinded path fee and CLTV fixes", links: [
                { name: "v0.2.5 security fixes", url: "https://git.rust-bitcoin.org/lightningdevkit/rust-lightning/releases/tag/v0.2.5" },
                { name: "Blinded path fee", url: "https://git.rust-bitcoin.org/lightningdevkit/rust-lightning/pulls/4836" },
                { name: "One-hop CLTV delta", url: "https://git.rust-bitcoin.org/lightningdevkit/rust-lightning/pulls/5126" }
            ] },
            { name: "Core Lightning", url: "https://github.com/ElementsProject/lightning/releases/tag/v26.06.10", count: 5, summary: "Reported security fixes, plus NULL deref, Elements challenge, and bitcoind reaping fixes", links: [
                { name: "v26.06.10 security fixes (2)", url: "https://github.com/ElementsProject/lightning/releases/tag/v26.06.10" },
                { name: "Merged PRs (3)", url: merged("ElementsProject/lightning") },
                { name: "Our builds", url: "https://github.com/privkeyio/lightning/releases" },
                { name: "StartOS package", url: "https://github.com/privkeyio/cln-startos/releases" }
            ] },
            { name: "Lightning BOLTs", url: "https://github.com/lightning/bolts/pull/1278", summary: "Add security policy" },
            { name: "Greenlight", url: "https://github.com/Blockstream/greenlight/pull/612", summary: "Switch to uv package manager" },
            { name: "Lampo", url: merged("vincenzopalazzo/lampo.rs"), count: 3, summary: "Refuse to overwrite a wallet seed, header decoding, and channel reporting" }
        ],
        "Nostr Apps": [
            { name: "Amber", url: "https://github.com/greenart7c3/Amber/pull/255", summary: "Export all accounts" },
            { name: "Sonar", url: merged("hedwig-corp/bitchat-to-sonar"), count: 8, summary: "Hostile-peer hardening for mesh identity, Noise sessions, and desktop secrets" },
            { name: "Routstr Core", url: "https://github.com/Routstr/routstr-core/pull/189", summary: "Fix USD pricing fees" },
            { name: "Routstr Chat", url: "https://github.com/Routstr/routstr-chat/pull/67", summary: "Invoice history and persistence" },
            { name: "Nostr-Feedz", url: "https://github.com/PlebOne/Nostr-Feedz/pull/2", summary: "Chrome browser extension" }
        ],
        "Cryptography & Protocols": [
            { name: "ZF FROST", url: "https://github.com/ZcashFoundation/frost/pull/987", summary: "ZeroizeOnDrop for signing nonces" },
            { name: "Negentropy", url: "https://github.com/hoytech/negentropy/pull/17", summary: "Fix off-by-one heap buffer overflow" }
        ],
        "Developer Tools": [
            { name: "Goose", url: merged("aaif-goose/goose"), count: 2, summary: "Auto-compact on context limit and zero-config GUI providers" },
            { name: "http.zig", url: merged("karlseguin/http.zig"), count: 8, summary: "Use-after-free, shutdown, and websocket read fixes" },
            { name: "websocket.zig", url: merged("karlseguin/websocket.zig"), count: 3, summary: "Connect and TLS handshake timeouts and read-timeout safety" },
            { name: "DTails", url: "https://github.com/DesobedienteTecnologico/dtails/pull/52", summary: "Add Bitcoin Knots support" }
        ]
    },
    team: [
        { image: "assets/images/william_profile.jpg", title: "William K. Santiago", desc: "Founder & CEO", bio: "30+ years in cybersecurity. Pioneered institutional Bitcoin infrastructure starting in 2011. Directed enterprise Bitcoin deployments for large corporations. BS in Management Information Systems, University of South Florida.", linkedIn: "https://linkedin.com/in/wksantiago", twitter: "https://x.com/williamsantiago", github: "https://github.com/wksantiago" },
        { image: "assets/images/kyle_profile.jpg", title: "Kyle W. Santiago", desc: "Founder & CTO", bio: "Open-source systems engineer building in Rust, C, and Zig. Contributor to Bitcoin Core, Bitcoin Knots, Core Lightning, LDK, and BDK, and author of PrivKey's Keep signing stack, Wisp relay, and Nostr protocol libraries. BS & MS in Cybersecurity from the University of South Florida.", linkedIn: "https://linkedin.com/in/kwsantiago", twitter: "https://x.com/kwsantiago", github: "https://github.com/kwsantiago" }
    ]
};

const $ = selector => document.querySelector(selector);
const each = (items, template) => items.map(template).join('');
const link = (url, text, cls = '') => `<a href="${url}" target="_blank" rel="noopener noreferrer"${cls && ` class="${cls}"`}>${text}</a>`;
const list = items => `<ul>${each(items, i => `<li>${i}</li>`)}</ul>`;

// AbortSignal.timeout is missing in older browsers, and its error name differs in Safari.
function deadline(ms) {
    const controller = new AbortController();
    setTimeout(() => controller.abort(), ms);
    return controller.signal;
}

function escapeHtml(str) {
    const div = document.createElement('div');
    div.textContent = str;
    return div.innerHTML;
}

function renderServices() {
    $('#services-list').innerHTML = each(DATA.services, s => `
        <details>
            <summary><h3>${s.title}</h3><p>${s.desc}</p></summary>
            <div class="more">
                <p>${s.expandedContent}</p>
                <div><b>What we do</b>${list(s.features)}</div>
                <div><b>Where it fits</b>${list(s.useCases)}</div>
            </div>
        </details>`);
}

function renderProducts() {
    const item = p => `<li>${link(p.url, `<b>${p.name}</b><small>${p.language}</small><span>${p.role || p.description}</span>`, 'item')}</li>`;
    $('#products').innerHTML = each(DATA.ecosystems, e => `
        <div class="keep">
            <div>
                <h3>${e.name}</h3>
                <p>${e.description}</p>
                <div class="actions">${link(e.docs, 'Read the docs', 'button plain')}${link(e.url, 'Source', 'button plain')}</div>
            </div>
            <ul class="items">${each(e.components, item)}</ul>
        </div>`) + each(Object.entries(DATA.products), ([group, items]) => `
        <div class="group"><h3>${group}</h3><ul class="items">${each(items, item)}</ul></div>`);
}

function renderContributions() {
    const count = c => c.maintained ? 0 : c.count || 1;
    const total = items => items.reduce((n, c) => n + count(c), 0);
    const upstream = Object.values(DATA.contributions).flat().filter(c => !c.maintained);
    $('#contributions-stat').textContent = `${total(upstream)} contributions shipped across ${upstream.length} open-source projects`;
    const note = c => c.maintained ? 'Maintained by us' : c.count ? `${c.count} ${c.links ? 'shipped' : 'PRs'}` : '';
    $('#contributions-list').innerHTML = each(Object.entries(DATA.contributions), ([category, items], i) => `
        <details${i ? '' : ' open'}>
            <summary><h3>${category}</h3><span>${total(items)} shipped</span></summary>
            <ul>${each(items, c => `
                <li>
                    <div>${link(c.url, c.name)}${note(c) && `<small>${note(c)}</small>`}</div>
                    <div><p>${c.summary}</p>${c.links ? `<div class="links">${each(c.links, l => link(l.url, l.name))}</div>` : ''}</div>
                </li>`)}
            </ul>
        </details>`);
}

function renderAbout() {
    $('#highlights').innerHTML = each(DATA.highlights, h => `<div><dt>${h.title}</dt><dd>${h.description}</dd></div>`);
    $('#team').innerHTML = each(DATA.team, t => `
        <article>
            <div class="photo"><img src="${t.image}" alt="${t.title}" width="800" height="800" loading="lazy"></div>
            <h3>${t.title}</h3>
            <p>${t.desc}</p>
            <p>${t.bio}</p>
            <div class="social">${link(t.github, 'GitHub')}${link(t.linkedIn, 'LinkedIn')}${link(t.twitter, 'X')}</div>
        </article>`);
}

// One post slug only, never Ghost's admin, member or RSS pages. Percent escapes must be non-ASCII.
const POST_URL = /^https:\/\/blog\.privkey\.io\/(?!(?:ghost|members|rss)\/)(?:[\w\-\p{L}\p{M}\p{N}]|%[89a-f][\da-f])+\/$/iu;

function safePostUrl(url) {
    // The length cap keeps a huge link from overflowing the regex stack.
    const home = 'https://blog.privkey.io/';
    const ok = typeof url === 'string' && url.length < 3000 && url.startsWith(home) && POST_URL.test(url);
    return ok ? escapeHtml(url) : home;
}

function clip(str, max = 120) {
    const chars = [...str.slice(0, 1000)];
    return chars.length > max ? chars.slice(0, max).join('').trimEnd() + '...' : str;
}

function excerpt(html) {
    if (typeof html !== 'string') return '';
    // Deeply nested markup can freeze the parser, so only the start is read.
    const { body } = new DOMParser().parseFromString(html.slice(0, 5000), 'text/html');
    body.querySelectorAll('style, script').forEach(e => e.remove());
    return clip(body.textContent.trim());
}

function postDate(value) {
    const date = new Date(typeof value === 'string' ? value.replace(' ', 'T') : NaN);
    return isNaN(date) ? '' : date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

async function renderPosts() {
    const posts = $('#posts');
    posts.innerHTML = '<p class="loading">Loading posts...</p>';
    try {
        const { status, items } = await (await fetch(FEED, { signal: deadline(10000) })).json();
        const valid = items.filter(p => typeof p?.title === 'string' && p.title.trim());
        if (status !== 'ok' || !valid.length) throw new Error('feed unavailable');
        posts.innerHTML = each(valid.slice(0, 6), p => link(safePostUrl(p.link), `<time>${postDate(p.pubDate)}</time><h3>${escapeHtml(clip(p.title.trim()))}</h3><p>${escapeHtml(excerpt(p.description))}</p>`, 'post'));
    } catch {
        posts.innerHTML = `<p class="loading">${link('https://blog.privkey.io/', 'Read the posts on our blog')}</p>`;
    }
}

function initSigner() {
    const buttons = [...document.querySelectorAll('.holders button')];
    const messages = [
        'Three keys. Turn any two to sign.',
        'One share is not enough. Turn one more.',
        'Signed. No single device ever held the whole key.',
        'Signed. Two would have been enough.'
    ];
    const toggle = i => {
        const on = buttons[i].getAttribute('aria-pressed') !== 'true';
        buttons[i].setAttribute('aria-pressed', on);
        $(`[data-key="${i}"]`).classList.toggle('turned', on);
        const turned = buttons.filter(b => b.getAttribute('aria-pressed') === 'true').length;
        $('#signer output').textContent = messages[turned];
        document.dispatchEvent(new CustomEvent('signer', { detail: turned >= 2 }));
    };
    buttons.forEach((b, i) => b.addEventListener('click', () => toggle(i)));
    document.querySelectorAll('.key').forEach(k => k.addEventListener('click', () => toggle(+k.dataset.key)));
}

function initContactForm() {
    const form = $('#contact-form'), button = form.querySelector('button'), output = form.querySelector('output');
    const fields = ['name', 'email', 'comments'].map(n => form.elements[n]);
    const say = (text, bad) => { output.textContent = text; output.classList.toggle('bad', !!bad); };
    const lock = on => fields.forEach(f => { f.readOnly = on; });
    let sent = [];

    // Native minlength ignores values set by script, so the trimmed length is checked here.
    button.addEventListener('click', () => fields.forEach(f => {
        f.value = f.value.trim();
        f.setCustomValidity(f.value && f.value.replace(/\p{Cf}/gu, '').length < f.minLength ? `Please enter at least ${f.minLength} characters.` : '');
    }));
    form.addEventListener('input', e => e.target.setCustomValidity(''));
    form.addEventListener('submit', async e => {
        e.preventDefault();
        if (form.elements._gotcha.value) return;
        sent = sent.filter(t => Date.now() - t < 60000);
        if (sent.length >= 3) return say('Too many requests. Please wait a moment.', true);

        const body = new FormData();
        for (const f of fields) body.append(f.name, f.value);
        body.append('Referral', form.elements.referral.value);
        button.disabled = true;
        button.textContent = 'Sending...';
        lock(true);
        say('');
        let wait = 0;
        try {
            const res = await fetch(form.action, { method: 'POST', body, headers: { Accept: 'application/json' }, signal: deadline(20000) });
            if (res.status === 429) {
                wait = Math.min(Math.max(parseInt(res.headers.get('Retry-After'), 10) || 60, 1), 3600);
                say(`Server rate limit reached. Please wait ${wait} seconds.`, true);
            } else if (res.ok) {
                sent.push(Date.now());
                form.reset();
                say('Thank you! Your message has been sent.');
            } else throw new Error(res.status);
        } catch (err) {
            const late = err.name === 'AbortError';
            if (late) sent.push(Date.now());
            say(late ? 'No reply yet. Your message may have been sent, so please email us before sending it again.' : 'Sorry, there was an error. Please try again.', true);
        }
        lock(false);
        button.textContent = 'Send message';
        setTimeout(() => { button.disabled = false; }, wait * 1000);
    });
}

renderServices();
renderProducts();
renderContributions();
renderAbout();
renderPosts();
initSigner();
initContactForm();
const closeMenu = () => $('#nav').hidePopover?.();
$('#nav').addEventListener('click', e => { if (e.target.closest('a')) closeMenu(); });
matchMedia('(min-width: 1000px)').addEventListener('change', closeMenu);
$('#current-year').textContent = new Date().getFullYear();
