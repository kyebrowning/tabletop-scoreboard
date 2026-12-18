const socket = io({ query: { role: 'admin' } });

const gameSelect = document.getElementById('gameSelect');
const gameLabel = document.getElementById('gameLabel');
const formRoot = document.getElementById('formRoot');
const updateBtn = document.getElementById('updateBtn');
const updateStatus = document.getElementById('updateStatus');

let latestPayload = null;
let renderedGame = null;
let pending = {}; // path -> staged value, not yet sent to the server

fetch('/api/games')
    .then((r) => r.json())
    .then((games) => {
        gameSelect.innerHTML = games
            .map((g) => `<option value="${g.id}">${g.label}</option>`)
            .join('');
        if (renderedGame) gameSelect.value = renderedGame;
    });

gameSelect.addEventListener('change', () => {
    const gameId = gameSelect.value;
    if (gameId === renderedGame) return;
    const label = gameSelect.selectedOptions[0] ? gameSelect.selectedOptions[0].textContent : gameId;
    const ok = confirm(`Switch to "${label}"? This resets the current match to a blank state.`);
    if (!ok) {
        gameSelect.value = renderedGame;
        return;
    }
    socket.emit('game:select', { gameId });
});

function setPendingCount() {
    const count = Object.keys(pending).length;
    updateBtn.disabled = count === 0;
    updateBtn.textContent = count > 0 ? `Update (${count} change${count === 1 ? '' : 's'})` : 'Update';
}

function markDirty(path) {
    formRoot.querySelectorAll(`[data-path="${path}"]`).forEach((el) => {
        const row = el.closest('.field');
        if (row) row.classList.add('dirty');
    });
}

function clearDirty() {
    formRoot.querySelectorAll('.field.dirty').forEach((el) => el.classList.remove('dirty'));
}

// Staged edits aren't sent until "Update" is clicked, so the overlay only ever
// sees one complete, coherent state instead of flickering through each field
// as it's edited.
function stageChange(path, value) {
    pending[path] = value;
    setPendingCount();
    updateStatus.textContent = '';
    markDirty(path);
    refreshDependents(path);
}

// Allowed values for an enum right now. Dependent enums (dependsOn/valuesByParent) are
// filtered by the parent field's current value, including a staged, unsent one.
function enumValuesFor(path, def) {
    const depPath = SchemaUtils.dependencyPath(path, def);
    return SchemaUtils.allowedValues(def, depPath ? currentValueFor(depPath) : undefined);
}

// (Re)builds the <option>s of a select, or the <datalist> of a typeahead input.
function populateEnumOptions(el, path, def) {
    const values = enumValuesFor(path, def);
    if (el.tagName === 'SELECT') {
        const previous = el.value;
        el.replaceChildren();
        values.forEach((v) => {
            const opt = document.createElement('option');
            opt.value = v;
            opt.textContent = v === '' ? (def.placeholder || '— Select —') : v;
            el.appendChild(opt);
        });
        if (values.indexOf(previous) !== -1) el.value = previous;
    } else {
        const datalist = document.getElementById(el.getAttribute('list'));
        if (datalist) {
            datalist.replaceChildren();
            values.forEach((v) => {
                if (v === '') return;
                const opt = document.createElement('option');
                opt.value = v;
                datalist.appendChild(opt);
            });
        }
        el.placeholder = values.indexOf('') !== -1 ? (def.placeholder || '— Select —') : '';
    }
}

// When a field changes, re-filter every enum that depends on it. A value the new parent no
// longer allows is cleared and staged as '' (the server would reset it too).
function refreshDependents(parentPath) {
    if (!latestPayload) return;
    formRoot.querySelectorAll('[data-depends-on]').forEach((el) => {
        if (el.dataset.dependsOn !== parentPath) return;
        const path = el.dataset.path;
        const def = SchemaUtils.getFieldDef(latestPayload.schema, path);
        if (!def) return;
        populateEnumOptions(el, path, def);
        const current = currentValueFor(path);
        if (enumValuesFor(path, def).indexOf(current) !== -1) {
            el.value = current == null ? '' : current;
        } else {
            el.value = '';
            el.classList.remove('invalid');
            if (current !== '' && current != null) stageChange(path, '');
        }
    });
}

function currentValueFor(path) {
    if (Object.prototype.hasOwnProperty.call(pending, path)) return pending[path];
    return latestPayload ? SchemaUtils.getAtPath(latestPayload.data, path) : undefined;
}

function setBoolToggleState(button, on) {
    button.dataset.on = String(on);
    button.classList.toggle('on', on);
    button.textContent = on ? button.dataset.onLabel || 'Yes' : button.dataset.offLabel || 'No';
}

function setBoolArrayToggleState(button, on) {
    button.dataset.on = String(on);
    button.classList.toggle('on', on);
}

function buildField(path, def, value) {
    const row = document.createElement('label');
    row.className = 'field';

    const span = document.createElement('span');
    span.className = 'field-label';
    span.textContent = SchemaUtils.fieldLabel(path, def);
    row.appendChild(span);

    if (def.type === 'string') {
        const input = document.createElement('input');
        input.type = 'text';
        input.value = value || '';
        input.dataset.path = path;
        input.addEventListener('change', () => stageChange(path, input.value));
        row.appendChild(input);
    } else if (def.type === 'number') {
        const input = document.createElement('input');
        input.type = 'number';
        input.value = value;
        input.dataset.path = path;
        input.addEventListener('change', () => stageChange(path, Number(input.value)));
        row.appendChild(input);
    } else if (def.type === 'enum' && def.typeahead) {
        const listId = `dl-${path.replace(/\./g, '-')}`;
        const input = document.createElement('input');
        input.type = 'text';
        input.setAttribute('list', listId);
        input.dataset.path = path;
        input.value = value || '';
        const depPath = SchemaUtils.dependencyPath(path, def);
        if (depPath) input.dataset.dependsOn = depPath;
        if (enumValuesFor(path, def).indexOf('') !== -1) input.placeholder = (def.placeholder || '— Select —');
        input.addEventListener('change', () => {
            if (enumValuesFor(path, def).indexOf(input.value) === -1) {
                input.classList.add('invalid');
                return;
            }
            input.classList.remove('invalid');
            stageChange(path, input.value);
        });
        row.appendChild(input);

        const datalist = document.createElement('datalist');
        datalist.id = listId;
        enumValuesFor(path, def).forEach((v) => {
            if (v === '') return;
            const opt = document.createElement('option');
            opt.value = v;
            datalist.appendChild(opt);
        });
        row.appendChild(datalist);
    } else if (def.type === 'enum') {
        const select = document.createElement('select');
        select.dataset.path = path;
        const depPath = SchemaUtils.dependencyPath(path, def);
        if (depPath) select.dataset.dependsOn = depPath;
        enumValuesFor(path, def).forEach((v) => {
            const opt = document.createElement('option');
            opt.value = v;
            opt.textContent = v === '' ? (def.placeholder || '— Select —') : v;
            select.appendChild(opt);
        });
        select.value = value;
        select.addEventListener('change', () => stageChange(path, select.value));
        row.appendChild(select);
    } else if (def.type === 'bool') {
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'bool-toggle';
        button.dataset.path = path;
        button.dataset.onLabel = def.onLabel || 'Yes';
        button.dataset.offLabel = def.offLabel || 'No';
        setBoolToggleState(button, !!value);
        button.addEventListener('click', () => {
            const next = button.dataset.on !== 'true';
            setBoolToggleState(button, next);
            stageChange(path, next);
        });
        row.appendChild(button);
    } else if (/^bool\[\d+\]$/.test(def.type)) {
        const group = document.createElement('span');
        group.className = 'bool-array';
        (value || []).forEach((v, i) => {
            const button = document.createElement('button');
            button.type = 'button';
            button.className = 'bool-toggle bool-array-toggle';
            button.dataset.path = path;
            button.dataset.index = String(i);
            button.textContent = String(i + 1);
            setBoolArrayToggleState(button, !!v);
            button.addEventListener('click', () => {
                const current = (currentValueFor(path) || []).slice();
                const next = button.dataset.on !== 'true';
                current[i] = next;
                setBoolArrayToggleState(button, next);
                stageChange(path, current);
            });
            group.appendChild(button);
        });
        row.appendChild(group);
    }

    return row;
}

function renderFieldTree(container, node, prefix, data) {
    Object.keys(node).forEach((key) => {
        const child = node[key];
        const fullPath = prefix ? `${prefix}.${key}` : key;
        if (child && typeof child.type === 'string') {
            container.appendChild(buildField(fullPath, child, SchemaUtils.getAtPath(data, fullPath)));
        } else {
            const group = document.createElement('fieldset');
            group.className = 'group';
            const legend = document.createElement('legend');
            legend.textContent = SchemaUtils.fieldLabel(fullPath, null);
            group.appendChild(legend);
            renderFieldTree(group, child, fullPath, data);
            container.appendChild(group);
        }
    });
}

function buildSection(title, node, prefix, data) {
    const section = document.createElement('fieldset');
    section.className = 'section';
    const legend = document.createElement('legend');
    legend.textContent = title;
    section.appendChild(legend);
    renderFieldTree(section, node, prefix, data);
    return section;
}

function fullRender(payload) {
    pending = {};
    setPendingCount();
    updateStatus.textContent = '';
    formRoot.innerHTML = '';
    // Games with no shared fields (e.g. Guild Ball) skip the Match section entirely.
    const matchSection = buildSection('Match', payload.schema.sharedFields, 'shared', payload.data);
    if (matchSection.children.length > 1) formRoot.appendChild(matchSection);
    formRoot.appendChild(buildSection('Player 1', payload.schema.playerFields, 'players.p1', payload.data));
    formRoot.appendChild(buildSection('Player 2', payload.schema.playerFields, 'players.p2', payload.data));
}

function refreshValues(payload) {
    // Dependent enums: re-filter their options first, since a parent may have changed remotely.
    formRoot.querySelectorAll('[data-depends-on]').forEach((el) => {
        const def = SchemaUtils.getFieldDef(payload.schema, el.dataset.path);
        if (def) populateEnumOptions(el, el.dataset.path, def);
    });

    formRoot.querySelectorAll('[data-path]').forEach((el) => {
        if (el === document.activeElement) return;
        const path = el.dataset.path;
        if (Object.prototype.hasOwnProperty.call(pending, path)) return; // don't clobber a staged, unsent edit
        const value = SchemaUtils.getAtPath(payload.data, path);
        if (el.type === 'checkbox') {
            const idx = Number(el.dataset.index);
            el.checked = Array.isArray(value) ? !!value[idx] : false;
        } else if (el.tagName === 'BUTTON' && el.classList.contains('bool-array-toggle')) {
            const idx = Number(el.dataset.index);
            setBoolArrayToggleState(el, Array.isArray(value) ? !!value[idx] : false);
        } else if (el.tagName === 'BUTTON' && el.classList.contains('bool-toggle')) {
            setBoolToggleState(el, !!value);
        } else {
            el.value = value == null ? '' : value;
        }
    });
}

updateBtn.addEventListener('click', () => {
    const changes = Object.keys(pending).map((path) => ({ path, value: pending[path] }));
    if (changes.length === 0) return;
    updateBtn.disabled = true;
    updateStatus.textContent = 'Updating…';
    socket.emit('state:updateBatch', { changes }, (response) => {
        if (response && response.ok) {
            pending = {};
            clearDirty();
            setPendingCount();
            updateStatus.textContent = 'Updated';
            setTimeout(() => {
                if (updateStatus.textContent === 'Updated') updateStatus.textContent = '';
            }, 2000);
        } else {
            updateBtn.disabled = false;
            updateStatus.textContent = (response && response.message) || 'Update failed';
        }
    });
});

socket.on('state:sync', (payload) => {
    latestPayload = payload;
    gameLabel.textContent = payload.label;
    if (gameSelect.value !== payload.activeGame) gameSelect.value = payload.activeGame;

    if (payload.activeGame !== renderedGame) {
        renderedGame = payload.activeGame;
        fullRender(payload);
    } else {
        refreshValues(payload);
    }
});

socket.on('state:error', (err) => {
    console.error('state:error', err && err.message);
});
