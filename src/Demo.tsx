'use client'
import { useState } from 'react';
import { Weather, Decorate, type WeatherProps } from '.';

export default function Demo() {
  const [type, setType] = useState<NonNullable<WeatherProps['type']>>('mix');
  const [speed, setSpeed] = useState(1);

  return (
    <main style={{ minHeight: '100vh', background: '#14263d', color: '#fff', padding: '80px 24px' }}>
      <Weather type={type} speed={speed} />
      <select value={type} onChange={e => setType(e.target.value as typeof type)}>
        {['snow', 'flakes', 'rain', 'mix'].map(t => <option key={t}>{t}</option>)}
      </select>
      <label> Speed <input type="range" min="0.3" max="3" step="0.1" value={speed} onChange={e => setSpeed(+e.target.value)} /></label>

      <div style={{ marginTop: 80 }}>
        <Decorate snow block cap={{ position: 'right' }} lights={{ sides: ['bottom'] }}>
          <div style={{ padding: 32, background: '#2b476b', borderRadius: 12 }}>You can still select and copy this text.</div>
        </Decorate>
      </div>
      <div style={{ marginTop: 80 }}>
        <Decorate snow cap={{ position: 'left', size: 36 }}>
          <button style={{ padding: '14px 32px' }} onClick={() => alert('Clicks work')}>Click me</button>
        </Decorate>
      </div>
    </main>
  );
}
