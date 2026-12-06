import { useState } from 'react';
import { calculateLayout } from './layout/calculateLayout';
import type { Photo, Placement } from './layout/calculateLayout';

const PAGE_WIDTH = 480;
const PAGE_HEIGHT = 360;
const GAP_STEP = 10;

type LayoutResult =
  | { placements: Placement[]; error: null }
  | { placements: []; error: string };

function tryCalculateLayout(photos: Photo[], columns: number, gap: number): LayoutResult {
  try {
    return {
      placements: calculateLayout(photos, PAGE_WIDTH, PAGE_HEIGHT, columns, gap),
      error: null,
    };
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : String(error);
    return { placements: [], error: message };
  }
}

function App() {
  const [photoCount, setPhotoCount] = useState(4);
  const [columns, setColumns] = useState(2);
  const [gap, setGap] = useState(10);

  const photos: Photo[] = Array.from({ length: photoCount }, (_, i) => ({
    id: String(i + 1),
  }));
  const { placements, error } = tryCalculateLayout(photos, columns, gap);

  return (
    <div style={{ padding: 24 }}>
      <h1>Photo Book Layout</h1>

      <div style={{ display: 'flex', gap: 24, marginBottom: 16 }}>
        <div>
          Photos: {photoCount}{' '}
          <button onClick={() => setPhotoCount((n) => Math.max(1, n - 1))}>-</button>
          <button onClick={() => setPhotoCount((n) => n + 1)}>+</button>
        </div>
        <div>
          Columns: {columns}{' '}
          <button onClick={() => setColumns((n) => Math.max(1, n - 1))}>-</button>
          <button onClick={() => setColumns((n) => n + 1)}>+</button>
        </div>
        <div>
          Gap: {gap}{' '}
          <button onClick={() => setGap((n) => Math.max(0, n - GAP_STEP))}>-</button>
          <button onClick={() => setGap((n) => n + GAP_STEP)}>+</button>
        </div>
      </div>

      {error && <p style={{ color: 'red' }}>{error}</p>}

      <div
        style={{
          position: 'relative',
          width: PAGE_WIDTH,
          height: PAGE_HEIGHT,
          background: '#f3f3f3',
          border: '2px solid #333',
        }}
      >
        {placements.map((p) => (
          <div
            key={p.id}
            style={{
              position: 'absolute',
              left: p.x,
              top: p.y,
              width: p.width,
              height: p.height,
              boxSizing: 'border-box',
              border: '2px solid white',
              background: `hsl(${Number(p.id) * 47}, 60%, 60%)`,
              color: 'white',
              fontSize: 24,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            {p.id}
            <span style={{ fontSize: 11, marginLeft: 8 }}>
              x:{Math.round(p.x)} y:{Math.round(p.y)}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

export default App;
