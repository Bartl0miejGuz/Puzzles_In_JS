//ustawienia mapy
const map = L.map('map').setView([51.505, -0.09], 13);
const streetTiles = L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
  maxZoom: 19,
  attribution: '&copy; OpenStreetMap'
});
const satTiles = L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}', {
  maxZoom: 19,
  attribution: 'Esri / Maxar / Earthstar Geographics'
});
satTiles.addTo(map);
L.control.layers({
  'Satelita': satTiles,
  'Mapa (ulice)': streetTiles
}).addTo(map);


// geolokalizacja
function requestLocation(onSuccess) {
  if (!navigator.geolocation) {
    alert('Twoja przeglądarka nie wspiera geolokalizacji.');
    return;
  }
  navigator.geolocation.getCurrentPosition(
    pos => onSuccess(pos.coords),
    err => alert('Nie udało się pobrać lokalizacji: ' + err.message),
    { enableHighAccuracy: true, timeout: 10000 }
  );
}

document.getElementById('btnLocate').addEventListener('click', () => {
  requestLocation(coords => {
    const latlng = [coords.latitude, coords.longitude];
    map.setView(latlng, 14);
    L.circleMarker(latlng, { radius: 8, color: 'red' })
      .addTo(map)
      .bindPopup('Twoja lokalizacja')
      .openPopup();
  });
});


//zrzut mapki
const rasterImg = document.getElementById('rasterMap');

document.getElementById('btnCapture').addEventListener('click', async () => {
  const mapEl = document.getElementById('map');
  const canvas = await html2canvas(mapEl, { useCORS: true, backgroundColor: null });
  rasterImg.src = canvas.toDataURL('image/png');
});


//generowanie puzli
const piecesContainer = document.getElementById('pieces');
const assembly = document.getElementById('assembly');

const COLS = 4;
const ROWS = 4;
const TILE_W = 600 / COLS;
const TILE_H = 300 / ROWS;

function scatterPiece(piece) {
  const maxX = piecesContainer.clientWidth  - piece.clientWidth;
  const maxY = piecesContainer.clientHeight - piece.clientHeight;
  piece.style.left = Math.random() * Math.max(0, maxX) + 'px';
  piece.style.top  = Math.random() * Math.max(0, maxY) + 'px';
}


// sprawdzanie ułożenia
function checkPuzzleComplete(total) {
  const slots = assembly.querySelectorAll('div');

  let correct = 0;
  let placed = 0;

  slots.forEach(slot => {
    const piece = slot.querySelector('.piece');
    if (piece) {
      placed++;
      const pieceIndex = parseInt(piece.id.split('-')[1]);
      const slotIndex = parseInt(slot.dataset.slotIndex);

      if (pieceIndex === slotIndex) correct++;
    }
  });

  if (placed === total) {
    if (correct === total) {
      console.log("Poprawne ułożenie!");
      assembly.classList.add('completed');

      try {
        new Notification('Gratulacje!', { body: 'Puzzle ułożone prawidłowo!' });
      } catch(_) {}
    } else {
      console.log("Złe ułożenie!");
    }
  }

}


//generowanie puzzli
async function createPuzzleFromSnapshot() {
  if (!rasterImg.src) {
    alert('Najpierw pobierz zrzut mapy (Pobierz do obrazu).');
    return;
  }
  if ('Notification' in window && Notification.permission !== 'granted') {
    try { await Notification.requestPermission(); } catch (_) {}
  }
  const img = new Image();
  img.src = rasterImg.src;
  await img.decode();

  piecesContainer.innerHTML = '';
  assembly.innerHTML = '';
  assembly.classList.remove('completed');

  assembly.style.gridTemplateColumns = `repeat(${COLS}, 1fr)`;
  assembly.style.gridTemplateRows = `repeat(${ROWS}, 1fr)`;

  const total = COLS * ROWS;
  for (let i = 0; i < total; i++) {
    const slot = document.createElement('div');
    slot.dataset.slotIndex = i;

    slot.addEventListener('dragover', e => e.preventDefault());
    slot.addEventListener('drop', e => {
      const pid = e.dataTransfer.getData('piece-id');
      const newPiece = document.getElementById(pid);
      if (!newPiece) return;

      const oldPiece = slot.querySelector('.piece');
      if (oldPiece && oldPiece !== newPiece) {
        oldPiece.style.position = 'absolute';
        oldPiece.style.width = TILE_W + 'px';
        oldPiece.style.height = TILE_H + 'px';
        oldPiece.style.left = '0px';
        oldPiece.style.top = '0px';
        piecesContainer.appendChild(oldPiece);
        scatterPiece(oldPiece);
      }

      slot.innerHTML = '';
      slot.appendChild(newPiece);
      newPiece.style.position = 'relative';
      newPiece.style.left = '0px';
      newPiece.style.top  = '0px';
      newPiece.style.width  = '100%';
      newPiece.style.height = '100%';

      checkPuzzleComplete(total);
    });
    assembly.appendChild(slot);
  }

  let index = 0;
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      const can = document.createElement('canvas');
      can.width  = TILE_W;
      can.height = TILE_H;
      const ctx = can.getContext('2d');
      ctx.drawImage(
        img,
        c * TILE_W, r * TILE_H, TILE_W, TILE_H,
        0, 0, TILE_W, TILE_H
      );

      const piece = document.createElement('div');
      piece.id = 'piece-' + index;
      piece.className = 'piece';
      piece.draggable = true;
      piece.style.width  = TILE_W + 'px';
      piece.style.height = TILE_H + 'px';

      const im = document.createElement('img');
      im.src = can.toDataURL('image/png');
      im.draggable = false;
      piece.appendChild(im);

      piece.addEventListener('dragstart', e => {
        e.dataTransfer.setData('piece-id', piece.id);
      });

      piecesContainer.appendChild(piece);
      scatterPiece(piece);

      index++;
    }
  }
}

document.getElementById('btnPuzzle').addEventListener('click', createPuzzleFromSnapshot);
