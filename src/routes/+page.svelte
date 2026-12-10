<script>
  import data from '$lib/spotify-data.json';
  import { findArtwork } from '$lib/artwork.js';
  import { onMount } from 'svelte';

  let activeModal = null;
  let selectedMonth = null;
  let selectedItem = null;
  let selectedItemType = null;
  let selectedRank = null;
  let selectedArtwork = '';
  let selectedSpotifyEmbed = '';
  let selectedSpotifySearch = '';
  let mediaLoading = false;
  let mediaError = '';

  async function loadMedia(type, item) {
    selectedArtwork = '';
    selectedSpotifyEmbed = '';
    selectedSpotifySearch = '';
    mediaError = '';
    mediaLoading = true;

    const title = type === 'artists' ? item.name : item.title;
    const artist = item.artist || '';
    const spotifyUri = item.spotifyUri || '';
    const spotifyId = spotifyUri.split(':').pop();
    if (type === 'songs' && spotifyId && /^[A-Za-z0-9]+$/.test(spotifyId)) {
      selectedSpotifyEmbed = `https://open.spotify.com/embed/track/${spotifyId}?utm_source=generator&theme=0`;
    } else if (type === 'songs') {
      selectedSpotifySearch = `https://open.spotify.com/search/${encodeURIComponent(`${title} ${artist}`)}`;
    }

    const url = await findArtwork(type, item);
    if (selectedItem !== item) return; // inzwischen wurde etwas anderes geöffnet
    selectedArtwork = url;
    if (!url) mediaError = 'No matching artwork was found. The designed placeholder is shown instead.';
    mediaLoading = false;
  }

  let favoriteCovers = ['', '', ''];
  let openFavorite = null;
  onMount(() => {
    data.favorites.forEach(async (song, i) => {
      if (song.title) {
        const url = await findArtwork('songs', song);
        favoriteCovers[i] = url;
        favoriteCovers = [...favoriteCovers];
      }
    });
  });

  // Kleines Cover für Songs, die keinen Spotify-Player haben.
  function cover(node, song) {
    findArtwork('songs', song).then((url) => { if (url) { node.src = url; node.hidden = false; } });
  }

  const rings = [
    { id: 'artists', title: '01 The Voices of My Year', subtitle: '15 Artists That Defined My Year', radius: 218, textArc: 64, labelPath: 'M 45 250 A 205 205 0 0 1 455 250', count: 15 },
    { id: 'songs', title: '02 My Year on Repeat', subtitle: '15 Songs on Repeat', radius: 170, textArc: 68, labelPath: 'M 88 250 A 162 162 0 0 1 412 250', count: 15 },
    { id: 'albums', title: '03 Albums That Defined My Year', subtitle: '10 Albums That Shaped My Year', radius: 124, textArc: 136, labelPath: 'M 132 250 A 118 118 0 0 1 368 250', count: 10 }
  ];

  const momentIcons = { discovery: '✦', personal: '✧', release: '♫', concert: '▰', peak: '☼' };


  $: peakMonth = data.months.filter(m => m.plays > 0).reduce((best, m) => !best || m.hours > best.hours ? m : best, null);
  $: mostPlayedSong = data.topSongs[0];
  $: mostPlayedArtist = data.topArtists[0];
  $: graphPoints = data.months.map((m, i) => ({ ...m, x: 52 + i * 94, y: m.plays ? 270 - (m.hours / 230) * 112 : 270 }));
  $: graphPath = makeCurve(graphPoints);

  // Die Ringtitel sitzen oben, mittig bei 270°. textArc ist der Winkel, den
  // ein Titel belegt. Die Noten verteilen sich gleichmäßig auf dem Rest.
  function noteAngle(index, count, ringIndex) {
    const { textArc, radius } = rings[ringIndex];
    const toDeg = (px) => (px / radius) * (180 / Math.PI);
    const start = 270 + textArc / 2 + toDeg(14); // Abstand hinter dem Titel
    const end = 270 - textArc / 2 - toDeg(24) + 360; // Platz für die Notenfahne
    return start + (index / (count - 1)) * (end - start);
  }
  function xy(radius, angle) {
    const rad = angle * Math.PI / 180;
    return { x: 250 + Math.cos(rad) * radius, y: 250 + Math.sin(rad) * radius };
  }
  function ringItems(id) { return id === 'artists' ? data.topArtists : id === 'songs' ? data.topSongs : data.topAlbums; }
  function openNote(type, item, index) { selectedItemType = type; selectedItem = item; selectedRank = index + 1; selectedMonth = null; activeModal = 'note'; loadMedia(type, item); }
  function openMonth(month) { selectedMonth = month; selectedItem = null; activeModal = 'month'; }
  function closeModal() { activeModal = null; selectedMonth = null; selectedItem = null; selectedItemType = null; selectedRank = null; selectedArtwork = ''; selectedSpotifyEmbed = ''; selectedSpotifySearch = ''; mediaError = ''; }
  function formatTime(ms) {
    const total = Math.round(ms / 60000);
    const h = Math.floor(total / 60);
    const m = total % 60;
    return h ? `${h} h ${String(m).padStart(2, '0')} min` : `${m} min`;
  }
  function formatHours(hours) { return `${Math.floor(hours)} h ${String(Math.round((hours % 1) * 60)).padStart(2, '0')} min`; }
  function makeCurve(points) {
    const active = points.filter(p => p.plays > 0);
    if (!active.length) return '';
    let d = `M ${points[0].x} ${points[0].y}`;
    for (let i = 1; i < points.length; i++) {
      const prev = points[i - 1];
      const curr = points[i];
      const mid = (prev.x + curr.x) / 2;
      d += ` Q ${mid} ${prev.y} ${curr.x} ${curr.y}`;
    }
    return d;
  }
  function getMonth(monthKey) { return data.months.find(m => m.key === monthKey); }
</script>

<svelte:head>
  <title>My Year in Music 2026</title>
  <meta name="description" content="A personal journey through my music in 2026." />
</svelte:head>

<main class="page">
  <header class="page-title">My Year in Music 2026</header>

  <section class="top-layout" aria-label="My year in music overview">
    <div class="vinyl-card">
      <div class="tonearm" aria-hidden="true">
        <svg viewBox="0 0 140 360">
          <defs><linearGradient id="metal" x1="0" x2="1"><stop stop-color="#101010"/><stop offset=".48" stop-color="#777"/><stop offset="1" stop-color="#171717"/></linearGradient></defs>
          <rect x="42" y="4" width="48" height="42" rx="12" fill="#151515" transform="rotate(-13 66 25)"/>
          <rect x="53" y="0" width="26" height="12" rx="5" fill="#050505"/>
          <circle cx="66" cy="92" r="48" fill="#151515"/><circle cx="66" cy="92" r="36" fill="url(#metal)"/>
          <circle cx="66" cy="92" r="14" fill="#222" stroke="#777" stroke-width="2"/>
          <path d="M66 138 C58 194 59 234 81 269 S108 303 112 322" fill="none" stroke="#151515" stroke-width="14" stroke-linecap="round"/>
          <path d="M66 138 C58 194 59 234 81 269 S108 303 112 322" fill="none" stroke="url(#metal)" stroke-width="8" stroke-linecap="round"/>
          <g transform="translate(100 307) rotate(34)"><rect x="-4" y="0" width="34" height="47" rx="5" fill="#191919" stroke="#050505" stroke-width="2"/>{#each Array(6) as _, i}<circle cx={5 + (i % 2) * 13} cy={8 + Math.floor(i / 2) * 11} r="2.3" fill="#aaa"/>{/each}</g>
        </svg>
      </div>
      <div class="vinyl-art">
        <svg viewBox="0 0 500 500" role="group" aria-label="Click a musical note to explore my top artists, songs or albums">
          <defs>
            {#each rings as ring}<path id={`label-${ring.id}`} d={ring.labelPath}/>{/each}
            <radialGradient id="record-shade" cx="35%" cy="30%"><stop stop-color="#393939"/><stop offset=".72" stop-color="#202020"/><stop offset="1" stop-color="#101010"/></radialGradient>
          </defs>
          <g class="rotating-record">
            {#each rings as ring, ringIndex}
              <g class="staff-lines">
                {#each [-9, -4.5, 0, 4.5, 9] as offset}
                  <circle cx="250" cy="250" r={ring.radius + offset} fill="none" stroke="#171717" stroke-width={offset === 0 ? 1.15 : .8}/>
                {/each}
              </g>
              <text class="ring-label"><textPath href={`#label-${ring.id}`} startOffset="50%" text-anchor="middle">{ring.title.toUpperCase()}</textPath></text>
              {#each Array(ring.count) as _, i}
                {@const angle = noteAngle(i, ring.count, ringIndex)}
                {@const point = xy(ring.radius, angle)}
                {@const item = ringItems(ring.id)[i]}
                <g class="music-note" role="button" tabindex="0" aria-label={`Open ${ring.id === 'artists' ? item?.name : item?.title}`} transform={`translate(${point.x} ${point.y}) rotate(${angle + 90})`} onclick={() => openNote(ring.id, item, i)} onkeydown={(event) => event.key === 'Enter' && openNote(ring.id, item, i)}>
                  <ellipse class="note-hit" rx="13" ry="17"/>
                  <g class="note-glyph"><ellipse cx="0" cy="0" rx="5.4" ry="3.7" transform="rotate(-22)"/><path d="M5 -1 V-23"/><path d="M5 -23 Q17 -19 13 -9 Q11 -15 5 -16 Z"/></g>
                </g>
              {/each}
            {/each}
            <circle cx="250" cy="250" r="91" fill="url(#record-shade)"/>
            <circle cx="250" cy="250" r="27" fill="#f8f6f2"/>
            <circle cx="250" cy="250" r="5" fill="#1d1d1d"/>
          </g>
        </svg>
      </div>
      <div class="vinyl-stats">
        <span></span><b>{Math.round(data.summary.totalHours).toLocaleString('en-US')} Hours listened</b><i>—</i><b>{data.summary.songs.toLocaleString('en-US')} Songs</b><i>—</i><b>{data.summary.artists.toLocaleString('en-US')} Artists</b><span></span>
      </div>
      <div class="vinyl-hint">Click a note to discover one artist, song or album</div>
    </div>

    <div class="intro-block">
      <h1>A Year Through<br/>My Music.</h1>
      <p>Music has been a constant companion throughout my everyday life in 2026. From university projects and study sessions to everyday moments, it has helped me focus, stay motivated and shape my daily rhythm.</p>
      <p class="intro-small">A look at the artists, songs and moments that shaped my musical year.</p>
    </div>

    <div class="highlights">
      <button class="highlight-card" onclick={() => openNote('songs', data.topSongs[0], 0)}>
        <span class="highlight-icon record-icon">◉</span><span class="highlight-copy"><b>01 My Most Played Song</b><small>{mostPlayedSong.title} — {mostPlayedSong.artist}</small></span><span class="arrow">→</span>
      </button>
      <button class="highlight-card" onclick={() => openNote('artists', data.topArtists[0], 0)}>
        <span class="highlight-icon"><svg viewBox="0 0 48 48"><circle cx="24" cy="13" r="7"/><path d="M8 41c1-10 7-15 16-15s15 5 16 15"/></svg></span><span class="highlight-copy"><b>02 My Most Played Artist</b><small>{mostPlayedArtist.name}</small></span><span class="arrow">→</span>
      </button>
      <button class="highlight-card" onclick={() => openMonth(peakMonth)}>
        <span class="highlight-icon"><svg viewBox="0 0 48 48"><rect x="6" y="10" width="36" height="32" rx="5"/><path d="M15 5v10M33 5v10M7 20h34"/><path d="M16 27h.1M24 27h.1M32 27h.1M16 34h.1M24 34h.1"/></svg></span><span class="highlight-copy"><b>03 My Peak Listening Month</b><small>{peakMonth?.label} ({Math.round(peakMonth?.hours ?? 0)} hours)</small></span><span class="arrow">→</span>
      </button>
    </div>

    <div class="favorites">
      <h3 class="favorites-heading">My personal favorites and their stories</h3>
      <div class="favorite-list">
        {#each data.favorites as song, i}
          <div class="favorite" class:open={openFavorite === i}>
            <button class="sleeve" class:open={openFavorite === i} onclick={() => (openFavorite = openFavorite === i ? null : i)} aria-expanded={openFavorite === i} aria-label={`Show the story of ${song.title || `track #${i + 1}`}`}>
              <span class="disc"></span>
              <span class="sleeve-cover">{#if favoriteCovers[i]}<img src={favoriteCovers[i]} alt={`Cover for ${song.title}`} />{:else}♫{/if}<span class="favorite-story-overlay"><span>PERSONAL STORY</span>{song.story || 'The story behind this song is coming soon.'}</span></span>
            </button>
            <b>{song.title || `track #${i + 1}`}</b>
            <small>{song.artist || '....'}</small>
            {#if song.spotifyUri}<iframe title={`Spotify player for ${song.title}`} src={`https://open.spotify.com/embed/track/${song.spotifyUri.split(':').pop()}`} width="100%" height="80" frameborder="0" allow="autoplay; encrypted-media"></iframe>{/if}
          </div>
        {/each}
      </div>
    </div>
  </section>

  <section class="journey" aria-label="Interactive monthly listening journey">
    <div class="journey-intro">
      <div><h2>My Listening Journey.</h2><p>The highs, shifts and key moments of my musical year.</p></div>
      <small>Click a month to explore its music.</small>
    </div>
    <div class="journey-body">
    <p class="chart-note">Hours listened per month, with the moments behind them.</p>
    <div class="journey-chart">
      <div class="moment-layer" aria-label="Personal moments across the year">
        <div class="moment-baseline" aria-hidden="true"></div>
        {#each data.moments as moment, i}
          {@const monthIndex = data.months.findIndex(month => month.key === moment.month)}
          <button class="moment-card" style={`--month-index:${monthIndex};--lane:${i % 2}`} onclick={() => openMonth(getMonth(moment.month))} aria-label={`Open ${moment.title} in ${getMonth(moment.month)?.label}`}>
            <span class="moment-month">{getMonth(moment.month)?.short}</span>
            <b>{moment.title}</b>
            <small>{moment.description}</small>
            <span class="moment-connector" aria-hidden="true"></span>
            <span class="moment-dot" aria-hidden="true"></span>
          </button>
        {/each}
      </div>
      <div class="mixer-months" role="group" aria-label="Select a month to explore">
        {#each data.months as month}
          <button class="mixer-month" class:month-snapshot={month.dataStatus === 'rolling-snapshot'} class:month-no-data={month.dataStatus === 'not-in-export'} onclick={() => openMonth(month)} aria-label={`Open ${month.label} 2026`}>
            <span class="mixer-track"><i style={`height:${month.hours ? Math.max(12, (month.hours / 230) * 100) : month.dataStatus === 'rolling-snapshot' ? 42 : 5}%`}></i><em></em></span>
            <b>{month.short}</b>
            <small>{month.hours ? `${Math.round(month.hours)} h` : month.dataStatus === 'rolling-snapshot' ? 'LIVE' : '—'}</small>
          </button>
        {/each}
      </div>
    </div>
    </div>
  </section>

  <footer class="data-note">
    <span>MY YEAR IN MUSIC · 2026</span>
    <span>LISTENING EXPORT · JAN–NOV 23, 2026</span>
    <span>DECEMBER · CURRENT 4-WEEK SNAPSHOT</span>
  </footer>
</main>

{#if activeModal}
  <div class="modal-backdrop" role="presentation" onclick={(event) => event.target === event.currentTarget && closeModal()} onkeydown={(event) => event.key === 'Escape' && closeModal()}>
    <section class="modal" role="dialog" aria-modal="true" aria-labelledby="modal-title">
      <button class="modal-close" aria-label="Close dialog" onclick={closeModal}>×</button>
      {#if activeModal === 'note' && selectedItem}
        {@const itemTitle = selectedItemType === 'artists' ? selectedItem.name : selectedItem.title}
        {@const itemTypeLabel = selectedItemType === 'artists' ? 'ARTIST' : selectedItemType === 'songs' ? 'SONG' : 'ALBUM'}
        <div class="modal-eyebrow">MY YEAR IN MUSIC · 2026 · {itemTypeLabel} #{String(selectedRank).padStart(2, '0')}</div>
        <div class="item-hero">
          <div class={`artwork-tile ${selectedItemType}-art`}>
            {#if selectedArtwork}<img class="real-artwork" src={selectedArtwork} alt={`${itemTitle} artwork`} />{:else if mediaLoading}<span class="media-loading">Loading artwork…</span>{:else}
            {#if selectedItemType === 'artists'}
              <span class="art-orbit"></span><span class="art-monogram">{itemTitle.slice(0, 1)}</span><span class="art-caption">ARTIST PICK · 2026</span>
            {:else if selectedItemType === 'songs'}
              <span class="song-vinyl"><i></i></span><span class="art-caption">ON REPEAT · 2026</span>
            {:else}
              <span class="album-frame"><i></i></span><span class="album-art-title">{itemTitle}</span><span class="art-caption">ALBUM EDITION · 2026</span>
            {/if}
            {/if}
          </div>
          <div class="item-heading">
            <h2 id="modal-title">{itemTitle}</h2>
            {#if selectedItemType !== 'artists'}<p class="modal-subtitle">{selectedItem.artist}</p>{:else}<p class="modal-subtitle">One of the voices that shaped my year.</p>{/if}
            <span class="rank-pill">#{String(selectedRank).padStart(2, '0')} IN MY 2026</span>
          </div>
        </div>
        {#if selectedItemType === 'songs' && !selectedSpotifyEmbed && selectedSpotifySearch}
          <a class="spotify-search-link" href={selectedSpotifySearch} target="_blank" rel="noreferrer">Open on Spotify <span>↗</span></a>
        {:else if selectedSpotifyEmbed}
          <div class="spotify-player"><span>OPEN IN SPOTIFY</span><iframe title={`Spotify ${itemTypeLabel.toLowerCase()} player for ${itemTitle}`} src={selectedSpotifyEmbed} width="100%" height="232" frameborder="0" allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture" loading="lazy"></iframe></div>
        {/if}
        {#if mediaError && !mediaLoading}<p class="method-note">{mediaError}</p>{/if}
        <div class="month-stats item-stats">
          <div><b>{formatTime(selectedItem.ms)}</b><span>Listening time</span></div>
          <div><b>#{String(selectedRank).padStart(2, '0')}</b><span>Rank in my year</span></div>
          <div><b>{itemTypeLabel.charAt(0) + itemTypeLabel.slice(1).toLowerCase()}</b><span>Category</span></div>
        </div>
        <p class="item-story">
          {#if selectedItemType === 'songs'}
            A song that became part of my musical year.
          {:else if selectedItemType === 'artists'}
            I spent {formatTime(selectedItem.ms)} listening to {selectedItem.name} throughout 2026.
          {:else}
            This album collected {formatTime(selectedItem.ms)} of listening time in my 2026 history. Album totals are based on matched saved-track information.
          {/if}
        </p>
      {:else if activeModal === 'month' && selectedMonth}
        <div class="modal-eyebrow">MY LISTENING JOURNEY · {selectedMonth.short} 2026</div>
        <h2 id="modal-title">{selectedMonth.label}</h2>
        <div class="month-mood">{selectedMonth.mood}</div>
        <div class="month-genre">{selectedMonth.genre}</div>
        <div class="modal-section-title">MY THREE SONGS</div>
        <div class="ranking-list">
          {#each selectedMonth.topSongs as song, i}
            <div class="ranking-row"><span class="rank">{String(i + 1).padStart(2, '0')}</span><div class="ranking-name"><b>{song.title}</b><small>{song.artist}</small></div>{#if !song.spotifyUri}{#key song}<img class="row-cover" alt="" hidden use:cover={song}/>{/key}{/if}</div>
            {#if song.spotifyUri && /^[A-Za-z0-9]+$/.test(song.spotifyUri.split(':').pop())}
              <div class="month-song-player">
                <iframe title={`Spotify player for ${song.title} by ${song.artist}`} src={`https://open.spotify.com/embed/track/${song.spotifyUri.split(':').pop()}?utm_source=generator&theme=0`} width="100%" height="80" frameborder="0" allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture" loading="lazy"></iframe>
              </div>
            {/if}
          {/each}
        </div>
        {#if selectedMonth.snapshotNote}
          <p class="method-note">{selectedMonth.snapshotNote}</p>
        {/if}
      {/if}
    </section>
  </div>
{/if}

<style>
  :global(*) { box-sizing: border-box; }
  :global(html) { background: #f5f1eb; scroll-behavior: smooth; }
  :global(body) { margin: 0; color: #202522; background: #f5f1eb; font-family: Inter, ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif; }
  :global(button) { font: inherit; }
  .page { width: min(1600px, 100%); margin: 0 auto; padding: 26px clamp(22px, 4vw, 64px) 28px; }
  .page-title { font-size: 17px; font-weight: 800; font-style: italic; letter-spacing: -.5px; margin-bottom: 24px; }
  .vinyl-card { grid-row: span 2; }
  .top-layout { display: grid; grid-template-columns: minmax(390px, 1.08fr) minmax(260px, .75fr) minmax(340px, 1fr); gap: clamp(24px, 3vw, 48px); align-items: start; }
  .vinyl-card { position: relative; border: 1.2px solid #252925; border-radius: 15px; padding: 18px 22px 14px; min-width: 0; background: rgba(255,255,255,.14); }
  .vinyl-art { width: min(100%, 540px); margin: -2px auto 0; aspect-ratio: 1; }
  .vinyl-art svg { width: 100%; height: 100%; overflow: visible; }
  .rotating-record { transform-origin: 50% 50%; transform-box: view-box; animation: record-spin 42s linear infinite; }
  .ring-label { fill: #202522; font-size: 11.5px; font-weight: 800; letter-spacing: .35px; paint-order: stroke; stroke: #f5f1eb; stroke-width: 3px; stroke-linejoin: round; }
  .music-note { cursor: pointer; outline: none; }
  .note-hit { fill: transparent; stroke: transparent; stroke-width: 1.4; transition: fill .2s, stroke .2s; }
  .music-note:hover .note-hit, .music-note:focus .note-hit { fill: #dcefe5; stroke: #789c89; }
  .note-glyph { fill: #151915; stroke: #151915; stroke-width: 1.35; stroke-linecap: round; stroke-linejoin: round; pointer-events: none; }
  .note-glyph path { fill: none; }
  .note-glyph path:last-child { fill: #151915; }
  .tonearm { position: absolute; z-index: 2; left: -9%; top: 15%; width: 23%; pointer-events: none; }
  .tonearm svg { width: 100%; height: auto; overflow: visible; }
  .vinyl-stats { display: flex; align-items: center; justify-content: center; gap: 9px; white-space: nowrap; font-size: clamp(9px, .8vw, 12px); font-style: italic; margin-top: -1px; }
  .vinyl-stats span { height: 1px; background: #555b55; flex: 1; min-width: 12px; }
  .vinyl-stats b { font-weight: 800; }
  .vinyl-stats i { font-style: normal; color: #717770; }
  .vinyl-hint { margin-top: 11px; text-align: center; color: #777e77; font-size: 10px; font-style: italic; }
  .intro-block { padding-top: 20px; }
  .intro-block h1 { margin: 0 0 22px; font-family: Georgia, "Times New Roman", serif; font-size: clamp(36px, 3.2vw, 54px); line-height: .98; font-weight: 400; font-style: italic; letter-spacing: -1.7px; }
  .intro-block p { margin: 0; font-size: clamp(13px, 1.02vw, 16px); line-height: 1.55; max-width: 410px; }
  .intro-block .intro-small { margin-top: 15px; font-size: 12px; color: #6b716b; font-style: italic; }
  .highlights { display: grid; gap: 13px; padding-top: 22px; }
  .highlight-card { border: 0; width: 100%; min-height: 82px; padding: 13px 17px; display: grid; grid-template-columns: 58px 1fr 18px; align-items: center; gap: 15px; text-align: left; background: #eeebe6; border-radius: 18px; color: inherit; cursor: pointer; transition: transform .18s, background .18s; }
  .highlight-card:hover { transform: translateX(3px); background: #e8e7e0; }
  .highlight-icon { height: 55px; border-right: 1px solid #858a83; display: flex; align-items: center; justify-content: flex-start; padding-right: 14px; font-size: 32px; }
  .highlight-icon svg { width: 42px; height: 42px; fill: none; stroke: #202522; stroke-width: 2.2; stroke-linecap: round; stroke-linejoin: round; }
  .record-icon { font-size: 39px; }
  .highlight-copy { display: grid; gap: 7px; min-width: 0; }
  .highlight-copy b { font-size: 14px; font-style: italic; }
  .highlight-copy small { font-size: 12px; line-height: 1.3; }
  .arrow { font-size: 24px; }
  .favorites { grid-column: 2 / -1; align-self: end; }
  .favorites h3 { margin: 0 0 16px; text-align: right; font-size: 14px; font-weight: 500; }
  .favorite-list { display: grid; grid-template-columns: repeat(3, minmax(0,1fr)); gap: clamp(12px, 2vw, 28px); align-items: start; }
  .favorite { display: flex; flex-direction: column; align-items: center; gap: 4px; text-align: center; min-width: 0; }
  .favorite b { font-size: 13px; font-style: italic; }
  .favorite small { font-size: 11px; color: #6b716b; }
  .favorite p { margin: 6px 0; font-size: 12px; line-height: 1.5; }
  .favorite-expanded-cover { width: min(100%, 190px); aspect-ratio: 1; object-fit: cover; margin: 12px 0 6px; box-shadow: 0 12px 30px rgba(0,0,0,.16); animation: favorite-reveal .28s ease both; }
  .favorite-story { max-width: 240px; font-size: 13px !important; line-height: 1.65 !important; }
  @keyframes favorite-reveal { from { opacity: 0; transform: scale(.94); } to { opacity: 1; transform: scale(1); } }
  .sleeve { position: relative; width: 100%; max-width: 170px; aspect-ratio: 1.45; padding: 0; border: 0; background: none; cursor: pointer; margin-bottom: 6px; }
  .sleeve-cover { position: absolute; left: 0; top: 0; height: 100%; aspect-ratio: 1; display: grid; place-items: center; overflow: hidden; background: #fff; box-shadow: 3px 0 12px rgba(0,0,0,.14); font-size: 28px; color: #858a83; }
  .sleeve-cover img { width: 100%; height: 100%; object-fit: cover; }
  .disc { position: absolute; right: 12%; top: 3%; height: 94%; aspect-ratio: 1; border-radius: 50%; background: radial-gradient(circle, #202522 0 3%, #fff 4% 17%, transparent 18%), repeating-radial-gradient(circle, #111 0 2px, #2b2f2c 3px 4px); transition: right .35s; }
  .sleeve:hover .disc, .open .disc { right: 0; }
  .open .disc { animation: slow-vinyl 6s linear infinite; }
  .row-cover { width: 36px; height: 36px; border-radius: 6px; object-fit: cover; }
  .journey { margin-top: clamp(44px, 5vw, 76px); display: grid; grid-template-columns: minmax(0,1fr); gap: 18px; }
  .journey-intro { display: flex; align-items: end; justify-content: space-between; gap: 24px; padding: 0 4px; }
  .journey-intro h2 { font-family: Georgia, "Times New Roman", serif; font-size: clamp(30px, 2.8vw, 42px); font-weight: 400; font-style: italic; line-height: .98; margin: 0 0 8px; letter-spacing: -1px; }
  .journey-intro p { margin: 0; font-size: 13px; line-height: 1.45; }
  .journey-intro small { display: block; color: #777873; font-size: 11px; font-style: italic; padding-bottom: 3px; }
  .journey-body { display: grid; grid-template-columns: 120px minmax(0,1fr); gap: 20px; }
  .chart-note { align-self: end; margin: 0 0 70px; color: #6b716b; font-size: 12px; font-style: italic; line-height: 1.45; }
  .journey-chart { position: relative; min-width: 0; height: 500px; }
  .moment-layer { position: absolute; inset: 0 0 auto; height: 260px; z-index: 2; pointer-events: none; }
  .moment-baseline { display: none; }
  .moment-card { --card-width: clamp(132px, 11vw, 198px); pointer-events: auto; position: absolute; left: calc((var(--month-index) + .5) * 100% / 12); top: calc(var(--lane) * 125px + 1px); width: var(--card-width); height: 108px; min-height: 108px; box-sizing: border-box; transform: translateX(-50%); border: 1px solid #d0cfca; border-radius: 16px; background: rgba(239,237,232,.94); padding: 11px 13px; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 6px; text-align: center; color: #202522; cursor: pointer; box-shadow: 0 4px 15px rgba(32,34,32,.035); transition: opacity .18s, transform .18s, background .18s; }
  .moment-card:hover { transform: translate(-50%, -2px); background: #e9e7e1; }
  .moment-month { border: 1px solid #555653; border-radius: 20px; padding: 1px 8px; font-size: 9px; font-weight: 800; line-height: 1.2; background: #f5f2ec; }
  .moment-card b { width: 100%; font-size: 12px; font-style: italic; line-height: 1.2; text-align: center; }
  .moment-card small { display: block; width: 100%; font-size: 10px; line-height: 1.3; color: #5d605c; text-align: center; }
  .moment-connector { position: absolute; left: 50%; top: 100%; height: calc(253px - (var(--lane) * 125px) - 108px); width: 1px; background: #777873; }
  .moment-connector::after { content: ""; position: absolute; bottom: -1px; left: -3px; width: 7px; height: 7px; border-radius: 50%; background: #20211f; }
  .moment-dot { display: none; }
  .mixer-months { position: absolute; inset: 270px 0 0; display: grid; grid-template-columns: repeat(12, minmax(0, 1fr)); gap: clamp(5px, .8vw, 14px); align-items: end; padding: 0 4px 4px; }
  .mixer-month { min-width: 0; height: 100%; padding: 0 2px; border: 0; background: transparent; color: #202522; display: flex; flex-direction: column; align-items: center; justify-content: flex-end; gap: 9px; cursor: pointer; border-radius: 9px; }
  .mixer-month:hover { background: rgba(85,86,83,.06); }
  .mixer-track { position: relative; width: clamp(22px, 2vw, 34px); height: 150px; display: flex; align-items: flex-end; justify-content: center; padding: 0 3px; border-radius: 14px; background: linear-gradient(180deg, rgba(85,86,83,.035), rgba(85,86,83,.11)); border: 1px solid rgba(85,86,83,.38); overflow: hidden; }
  .mixer-track i { position: absolute; bottom: 5px; left: 3px; right: 3px; display: block; border-radius: 9px 9px 4px 4px; background: linear-gradient(180deg, #a5a6a2, #666864); box-shadow: inset 0 1px rgba(255,255,255,.55); }
  .mixer-track em { position: absolute; left: 2px; right: 2px; bottom: 5px; height: 2px; background: rgba(32,34,32,.55); }
  .mixer-month b { font-size: 11px; letter-spacing: .3px; }
  .mixer-month small { font-size: 10px; font-weight: 700; color: #6b6d68; white-space: nowrap; }
  .month-snapshot .mixer-track i { background: repeating-linear-gradient(135deg, #666864 0 5px, #b9bab6 5px 10px); }
  .month-no-data { opacity: .5; }
  .month-mood { margin-top: 18px; font-family: Georgia,serif; font-size: 26px; font-style: italic; color: #202522; }
  .month-genre { display: inline-flex; margin-top: 8px; padding: 6px 10px; border: 1px solid #a9cdbb; border-radius: 30px; color: #52685a; font-size: 11px; font-weight: 700; }
  .month-mood + .month-genre + .modal-section-title { margin-top: 25px; }
  .data-note { display: flex; justify-content: space-between; gap: 16px; border-top: 1px solid #c9c8c0; padding-top: 13px; margin-top: 27px; color: #737971; font-size: 9px; letter-spacing: .9px; }
  .modal-backdrop { position: fixed; inset: 0; z-index: 20; display: grid; place-items: center; padding: 20px; background: rgba(22,25,22,.42); backdrop-filter: blur(4px); }
  .modal { position: relative; width: min(550px, 100%); max-height: min(82vh, 850px); overflow-y: auto; background: #f7f4ee; border: 1px solid #c8c7bf; border-radius: 23px; padding: 30px clamp(20px, 4vw, 34px) 26px; box-shadow: 0 24px 80px rgba(0,0,0,.18); }
  .modal-close { position: absolute; right: 17px; top: 12px; z-index: 3; border: 0; background: transparent; font-size: 29px; line-height: 1; cursor: pointer; color: #303630; }
  .modal-eyebrow { color: #747a72; font-size: 10px; font-weight: 800; letter-spacing: 1.25px; padding-right: 25px; }
  .modal h2 { margin: 9px 35px 3px 0; font-family: Georgia, "Times New Roman", serif; font-size: clamp(28px, 4vw, 39px); line-height: 1.05; font-style: italic; font-weight: 400; }
  .modal-subtitle { margin: 5px 0 13px; color: #5f665f; font-size: 13px; }
  .item-hero { display: grid; grid-template-columns: 154px minmax(0,1fr); align-items: center; gap: 20px; margin: 18px 0 20px; }
  .artwork-tile { position: relative; width: 154px; aspect-ratio: 1; overflow: hidden; border-radius: 15px; display: grid; place-items: center; isolation: isolate; box-shadow: 0 12px 28px rgba(28,32,28,.13); animation: artwork-enter .48s cubic-bezier(.2,.8,.2,1) both; }
  .real-artwork { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; z-index: 3; }
  .media-loading { position: relative; z-index: 4; font-size: 10px; color: #fff; padding: 8px; text-align: center; }
  .spotify-player { display: grid; gap: 7px; margin: 0 0 16px; padding: 12px 14px; border-radius: 12px; background: #eeebe6; }
  .spotify-search-link { display: inline-flex; align-items: center; justify-content: space-between; gap: 12px; margin: 0 0 16px; padding: 12px 14px; border: 1px solid #c9c8c0; border-radius: 12px; color: #252925; text-decoration: none; font-size: 12px; font-weight: 750; }
  .spotify-search-link:hover { background: #e8e6e0; }
  .spotify-player span { font-size: 9px; font-weight: 800; letter-spacing: 1px; color: #555653; }
  .spotify-player iframe { display: block; border: 0; border-radius: 12px; }
  .month-song-player { margin: -1px 0 8px 39px; }
  .month-song-player iframe { display: block; border: 0; border-radius: 10px; }
  .artists-art { color: #f5f1eb; background: radial-gradient(circle at 68% 28%, #a9b5ad 0 4%, transparent 5%), radial-gradient(circle at 35% 35%, #68766d, #29312d 58%, #171b18); }
  .artists-art::before, .artists-art::after { content: ""; position: absolute; border: 1px solid rgba(245,241,235,.42); border-radius: 50%; width: 118%; aspect-ratio: 1; transform: rotate(-24deg); }
  .artists-art::after { width: 82%; border-color: rgba(245,241,235,.24); }
  .art-orbit { position: absolute; width: 70%; aspect-ratio: 1; border: 1px solid rgba(245,241,235,.35); border-radius: 50%; }
  .art-monogram { z-index: 1; font-family: Georgia,serif; font-size: 76px; font-style: italic; text-shadow: 0 5px 20px rgba(0,0,0,.2); }
  .songs-art { background: radial-gradient(circle at 50% 50%, #f5f1eb 0 4%, #202522 4.5% 13%, #111 13.5% 32%, #303832 33% 34%, #171b18 35% 58%, #59645b 59% 60%, #202522 61%); }
  .song-vinyl { position: absolute; width: 76%; aspect-ratio: 1; border-radius: 50%; background: repeating-radial-gradient(circle, #151915 0 3px, #333a34 4px 5px, #171b18 6px 8px); box-shadow: 0 9px 22px rgba(0,0,0,.35); animation: slow-vinyl 18s linear infinite; }
  .song-vinyl i { position: absolute; width: 19%; aspect-ratio: 1; border-radius: 50%; background: #e7e5dc; border: 5px solid #aeb6ad; top: 40.5%; left: 40.5%; }
  .albums-art { color: #202522; background: linear-gradient(145deg, #d9ddd5, #9eaaa0 55%, #e8e4dc); }
  .album-frame { position: absolute; inset: 12%; border: 1px solid rgba(32,37,34,.55); display: grid; place-items: center; transform: rotate(-5deg); }
  .album-frame i { width: 48%; aspect-ratio: 1; border: 1px solid rgba(32,37,34,.45); border-radius: 50%; background: repeating-radial-gradient(circle, #202522 0 2px, #7d897f 3px 4px); }
  .album-art-title { position: absolute; left: 9%; right: 9%; bottom: 23%; z-index: 1; text-align: center; font-family: Georgia,serif; font-size: 15px; line-height: 1.05; font-style: italic; font-weight: 700; text-shadow: 0 1px rgba(245,241,235,.8); }
  .art-caption { position: absolute; left: 0; right: 0; bottom: 8%; z-index: 2; text-align: center; font-size: 7px; letter-spacing: 1.3px; font-weight: 800; }
  .artists-art .art-caption, .songs-art .art-caption { color: rgba(245,241,235,.8); }
  .item-heading { min-width: 0; padding-right: 12px; }
  .item-heading h2 { overflow-wrap: anywhere; }
  .rank-pill { display: inline-flex; border: 1px solid #aeb5ac; border-radius: 30px; padding: 5px 9px; color: #657067; font-size: 9px; font-weight: 800; letter-spacing: .8px; }
  .item-stats { margin-top: 0; }
  @keyframes artwork-enter { from { opacity: 0; transform: translateY(9px) scale(.96); } to { opacity: 1; transform: translateY(0) scale(1); } }
  @keyframes slow-vinyl { to { transform: rotate(360deg); } }
  .ranking-list { display: grid; gap: 5px; }
  .ranking-row { display: grid; grid-template-columns: 28px minmax(0,1fr) auto; gap: 11px; align-items: center; min-height: 43px; padding: 7px 10px; background: #eeebe6; border-radius: 10px; }
  .rank { color: #777e77; font-size: 11px; font-weight: 800; font-variant-numeric: tabular-nums; }
  .ranking-name { min-width: 0; display: grid; gap: 2px; }
  .ranking-name b { font-size: 13px; font-style: italic; overflow-wrap: anywhere; }
  .ranking-name small { color: #606760; font-size: 10px; }
  .ranking-time { font-size: 11px; font-weight: 700; white-space: nowrap; font-variant-numeric: tabular-nums; }
  .full-ranking { max-height: 52vh; overflow-y: auto; padding-right: 3px; }
  .method-note, .empty-copy { color: #737971; font-size: 10px; line-height: 1.5; margin: 14px 2px 0; }
  .item-story { margin: 14px 2px 0; padding: 14px 15px; border-radius: 12px; background: #eeebe6; color: #555d55; font-size: 13px; line-height: 1.5; }
  .item-stats { margin-top: 20px; }
  .month-stats { display: grid; grid-template-columns: 1fr 1fr 1fr; gap: 8px; margin: 0 0 22px; }
  .month-stats div { background: #eeebe6; border-radius: 12px; padding: 11px 10px; min-width: 0; }
  .month-stats b { display: block; font-size: 12px; overflow-wrap: anywhere; }
  .month-stats span { display: block; margin-top: 4px; color: #747a72; font-size: 9px; }
  .modal-section-title { margin: 18px 0 9px; color: #777e77; font-size: 10px; font-weight: 800; letter-spacing: 1.2px; }
  .moments-heading { border-top: 1px solid #d5d3cb; padding-top: 15px; }
  .modal-moment { display: flex; gap: 10px; align-items: flex-start; padding: 9px 10px; background: #eeebe6; border-radius: 10px; margin-top: 5px; }
  .modal-moment>span { font-size: 18px; }
  .modal-moment div { display: grid; gap: 3px; }
  .modal-moment b { font-size: 12px; font-style: italic; }
  .modal-moment small { color: #666d65; font-size: 10px; line-height: 1.35; }
  @keyframes record-spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
  @media (prefers-reduced-motion: reduce) { .rotating-record, .open .disc { animation: none; } * { scroll-behavior: auto !important; transition: none !important; } }
  @media (max-width: 1120px) {
    .top-layout { grid-template-columns: minmax(340px, 1fr) minmax(250px, .85fr); }
    .favorites { grid-column: 1 / -1; }
    .intro-block { padding-top: 8px; }
    .highlights { padding-top: 0; }
    .journey { grid-template-columns: minmax(0,1fr); gap: 16px; }
    .journey-intro { padding-top: 0; }
  }
  @media (max-width: 760px) {
    .page { padding: 20px 17px 24px; }
    .page-title { margin-bottom: 17px; }
    .top-layout { grid-template-columns: minmax(0,1fr); gap: 22px; }
    .vinyl-card { grid-row: auto; width: min(100%, 560px); margin: 0 auto; padding: 15px 15px 12px; }
    .tonearm { left: -5%; top: 16%; width: 21%; }
    .vinyl-stats { font-size: clamp(8px, 2vw, 11px); gap: 5px; }
    .intro-block { padding: 0 2px; }
    .intro-block h1 { font-size: 42px; margin-bottom: 13px; }
    .intro-block p { max-width: 560px; font-size: 14px; }
    .intro-block .intro-small { display: none; }
    .highlights { padding: 0; gap: 9px; }
    .highlight-card { min-height: 70px; grid-template-columns: 50px 1fr 16px; }
    .highlight-icon { height: 45px; }
    .journey { margin-top: 39px; grid-template-columns: 1fr; gap: 12px; }
    .journey-intro { padding: 0; align-items: flex-start; flex-direction: column; gap: 6px; }
    .journey-intro h2 { font-size: 36px; }
    .journey-intro p { max-width: none; }
    .journey-body { grid-template-columns: minmax(0,1fr); gap: 12px; }
    .chart-note { margin: 0; }
    .journey-chart { height: 500px; margin-top: 0; overflow-x: auto; overflow-y: hidden; }
    .moment-layer, .mixer-months { min-width: 1120px; }
    .mixer-track { width: 30px; }
    .data-note { flex-wrap: wrap; font-size: 8px; }
  }
  @media (max-width: 520px) {
    .item-hero { grid-template-columns: 104px minmax(0,1fr); gap: 13px; }
    .artwork-tile { width: 104px; border-radius: 12px; }
    .art-monogram { font-size: 54px; }
    .album-art-title { font-size: 11px; }
    .modal { padding: 27px 17px 20px; }
  }
  @media (max-width: 420px) {
    .month-stats { grid-template-columns: 1fr 1fr; }
    .month-stats div:last-child { grid-column: 1/-1; }
    .ranking-row { grid-template-columns: 22px minmax(0,1fr) auto; gap: 7px; padding: 7px; }
    .ranking-name b { font-size: 12px; }
    .ranking-time { font-size: 10px; }
  }

  .sleeve { overflow: visible; }
  .sleeve-cover {
    z-index: 2;
    transform-origin: left center;
    transition: transform .28s cubic-bezier(.2,.7,.2,1), box-shadow .28s ease;
  }
  .sleeve:hover .sleeve-cover,
  .sleeve:focus-visible .sleeve-cover,
  .sleeve.open .sleeve-cover {
    transform: scale(1.32);
    z-index: 4;
    box-shadow: 5px 8px 22px rgba(0,0,0,.22);
  }
  .favorite-story-overlay {
    position: absolute; inset: 0; z-index: 2; display: flex; flex-direction: column;
    justify-content: center; align-items: center; gap: 8px; padding: 12px;
    box-sizing: border-box; color: #fff; background: rgba(25, 30, 27, .91);
    font-size: 10px; line-height: 1.45; text-align: center; opacity: 0; visibility: hidden;
    transition: opacity .24s ease, visibility .24s ease;
  }
  .favorite-story-overlay span { font-size: 8px; letter-spacing: .15em; opacity: .76; }
  .sleeve:hover .favorite-story-overlay,
  .sleeve:focus-visible .favorite-story-overlay,
  .sleeve.open .favorite-story-overlay { opacity: 1; visibility: visible; }
  @media (hover: none) {
    .sleeve:hover .favorite-story-overlay { opacity: 0; visibility: hidden; }
    .sleeve:hover .sleeve-cover { transform: none; }
    .sleeve.open .favorite-story-overlay { opacity: 1; visibility: visible; }
    .sleeve.open .sleeve-cover { transform: scale(1.32); }
  }
  @media (prefers-reduced-motion: reduce) {
    .sleeve-cover, .favorite-story-overlay { transition: none; }
  }

  /* More breathing room between the section heading, artwork and track titles. */
  .favorite-list {
    margin-top: 91px;
  }
  .favorite {
    gap: 7px;
  }
  .sleeve {
    margin-bottom: 13px;
  }
  .favorite b {
    font-style: italic;
    font-weight: 700;
    letter-spacing: -.015em;
  }

  .favorites-heading {
    font-family: Georgia, "Times New Roman", serif;
    font-size: clamp(22px, 2vw, 30px);
    font-style: italic;
    font-weight: 400;
    line-height: 1.05;
    letter-spacing: -0.6px;
  }

  .journey-intro {
    flex-direction: column;
    align-items: flex-start;
    justify-content: flex-start;
    text-align: left;
    gap: 8px;
  }
  .journey-intro > div {
    width: 100%;
    text-align: left;
  }
  .journey-intro h2,
  .journey-intro p,
  .journey-intro > small {
    width: 100%;
    text-align: left;
  }
  .journey-intro > small {
    align-self: flex-start;
  }
</style>
