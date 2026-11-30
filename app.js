// --- 1. INITIAL DATA & STATE ---
const STORAGE_KEY = 'world_builder_studio_v1';

const CATEGORY_STYLES = {
  Location:  { color: 'bg-emerald-500', ring: 'ring-emerald-400', text: 'text-emerald-400', badge: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20' },
  Character: { color: 'bg-amber-500',   ring: 'ring-amber-400',   text: 'text-amber-400',   badge: 'bg-amber-500/10 text-amber-400 border-amber-500/20' },
  Faction:   { color: 'bg-purple-500',  ring: 'ring-purple-400',  text: 'text-purple-400',  badge: 'bg-purple-500/10 text-purple-400 border-purple-500/20' },
  Item:      { color: 'bg-sky-500',     ring: 'ring-sky-400',     text: 'text-sky-400',     badge: 'bg-sky-500/10 text-sky-400 border-sky-500/20' }
};

const DEFAULT_ENTITIES = [
  {
    id: 'ent-1',
    name: 'Citadel of Oakhaven',
    category: 'Location',
    pinned: true,
    x: 34,
    y: 42,
    notes: 'The ancient stone capital of the western reach. Ruled by [[Archon Vaelen]] and guarded by the [[Iron Vanguard]].\n\nBeneath the keep lies the sealed vault containing the [[Sunstone Relic]].',
    media: []
  },
  {
    id: 'ent-2',
    name: 'Archon Vaelen',
    category: 'Character',
    pinned: true,
    x: 37,
    y: 45,
    notes: 'An aging scholar-king obsessed with restoring the ley-lines around [[Citadel of Oakhaven]]. Secretly distrusts the [[Iron Vanguard]].',
    media: []
  },
  {
    id: 'ent-3',
    name: 'The Iron Vanguard',
    category: 'Faction',
    pinned: true,
    x: 56,
    y: 34,
    notes: 'A disciplined order of spell-breakers patrolling the eastern borderlands.',
    media: []
  },
  {
    id: 'ent-4',
    name: 'Sunstone Relic',
    category: 'Item',
    pinned: false,
    x: 50,
    y: 50,
    notes: 'A fist-sized amber crystal that hums when near planar rifts. Last seen in [[Citadel of Oakhaven]].',
    media: []
  }
];

let state = {
  entities: [],
  selectedId: null,
  searchQuery: '',
  filterCategory: 'all',
  showGrid: true,
  showLabels: true,
  zoom: 1,
  pan: { x: 0, y: 0 },
  isDraggingMap: false,
  dragStart: { x: 0, y: 0 },
  awaitingPinPlacementId: null,
  customMapImage: null, // <-- Track uploaded map data URL
  draggedEntityId: null,
  activeTool: 'select', // 'select' or 'pan'
  isPanning: false,
  panStart: { x: 0, y: 0 }
};

// --- 2. DOM ELEMENTS ---
const els = {
  entityList: document.getElementById('entityList'),
  searchInput: document.getElementById('searchInput'),
  pinsContainer: document.getElementById('pinsContainer'),
  mapCanvas: document.getElementById('mapCanvas'),
  mapViewport: document.getElementById('mapViewport'),
  gridOverlay: document.getElementById('gridOverlay'),
  toggleGridBtn: document.getElementById('toggleGridBtn'),
  toggleLabelsBtn: document.getElementById('toggleLabelsBtn'),
  categoryFilter: document.getElementById('categoryFilter'),
  inspectorDrawer: document.getElementById('inspectorDrawer'),
  closeInspectorBtn: document.getElementById('closeInspectorBtn'),
  editName: document.getElementById('editName'),
  editCategory: document.getElementById('editCategory'),
  editNotes: document.getElementById('editNotes'),
  notesPreview: document.getElementById('notesPreview'),
  tabWrite: document.getElementById('tabWrite'),
  tabPreview: document.getElementById('tabPreview'),
  togglePinBtn: document.getElementById('togglePinBtn'),
  coordsDisplay: document.getElementById('coordsDisplay'),
  deleteEntityBtn: document.getElementById('deleteEntityBtn'),
  newEntityBtn: document.getElementById('newEntityBtn'),
  resetDemoBtn: document.getElementById('resetDemoBtn'),
  saveIndicator: document.getElementById('saveIndicator'),
  toggleSidebarBtn: document.getElementById('toggleSidebarBtn'),
  leftSidebar: document.getElementById('leftSidebar'),
  zoomInBtn: document.getElementById('zoomInBtn'),
  zoomOutBtn: document.getElementById('zoomOutBtn'),
  resetZoomBtn: document.getElementById('resetZoomBtn'),
  zoomLevelText: document.getElementById('zoomLevelText'),
  uploadMapBtn: document.getElementById('uploadMapBtn'),
  mapUploadInput: document.getElementById('mapUploadInput'),
  mapImage: document.getElementById('mapImage'),
  mediaUploadInput: document.getElementById('mediaUploadInput'),
  addMediaBtn: document.getElementById('addMediaBtn'),
  mediaGallery: document.getElementById('mediaGallery'),
  toolSelectBtn: document.getElementById('toolSelectBtn'),
  toolPanBtn: document.getElementById('toolPanBtn')
};

// --- 3. STORAGE & STATE HELPERS ---
function loadState() {
  const saved = localStorage.getItem(STORAGE_KEY);
  if (saved) {
    try {
      const parsed = JSON.parse(saved);
      state.entities = parsed.entities || DEFAULT_ENTITIES;
      state.customMapImage = parsed.customMapImage || null;
    } catch {
      state.entities = structuredClone(DEFAULT_ENTITIES);
    }
  } else {
    state.entities = structuredClone(DEFAULT_ENTITIES);
  }
  renderCustomMapImage();
}

function saveState() {
  const dataToSave = {
    entities: state.entities,
    customMapImage: state.customMapImage
  };
  localStorage.setItem(STORAGE_KEY, JSON.stringify(dataToSave));
  
  els.saveIndicator.classList.remove('opacity-0');
  clearTimeout(window._saveTimer);
  window._saveTimer = setTimeout(() => {
    els.saveIndicator.classList.add('opacity-0');
  }, 1500);
}

function getSelectedEntity() {
  return state.entities.find(e => e.id === state.selectedId) || null;
}

// --- 4. RENDERING FUNCTIONS ---
function renderCustomMapImage() {
  const mapImage = document.getElementById('mapImage');
  const mapPlaceholder = document.getElementById('mapPlaceholder');

  if (state.customMapImage) {
    mapImage.src = state.customMapImage;
    mapImage.classList.remove('hidden');
    mapPlaceholder.classList.add('hidden');

    // Load image in memory to read its natural width and height
    const img = new Image();
    img.onload = function() {
      els.mapCanvas.style.width = `${img.naturalWidth}px`;
      els.mapCanvas.style.height = `${img.naturalHeight}px`;
    };
    img.src = state.customMapImage;
  } else {
    mapImage.src = '';
    mapImage.classList.add('hidden');
    mapPlaceholder.classList.add('hidden');

    // Revert to default size if no map is uploaded
    els.mapCanvas.style.width = '1000px';
    els.mapCanvas.style.height = '650px';
  }
}

function renderSidebar() {
  const categories = ['Location', 'Character', 'Faction', 'Item'];
  const query = state.searchQuery.toLowerCase();

  els.entityList.innerHTML = '';

  categories.forEach(cat => {
    const items = state.entities.filter(e =>
      e.category === cat &&
      (e.name.toLowerCase().includes(query) || e.notes.toLowerCase().includes(query))
    );

    if (items.length === 0 && query) return;

    const section = document.createElement('div');
    const style = CATEGORY_STYLES[cat];

    section.innerHTML = `
      <div class="flex items-center justify-between mb-1.5 px-1">
        <span class="text-xs font-semibold uppercase tracking-wider text-slate-400 flex items-center gap-2">
          <span class="w-2 h-2 rounded-full ${style.color}"></span>
          ${cat}s
        </span>
        <span class="text-xs text-slate-600 font-mono">${items.length}</span>
      </div>
      <div class="space-y-1">
        ${items.length === 0 ? `<div class="text-xs text-slate-600 italic px-2 py-1">No ${cat.toLowerCase()}s</div>` : ''}
        ${items.map(item => `
          <div role="button" tabindex="0" draggable="true" data-id="${item.id}" class="entity-item w-full text-left px-2.5 py-2 rounded-lg text-sm flex items-center justify-between transition ${state.selectedId === item.id ? 'bg-indigo-600/20 text-white border border-indigo-500/40' : 'hover:bg-slate-800/80 text-slate-300 border border-transparent'}">
            <span class="truncate pr-2 pointer-events-none">${escapeHtml(item.name)}</span>
            <span class="pointer-events-none ${item.pinned ? `text-xs ${style.text}` : 'text-xs text-slate-600'}">${item.pinned ? '&#9679;' : '&#9675;'}</span>
          </div>
        `).join('')}
      </div>
    `;
    els.entityList.appendChild(section);
  });

  document.querySelectorAll('.entity-item').forEach(itemEl => {
    itemEl.addEventListener('click', () => selectEntity(itemEl.dataset.id));

    itemEl.addEventListener('dragstart', (e) => {
      state.draggedEntityId = itemEl.dataset.id;
      e.dataTransfer.setData('text/plain', itemEl.dataset.id);
      e.dataTransfer.effectAllowed = 'move';
    });

    itemEl.addEventListener('dragend', () => {
      state.draggedEntityId = null;
      els.mapCanvas.classList.remove('drag-over');
    });
  });
}

// Attach drag start event listeners to sidebar items
document.querySelectorAll('.entity-item').forEach(btn => {
  btn.addEventListener('click', () => selectEntity(btn.dataset.id));

  btn.addEventListener('dragstart', (e) => {
    e.dataTransfer.setData('text/plain', btn.dataset.id);
    e.dataTransfer.effectAllowed = 'move';
  });
});

// --- SIDEBAR TO MAP DRAG & DROP ---
els.mapViewport.addEventListener('dragover', (e) => {
  e.preventDefault(); // Mandatory to allow drop
  e.dataTransfer.dropEffect = 'move';
  els.mapCanvas.classList.add('drag-over');
});

els.mapViewport.addEventListener('dragleave', (e) => {
  if (!els.mapViewport.contains(e.relatedTarget)) {
    els.mapCanvas.classList.remove('drag-over');
  }
});

els.mapViewport.addEventListener('drop', (e) => {
  e.preventDefault();
  els.mapCanvas.classList.remove('drag-over');

  // Use state fallback in case dataTransfer is blocked by file:// protocol
  const entityId = state.draggedEntityId || e.dataTransfer.getData('text/plain');
  state.draggedEntityId = null;

  if (!entityId) return;

  const entity = state.entities.find(item => item.id === entityId);
  if (!entity) return;

  // Calculate drop coordinates relative to the mapCanvas
  const rect = els.mapCanvas.getBoundingClientRect();
  const xPercent = Math.max(2, Math.min(98, ((e.clientX - rect.left) / rect.width) * 100));
  const yPercent = Math.max(2, Math.min(98, ((e.clientY - rect.top) / rect.height) * 100));

  entity.pinned = true;
  entity.x = xPercent;
  entity.y = yPercent;

  // Ensure the pin isn't hidden by an active category filter
  if (state.filterCategory !== 'all' && state.filterCategory !== entity.category) {
    state.filterCategory = 'all';
    els.categoryFilter.value = 'all';
  }

  state.selectedId = entity.id;
  state.awaitingPinPlacementId = null;

  saveState();
  renderAll();
});

function renderMapPins() {
  els.pinsContainer.innerHTML = '';

  const visibleEntities = state.entities.filter(e => {
    if (!e.pinned) return false;
    if (state.filterCategory !== 'all' && e.category !== state.filterCategory) return false;
    return true;
  });

  // Inside renderMapPins(), replace the pinWrapper event handling with this:
  visibleEntities.forEach(entity => {
    const style = CATEGORY_STYLES[entity.category] || CATEGORY_STYLES.Location;
    const isSelected = entity.id === state.selectedId;

    const pinWrapper = document.createElement('div');
    pinWrapper.className = 'pin-wrapper absolute -translate-x-1/2 -translate-y-1/2 z-10';
    pinWrapper.style.left = `${entity.x}%`;
    pinWrapper.style.top = `${entity.y}%`;
    pinWrapper.dataset.id = entity.id;

    pinWrapper.innerHTML = `
      <!-- Hover Tooltip -->
      <div class="pin-tooltip opacity-0 pointer-events-none transition-all duration-150 absolute bottom-full left-1/2 -translate-x-1/2 mb-1 w-48 bg-slate-900/95 border border-slate-700 rounded-lg p-2.5 shadow-xl z-30">
        <div class="flex items-center justify-between gap-1 mb-1">
          <span class="text-[10px] uppercase font-bold px-1.5 py-0.5 rounded border ${style.badge}">${entity.category}</span>
          <span class="text-[10px] font-mono text-slate-500">${Math.round(entity.x)}%, ${Math.round(entity.y)}%</span>
        </div>
        <div class="font-semibold text-xs text-white truncate">${escapeHtml(entity.name)}</div>
        <div class="text-[11px] text-slate-400 line-clamp-2 mt-0.5">${escapeHtml(entity.notes || 'No lore recorded yet.')}</div>
      </div>

      <!-- Pin Marker -->
      <div class="flex flex-col items-center group pointer-events-auto">
        <div class="w-6 h-6 rounded-full ${style.color} border-2 border-slate-950 shadow-lg flex items-center justify-center transition-transform group-hover:scale-125 ${isSelected ? `ring-4 ${style.ring} scale-125` : ''}">
          <div class="w-1.5 h-1.5 rounded-full bg-white"></div>
        </div>
        ${state.showLabels ? `
          <span class="mt-1 px-1.5 py-0.5 rounded bg-slate-950/85 border border-slate-800 text-[11px] font-medium text-slate-200 whitespace-nowrap shadow">
            ${escapeHtml(entity.name)}
          </span>
        ` : ''}
      </div>
    `;

    // Attach drag and click event handlers directly to the pin
    initPinDrag(pinWrapper, entity);

    els.pinsContainer.appendChild(pinWrapper);
  });
}

function initPinDrag(pinElement, entity) {
  let isDragging = false;
  let hasMoved = false;

  function onDragStart(clientX,clientY) {
    isDragging = true;
    hasMoved = false;
    state.selectedId = entity.id; // Select entity on grab
    renderSidebar();
    renderInspector();
  }

 function onDragMove(clientX, clientY) {
  if (!isDragging) return;
  hasMoved = true;

  const rect = els.mapCanvas.getBoundingClientRect();

  // rect.left, rect.top, rect.width, and rect.height already reflect state.zoom
  const xPercent = Math.max(2, Math.min(98, ((clientX - rect.left) / rect.width) * 100));
  const yPercent = Math.max(2, Math.min(98, ((clientY - rect.top) / rect.height) * 100));

  entity.x = xPercent;
  entity.y = yPercent;

  pinElement.style.left = `${xPercent}%`;
  pinElement.style.top = `${yPercent}%`;

  if (state.selectedId === entity.id) {
    els.coordsDisplay.textContent = `Coordinates: X: ${entity.x.toFixed(1)}%, Y: ${entity.y.toFixed(1)}%`;
  }
}

  function onDragEnd() {
    if (isDragging) {
      isDragging = false;
      if (hasMoved) {
        saveState();
        renderMapPins(); // Re-render to update labels and tooltips cleanly
      }
    }
  }

  // Mouse Events
  pinElement.addEventListener('mousedown', (e) => {
    e.stopPropagation();
    onDragStart(e.clientX, e.clientY);

    function mouseMove(moveEvent) {
      onDragMove(moveEvent.clientX, moveEvent.clientY);
    }
    function mouseUp() {
      onDragEnd();
      window.removeEventListener('mousemove', mouseMove);
      window.removeEventListener('mouseup', mouseUp);
    }
    window.addEventListener('mousemove', mouseMove);
    window.addEventListener('mouseup', mouseUp);
  });

  // Touch Events
  pinElement.addEventListener('touchstart', (e) => {
    e.stopPropagation();
    if (e.touches.length !== 1) return;
    const touch = e.touches[0];
    onDragStart(touch.clientX, touch.clientY);

    function touchMove(moveEvent) {
      if (moveEvent.touches.length === 1) {
        onDragMove(moveEvent.touches[0].clientX, moveEvent.touches[0].clientY);
      }
    }
    function touchEnd() {
      onDragEnd();
      window.removeEventListener('touchmove', touchMove);
      window.removeEventListener('touchend', touchEnd);
    }
    window.addEventListener('touchmove', touchMove, { passive: true });
    window.addEventListener('touchend', touchEnd);
  }, { passive: true });

  // Fallback click behavior if tapped without dragging
  pinElement.addEventListener('click', (e) => {
    e.stopPropagation();
    if (!hasMoved) {
      selectEntity(entity.id);
    }
  });
}

function renderInspector() {
  const entity = getSelectedEntity();
  if (!entity) {
    els.inspectorDrawer.classList.add('hidden', 'translate-x-full');
    return;
  }

  els.inspectorDrawer.classList.remove('hidden');
  requestAnimationFrame(() => {
    els.inspectorDrawer.classList.remove('translate-x-full');
  });

  els.editName.value = entity.name;
  els.editCategory.value = entity.category;
  els.editNotes.value = entity.notes;

  renderMediaGallery();

  if (entity.pinned) {
    els.togglePinBtn.textContent = 'Unpin from Map';
    els.coordsDisplay.textContent = `Coordinates: X: ${entity.x.toFixed(1)}%, Y: ${entity.y.toFixed(1)}%`;
    els.coordsDisplay.classList.remove('hidden');
  } else {
    els.togglePinBtn.textContent = state.awaitingPinPlacementId === entity.id ? 'Click Map to Place...' : 'Place Pin on Map';
    els.coordsDisplay.classList.add('hidden');
  }

  renderMarkdownPreview();
}

function renderMarkdownPreview() {
  const raw = els.editNotes.value || '';
  let html = escapeHtml(raw)
    .replace(/\*\*(.*?)\*\*/g, '<strong class="text-white">$1</strong>')
    .replace(/\*(.*?)\*/g, '<em class="text-slate-200">$1</em>')
    .replace(/\n/g, '<br/>');

  html = html.replace(/\[\[(.*?)\]\]/g, (match, targetName) => {
    const found = state.entities.find(e => e.name.toLowerCase() === targetName.trim().toLowerCase());
    if (found) {
      return `<button type="button" data-link-id="${found.id}" class="wiki-link text-indigo-400 hover:text-indigo-300 underline font-medium">${targetName}</button>`;
    }
    return `<span class="text-slate-500 border-b border-dashed border-slate-600" title="Uncreated entry">${targetName}</span>`;
  });

  els.notesPreview.innerHTML = html || '<span class="text-slate-600 italic">Nothing written yet...</span>';

  els.notesPreview.querySelectorAll('.wiki-link').forEach(btn => {
    btn.addEventListener('click', () => selectEntity(btn.dataset.linkId));
  });
}

function renderAll() {
  renderSidebar();
  renderMapPins();
  renderInspector();
}

// --- 5. INTERACTIONS & ACTIONS ---
function selectEntity(id) {
  state.selectedId = id;
  state.awaitingPinPlacementId = null;
  renderAll();
}

function createEntityAt(x = 50, y = 50, pinned = true) {
  const newEnt = {
    id: 'ent-' + Date.now(),
    name: 'Unnamed Landmark',
    category: 'Location',
    pinned,
    x,
    y,
    notes: '',
    media: []
  };
  state.entities.unshift(newEnt);
  saveState();
  selectEntity(newEnt.id);
  els.editName.focus();
  els.editName.select();
}

// Map Click: Drop new pin or place unpinned entity
els.mapCanvas.addEventListener('click', (e) => {
  if (state.wasDragged) return;

  const rect = els.mapCanvas.getBoundingClientRect();
  const xPercent = Math.max(2, Math.min(98, ((e.clientX - rect.left) / rect.width) * 100));
  const yPercent = Math.max(2, Math.min(98, ((e.clientY - rect.top) / rect.height) * 100));

  if (state.awaitingPinPlacementId) {
    const ent = state.entities.find(item => item.id === state.awaitingPinPlacementId);
    if (ent) {
      ent.pinned = true;
      ent.x = xPercent;
      ent.y = yPercent;
      state.awaitingPinPlacementId = null;
      saveState();
      renderAll();
      return;
    }
  }

  createEntityAt(xPercent, yPercent, true);
});

// Event listeners for file uploading
els.uploadMapBtn.addEventListener('click', () => {
  els.mapUploadInput.click();
});

els.mapUploadInput.addEventListener('change', (e) => {
  const file = e.target.files[0];
  if (!file) return;

  const reader = new FileReader();
  reader.onload = function(uploadEvent) {
    state.customMapImage = uploadEvent.target.result; // Base64 data string
    saveState();
    renderCustomMapImage();
  };
  reader.readAsDataURL(file);
});

// Map Pan & Zoom Controls
function updateMapTransform() {
  els.mapCanvas.style.transform = `translate(${state.pan.x}px, ${state.pan.y}px) scale(${state.zoom})`;
  els.zoomLevelText.textContent = `${Math.round(state.zoom * 100)}%`;
}

els.mapViewport.addEventListener('mousedown', (e) => {
  if (e.target.closest('.pin-wrapper') || e.target.closest('button') || e.target.closest('select')) return;
  state.isDraggingMap = true;
  state.wasDragged = false;
  state.dragStart = { x: e.clientX - state.pan.x, y: e.clientY - state.pan.y };
});

window.addEventListener('mousemove', (e) => {
  if (!state.isDraggingMap) return;
  const dx = e.clientX - state.dragStart.x;
  const dy = e.clientY - state.dragStart.y;
  if (Math.abs(dx - state.pan.x) > 3 || Math.abs(dy - state.pan.y) > 3) {
    state.wasDragged = true;
  }
  state.pan = { x: dx, y: dy };
  updateMapTransform();
});

window.addEventListener('mouseup', () => {
  state.isDraggingMap = false;
  setTimeout(() => { state.wasDragged = false; }, 50);
});

els.zoomInBtn.addEventListener('click', () => {
  state.zoom = Math.min(2.2, +(state.zoom + 0.2).toFixed(1));
  updateMapTransform();
});

els.zoomOutBtn.addEventListener('click', () => {
  state.zoom = Math.max(0.6, +(state.zoom - 0.2).toFixed(1));
  updateMapTransform();
});

els.resetZoomBtn.addEventListener('click', () => {
  state.zoom = 1;
  state.pan = { x: 0, y: 0 };
  updateMapTransform();
});

// --- MOUSE WHEEL ZOOM ---
els.mapViewport.addEventListener('wheel', (e) => {
  e.preventDefault(); // Stop the page from scrolling up/down

  const zoomSensitivity = 0.1;
  
  if (e.deltaY < 0) {
    // Scrolling Up -> Zoom In
    state.zoom = Math.min(2.5, +(state.zoom + zoomSensitivity).toFixed(2));
  } else {
    // Scrolling Down -> Zoom Out
    state.zoom = Math.max(0.6, +(state.zoom - zoomSensitivity).toFixed(2));
  }
  
  updateMapTransform();
}, { passive: false }); // passive: false is required to allow e.preventDefault()

// Inspector Live Edits
els.editName.addEventListener('input', (e) => {
  const ent = getSelectedEntity();
  if (!ent) return;
  ent.name = e.target.value || 'Untitled';
  saveState();
  renderSidebar();
  renderMapPins();
});

els.editCategory.addEventListener('change', (e) => {
  const ent = getSelectedEntity();
  if (!ent) return;
  ent.category = e.target.value;
  saveState();
  renderSidebar();
  renderMapPins();
});

els.editNotes.addEventListener('input', (e) => {
  const ent = getSelectedEntity();
  if (!ent) return;
  ent.notes = e.target.value;
  saveState();
  renderMarkdownPreview();
});

els.togglePinBtn.addEventListener('click', () => {
  const ent = getSelectedEntity();
  if (!ent) return;
  if (ent.pinned) {
    ent.pinned = false;
    saveState();
    renderAll();
  } else {
    state.awaitingPinPlacementId = ent.id;
    renderInspector();
  }
});

els.deleteEntityBtn.addEventListener('click', () => {
  if (!state.selectedId) return;
  state.entities = state.entities.filter(e => e.id !== state.selectedId);
  state.selectedId = null;
  saveState();
  renderAll();
});

els.closeInspectorBtn.addEventListener('click', () => {
  state.selectedId = null;
  renderAll();
});

// Markdown Write / Preview Tabs
els.tabWrite.addEventListener('click', () => {
  els.editNotes.classList.remove('hidden');
  els.notesPreview.classList.add('hidden');
  els.tabWrite.classList.add('bg-slate-800', 'text-white');
  els.tabWrite.classList.remove('text-slate-400');
  els.tabPreview.classList.remove('bg-slate-800', 'text-white');
  els.tabPreview.classList.add('text-slate-400');
});

els.tabPreview.addEventListener('click', () => {
  renderMarkdownPreview();
  els.editNotes.classList.add('hidden');
  els.notesPreview.classList.remove('hidden');
  els.tabPreview.classList.add('bg-slate-800', 'text-white');
  els.tabPreview.classList.remove('text-slate-400');
  els.tabWrite.classList.remove('bg-slate-800', 'text-white');
  els.tabWrite.classList.add('text-slate-400');
});

// Toolbar & Sidebar Controls
els.searchInput.addEventListener('input', (e) => {
  state.searchQuery = e.target.value;
  renderSidebar();
});

els.categoryFilter.addEventListener('change', (e) => {
  state.filterCategory = e.target.value;
  renderMapPins();
});

els.toggleGridBtn.addEventListener('click', () => {
  state.showGrid = !state.showGrid;
  els.gridOverlay.classList.toggle('hidden', !state.showGrid);
  els.toggleGridBtn.textContent = `Grid: ${state.showGrid ? 'ON' : 'OFF'}`;
});

els.toggleLabelsBtn.addEventListener('click', () => {
  state.showLabels = !state.showLabels;
  els.toggleLabelsBtn.textContent = `Labels: ${state.showLabels ? 'ON' : 'OFF'}`;
  renderMapPins();
});

els.toggleSidebarBtn.addEventListener('click', () => {
  if (window.innerWidth >= 1024) {
    els.leftSidebar.classList.toggle('hidden');
  } else {
    els.leftSidebar.classList.toggle('mobile-open');
  }
});

// Close sidebar button inside mobile portrait view if clicked
const closeSidebarBtn = document.getElementById('closeSidebarBtn');
if (closeSidebarBtn) {
  closeSidebarBtn.addEventListener('click', () => {
    els.leftSidebar.classList.remove('mobile-open');
  });
}

els.newEntityBtn.addEventListener('click', () => {
  createEntityAt(50, 50, false);
});

els.resetDemoBtn.addEventListener('click', () => {
  localStorage.removeItem(STORAGE_KEY);
  state.selectedId = null;
  loadState();
  renderAll();
});

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

// --- TOUCH & MOUSE PAN & ZOOM HANDLING ---

let touchStartDist = null;

// Helper to calculate distance between two touch points (for pinch-to-zoom)
function getTouchDistance(touches) {
  const dx = touches[0].clientX - touches[1].clientX;
  const dy = touches[0].clientY - touches[1].clientY;
  return Math.sqrt(dx * dx + dy * dy);
}

// 1. Unified Start (Mouse Down or Touch Start)
els.mapViewport.addEventListener('mousedown', startPan);
els.mapViewport.addEventListener('touchstart', (e) => {
  if (e.target.closest('.pin-wrapper') || e.target.closest('button') || e.target.closest('select')) return;
  
  if (e.touches.length === 1) {
    // Single finger pan
    state.isDraggingMap = true;
    state.wasDragged = false;
    state.dragStart = { x: e.touches[0].clientX - state.pan.x, y: e.touches[0].clientY - state.pan.y };
  } else if (e.touches.length === 2) {
    // Two finger pinch-to-zoom start
    state.isDraggingMap = false;
    touchStartDist = getTouchDistance(e.touches);
  }
}, { passive: true });

// 2. Unified Move (Mouse Move or Touch Move)
window.addEventListener('mousemove', handleMove);
window.addEventListener('touchmove', (e) => {
  if (e.touches.length === 1 && state.isDraggingMap) {
    const dx = e.touches[0].clientX - state.dragStart.x;
    const dy = e.touches[0].clientY - state.dragStart.y;
    if (Math.abs(dx - state.pan.x) > 3 || Math.abs(dy - state.pan.y) > 3) {
      state.wasDragged = true;
    }
    state.pan = { x: dx, y: dy };
    updateMapTransform();
  } else if (e.touches.length === 2 && touchStartDist) {
    // Handle pinch-to-zoom scaling
    const currentDist = getTouchDistance(e.touches);
    const scaleFactor = currentDist / touchStartDist;
    state.zoom = Math.max(0.6, Math.min(2.5, +(state.zoom * (scaleFactor > 1 ? 1.02 : 0.98)).toFixed(2)));
    touchStartDist = currentDist;
    updateMapTransform();
  }
}, { passive: true });

// 3. Unified End (Mouse Up or Touch End)
window.addEventListener('mouseup', endPan);
window.addEventListener('touchend', (e) => {
  if (e.touches.length < 2) touchStartDist = null;
  if (e.touches.length === 0) {
    state.isDraggingMap = false;
    setTimeout(() => { state.wasDragged = false; }, 50);
  }
});

// --- MEDIA GALLERY LOGIC ---

els.addMediaBtn.addEventListener('click', () => {
  els.mediaUploadInput.click();
});

els.mediaUploadInput.addEventListener('change', (e) => {
  const files = e.target.files;
  if (!files || files.length === 0) return;

  const entity = getSelectedEntity();
  if (!entity) return;

  if (!entity.media) entity.media = [];

  // Loop through uploaded files and convert to base64
  Array.from(files).forEach(file => {
    const reader = new FileReader();
    reader.onload = function(uploadEvent) {
      entity.media.push({
        id: 'media-' + Math.random().toString(36).substring(2, 9),
        name: file.name,
        url: uploadEvent.target.result
      });
      saveState();
      renderMediaGallery();
    };
    reader.readAsDataURL(file);
  });

  // Reset input so the same file can be selected again if needed
  els.mediaUploadInput.value = '';
});

function renderMediaGallery() {
  const entity = getSelectedEntity();
  if (!entity || !entity.media || entity.media.length === 0) {
    els.mediaGallery.innerHTML = '<span class="col-span-3 text-center text-xs text-slate-600 italic py-2">No media files attached</span>';
    return;
  }

  els.mediaGallery.innerHTML = entity.media.map(item => `
    <div class="relative group aspect-square bg-slate-900 border border-slate-800 rounded-lg overflow-hidden flex items-center justify-center">
      <img src="${item.url}" alt="${escapeHtml(item.name)}" class="w-full h-full object-cover" />
      <div class="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-1.5 p-1">
        <a href="${item.url}" target="_blank" title="View Full" class="p-1 rounded bg-slate-800 hover:bg-slate-700 text-white text-xs">
          <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"/><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z"/></svg>
        </a>
        <button type="button" data-media-id="${item.id}" class="delete-media-btn p-1 rounded bg-rose-600/80 hover:bg-rose-600 text-white text-xs" title="Delete">
          <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"/></svg>
        </button>
      </div>
    </div>
  `).join('');

  // Attach delete handlers for each media thumbnail
  els.mediaGallery.querySelectorAll('.delete-media-btn').forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      const mediaId = btn.dataset.mediaId;
      entity.media = entity.media.filter(m => m.id !== mediaId);
      saveState();
      renderMediaGallery();
    });
  });
}

// --- TOOL SWITCHING ---

function setActiveTool(tool) {
  state.activeTool = tool;

  if (tool === 'select') {
    if (els.toolSelectBtn) els.toolSelectBtn.className = 'p-2 rounded-lg bg-indigo-600 text-white hover:bg-indigo-500 transition flex items-center justify-center';
    if (els.toolPanBtn) els.toolPanBtn.className = 'p-2 rounded-lg bg-slate-800 text-slate-400 hover:bg-slate-700 hover:text-white transition flex items-center justify-center';
    if (els.mapViewport) els.mapViewport.classList.remove('pan-mode');
  } else {
    if (els.toolPanBtn) els.toolPanBtn.className = 'p-2 rounded-lg bg-indigo-600 text-white hover:bg-indigo-500 transition flex items-center justify-center';
    if (els.toolSelectBtn) els.toolSelectBtn.className = 'p-2 rounded-lg bg-slate-800 text-slate-400 hover:bg-slate-700 hover:text-white transition flex items-center justify-center';
    if (els.mapViewport) els.mapViewport.classList.add('pan-mode');
  }
}

if (els.toolSelectBtn) {
  els.toolSelectBtn.addEventListener('click', () => setActiveTool('select'));
}
if (els.toolPanBtn) {
  els.toolPanBtn.addEventListener('click', () => setActiveTool('pan'));
}

// --- PAN TOOL MOUSE DRAG HANDLERS ---

els.mapViewport.addEventListener('mousedown', (e) => {
  if (state.activeTool !== 'pan') return;
  // Ignore if clicking scrollbars or controls
  if (e.target !== els.mapViewport && e.target !== els.mapCanvas && !e.target.closest('#gridOverlay')) return;

  state.isPanning = true;
  state.panStart = { x: e.clientX, y: e.clientY };
});

window.addEventListener('mousemove', (e) => {
  if (!state.isPanning || state.activeTool !== 'pan') return;

  const dx = e.clientX - state.panStart.x;
  const dy = e.clientY - state.panStart.y;

  els.mapViewport.scrollLeft -= dx;
  els.mapViewport.scrollTop -= dy;

  state.panStart = { x: e.clientX, y: e.clientY };
});

window.addEventListener('mouseup', () => {
  state.isPanning = false;
});

// --- 6. BOOTSTRAP ---
loadState();
renderAll();