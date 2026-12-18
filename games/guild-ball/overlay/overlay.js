const socket = io({ query: { role: 'overlay' } });

const GUILD = guildBallGuilds.reduce((map, g) => {
    map[g.name] = { icon: g.icon.trim(), color: g.color };
    return map;
}, {});

// Roster slots in display order. Listed as-is, not grouped by role; empty slots are skipped.
const ROSTER_KEYS = ['captain', 'mascot', 'player1', 'player2', 'player3', 'player4', 'player5'];

// Relative luminance (0 = black, 1 = white) of a #rrggbb color.
function luminance(hex) {
    const [r, g, b] = [1, 3, 5].map((i) => {
        const c = parseInt(hex.slice(i, i + 2), 16) / 255;
        return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
    });
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

// Guild colors lighter than this get dark text/icon instead of white (see .lightBg in overlay.css).
const LIGHT_BG_LUMINANCE = 0.4;

function shrinkToFit(el, startSize) {
    let fontSize = startSize;
    el.style.fontSize = fontSize + 'px';
    let guard = 0;
    while (el.scrollWidth > el.offsetWidth && fontSize > 8 && guard < 100) {
        fontSize *= 0.95;
        el.style.fontSize = fontSize + 'px';
        guard++;
    }
}

function renderRoster(el, player) {
    const roster = player.roster || {};
    el.replaceChildren(
        ...ROSTER_KEYS
            .map((key) => roster[key])
            .filter(Boolean)
            .map((name) => {
                const li = document.createElement('li');
                li.textContent = name;
                return li;
            })
    );
}

function renderPlayer(prefix, fallbackName, player) {
    const nameEl = document.getElementById(prefix + 'Name');
    nameEl.textContent = player.name || fallbackName;
    shrinkToFit(nameEl, 42);

    document.getElementById(prefix + 'VP').textContent = player.vp;
    document.getElementById(prefix + 'Guild').textContent = player.guild;

    // The header (icon, name, VP, guild) sits on the guild's color. Pale colors switch the
    // text and icon to dark so they stay readable.
    const guild = GUILD[player.guild];
    const header = document.getElementById(prefix + 'Header');
    if (guild && guild.color) {
        header.style.setProperty('--guild-color', guild.color);
        header.classList.toggle('lightBg', luminance(guild.color) > LIGHT_BG_LUMINANCE);
    } else {
        header.style.removeProperty('--guild-color');
        header.classList.remove('lightBg');
    }

    // Guild icons are single-color SVGs drawn as a CSS mask (see .guildIcon in overlay.css).
    const iconEl = document.getElementById(prefix + 'Icon');
    const url = guild ? `url(../assets/guild_icons/${guild.icon}.svg)` : 'none';
    iconEl.style.webkitMaskImage = url;
    iconEl.style.maskImage = url;
    // With no mask the element would draw as a solid square, so hide it until a guild is picked.
    iconEl.style.visibility = guild ? 'visible' : 'hidden';

    renderRoster(document.getElementById(prefix + 'Roster'), player);
}

function render(payload) {
    const { data } = payload;
    renderPlayer('p1', 'Player 1', data.players.p1);
    renderPlayer('p2', 'Player 2', data.players.p2);
}

socket.on('state:sync', render);
