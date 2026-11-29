import React, { createContext, useContext, useEffect, useRef, useState } from 'react';
import { AppState, Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useAudioPlayer, useAudioPlayerStatus, setAudioModeAsync } from 'expo-audio';
import * as WebBrowser from 'expo-web-browser';

export interface NowPlaying {
  title: string;
  artist: string;
  album?: string;
  artwork?: string;
}

interface RadioContextValue {
  radioPlaying: boolean;
  radioLoading: boolean;
  nowPlaying: NowPlaying | null;
  toggleRadio: () => Promise<void>;
  ownerMode: boolean;
  toggleOwnerMode: () => void;
}

const RadioContext = createContext<RadioContextValue>({
  radioPlaying: false,
  radioLoading: false,
  nowPlaying: null,
  toggleRadio: async () => {},
  ownerMode: false,
  toggleOwnerMode: () => {},
});

const STREAM_BASE = 'https://radio.chadakoindigital.com/radio.mp3';
const OWNER_KEY = 'cdir_owner';

// 30s of bundled silence the player "parks" on whenever the stream isn't
// wanted. Why not just unload: on Android replace() with no uri is a no-op
// (the connection stays open), and on iOS a remote play with no item loaded
// never reaches JS. Parked on silence, the player keeps its lock-screen /
// Now Playing session, so a lock-screen or car play natively plays the
// silence; that surfaces in JS as status.playing, and we swap in a fresh
// stream (see the status effect). No network connection while parked.
const SILENCE = require('../assets/audio/silence.m4a');

// Watchdog: a live stream that stops advancing while we think it's playing
// is the "shows playing, no audio" state.
const WATCHDOG_TICK_MS = 2_000;
const STALL_MS = 8_000;
// First audio on a fresh connection can legitimately take a while (DNS,
// TLS, initial buffer) — give it longer before calling it a stall.
const INITIAL_STALL_MS = 20_000;
const MAX_RETRIES_PER_MIN = 3;

// Every start is a new connection: the t= param defeats any cached or
// half-open response, and the station never sees a resumed stale socket.
function freshStreamUrl(owner: boolean): string {
  const src = Platform.OS === 'web' ? 'appweb' : 'app';
  return `${STREAM_BASE}?src=${src}&t=${Date.now()}${owner ? '&owner=1' : ''}`;
}

async function fetchNowPlaying(): Promise<NowPlaying | null> {
  try {
    const url = Platform.OS === 'web'
      ? '/api/cdir'
      : 'https://radio.chadakoindigital.com/now.json';
    const res = await fetch(url);
    if (!res.ok) return null;
    const data = await res.json();
    return {
      title:  data.title  ?? '',
      artist: data.artist ?? '',
      album:  data.album  ?? '',
      artwork: data.artwork?.startsWith('http')
        ? data.artwork
        : data.artwork
          ? `https://radio.chadakoindigital.com${data.artwork}`
          : undefined,
    };
  } catch { return null; }
}

function lockScreenMetadata(np: NowPlaying | null) {
  return {
    title: np?.title || 'CDIR',
    artist: np?.artist || 'Chadakoin Digital Radio',
    albumTitle: np?.album || undefined,
    artworkUrl: np?.artwork,
  };
}

export function RadioProvider({ children }: { children: React.ReactNode }) {
  const [radioPlaying, setRadioPlaying] = useState(false);
  const [radioLoading, setRadioLoading] = useState(false);
  const [nowPlaying, setNowPlaying] = useState<NowPlaying | null>(null);
  const [ownerMode, setOwnerMode] = useState(false);
  // Bumped on foreground to restart polling — iOS suspends the interval.
  const [pollNonce, setPollNonce] = useState(0);
  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // Refs mirror state for timers and native callbacks that outlive a render.
  const radioPlayingRef = useRef(false);
  const nowPlayingRef = useRef<NowPlaying | null>(null);
  const ownerRef = useRef(false);
  const sourceRef = useRef<'none' | 'stream' | 'silence'>('none');
  // True once the current stream connection has actually produced audio.
  const startedRef = useRef(false);
  const lockScreenActiveRef = useRef(false);
  radioPlayingRef.current = radioPlaying;
  nowPlayingRef.current = nowPlaying;

  // Watchdog bookkeeping
  const lastTimeRef = useRef(0);
  const lastProgressAtRef = useRef(0);
  const progressedRef = useRef(false);
  const retryTimesRef = useRef<number[]>([]);

  // Player lives here at the root level — survives tab navigation. Created
  // with no source: handing it the stream URL at mount made iOS connect and
  // buffer immediately, which the station counted as a listener.
  const radioPlayer = useAudioPlayer(null);

  // Owner mode persists across launches; read once on mount.
  useEffect(() => {
    AsyncStorage.getItem(OWNER_KEY)
      .then(v => { ownerRef.current = v === '1'; setOwnerMode(v === '1'); })
      .catch(() => {});
  }, []);

  function toggleOwnerMode() {
    const next = !ownerRef.current;
    ownerRef.current = next;
    setOwnerMode(next);
    // Takes effect on the next play — the URL is built per start.
    (next ? AsyncStorage.setItem(OWNER_KEY, '1') : AsyncStorage.removeItem(OWNER_KEY)).catch(() => {});
  }

  // Fetch artwork on mount so it shows before the user hits play
  useEffect(() => {
    fetchNowPlaying().then(setNowPlaying).catch(() => {});
  }, []);

  useEffect(() => {
    if (radioPlaying) {
      fetchNowPlaying().then(setNowPlaying).catch(() => {});
      pollRef.current = setInterval(() => {
        fetchNowPlaying().then(setNowPlaying).catch(() => {});
      }, 15_000);
    } else {
      if (pollRef.current) { clearInterval(pollRef.current); pollRef.current = null; }
    }
    return () => { if (pollRef.current) { clearInterval(pollRef.current); pollRef.current = null; } };
  }, [radioPlaying, pollNonce]);

  // Lock screen / Control Center "now playing" card (native only — web
  // leaves this to the browser). Re-sent whenever the polled track changes.
  useEffect(() => {
    if (Platform.OS === 'web' || !radioPlaying || !lockScreenActiveRef.current) return;
    radioPlayer.updateLockScreenMetadata(lockScreenMetadata(nowPlaying));
  }, [nowPlaying, radioPlaying]);

  // iOS suspends JS (and the 15s poll) while the app is backgrounded, so
  // title/artwork go stale. On return: fetch now, restart the poll, and
  // re-send lock-screen metadata even if the fetch fails.
  useEffect(() => {
    const sub = AppState.addEventListener('change', state => {
      if (state !== 'active') return;
      fetchNowPlaying().then(np => {
        setNowPlaying(np);
        if (Platform.OS !== 'web' && radioPlayingRef.current && lockScreenActiveRef.current) {
          radioPlayer.updateLockScreenMetadata(lockScreenMetadata(np ?? nowPlayingRef.current));
        }
      }).catch(() => {});
      if (radioPlayingRef.current) setPollNonce(n => n + 1);
    });
    return () => sub.remove();
  }, []);

  function resetWatchdog() {
    lastTimeRef.current = 0;
    lastProgressAtRef.current = Date.now();
    progressedRef.current = false;
  }

  // Load a brand-new connection and play. Never resume an old live socket —
  // after a route change (car, charger) that's what produced "playing" with
  // no sound.
  function startStream() {
    startedRef.current = false;
    sourceRef.current = 'stream';
    resetWatchdog();
    radioPlayer.replace({ uri: freshStreamUrl(ownerRef.current) });
    radioPlayer.play();
  }

  // Deliberately paused, as opposed to stalled/buffering. iOS `paused` is
  // rate == 0 (a remote pause sets it, a stall doesn't); web is
  // media.paused. Android's `paused` is just !isPlaying — true while
  // buffering too — so there fall back to the buffering flag.
  function playerPaused(): boolean {
    if (Platform.OS === 'android') return !radioPlayer.playing && !radioPlayer.isBuffering;
    return radioPlayer.paused;
  }

  // Close the HTTP connection by swapping the stream out for local silence.
  function releaseStream() {
    startedRef.current = false;
    if (sourceRef.current !== 'stream') return;
    sourceRef.current = 'silence';
    // Pause first: replace() resumes the new source if the old one was
    // playing (web always, native if timeControlStatus was .playing), which
    // would start the silence and read as a remote resume. Skipped when
    // already paused so a remote pause doesn't also deactivate the iOS
    // session via the JS pause().
    if (!playerPaused()) radioPlayer.pause();
    radioPlayer.replace(SILENCE);
  }

  function stopRadio() {
    radioPlayer.pause();
    releaseStream();
    retryTimesRef.current = [];
    setRadioPlaying(false);
  }

  // Keep the in-app button honest when playback changes outside the app:
  // pause/play from the lock screen, or a phone call interrupting the
  // stream. Only treat "not playing" as a stop once the stream had actually
  // started — right after play() it's briefly not-playing while buffering.
  const status = useAudioPlayerStatus(radioPlayer);
  useEffect(() => {
    if (status.playing && sourceRef.current === 'silence') {
      // Remote play (lock screen, car reconnect, interruption ended) hit the
      // parked silence natively. Turn it into a fresh stream.
      setRadioPlaying(true);
      startStream();
    } else if (status.playing && sourceRef.current === 'stream') {
      startedRef.current = true;
      if (!radioPlaying) setRadioPlaying(true);
    } else if (!status.playing && radioPlaying && startedRef.current && playerPaused()) {
      // Remote pause, interruption, or headphones/car disconnect. Release
      // the connection right away rather than after a 60s grace: JS timers
      // don't run once iOS suspends a paused app, so a timer could leave the
      // socket open indefinitely — and any resume loads a fresh URL anyway,
      // so holding the old connection buys nothing.
      setRadioPlaying(false);
      releaseStream();
    }
    // currentTime is a dep because a remote resume hands off silence ->
    // stream with status.playing true throughout; without a re-run here
    // startedRef would never be set and a later remote pause would be missed.
  }, [status.playing, status.isBuffering, status.currentTime]);

  // Stall watchdog. Polls currentTime directly: on iOS the status events
  // come from a time observer that goes quiet exactly when audio stalls.
  useEffect(() => {
    if (!radioPlaying) return;
    const id = setInterval(() => {
      if (sourceRef.current !== 'stream') return;
      const now = Date.now();
      // Deliberately paused (not trying to play) isn't a stall — the status
      // effect handles pauses. Only a player stuck trying to play gets reloaded.
      if (playerPaused()) {
        lastProgressAtRef.current = now;
        return;
      }
      const t = radioPlayer.currentTime;
      if (t > lastTimeRef.current + 0.05) {
        lastTimeRef.current = t;
        lastProgressAtRef.current = now;
        progressedRef.current = true;
        return;
      }
      const limit = progressedRef.current ? STALL_MS : INITIAL_STALL_MS;
      if (now - lastProgressAtRef.current < limit) return;

      retryTimesRef.current = retryTimesRef.current.filter(x => now - x < 60_000);
      if (retryTimesRef.current.length >= MAX_RETRIES_PER_MIN) {
        stopRadio();
        return;
      }
      retryTimesRef.current.push(now);
      startStream();
    }, WATCHDOG_TICK_MS);
    return () => clearInterval(id);
  }, [radioPlaying]);

  async function toggleRadio() {
    if (radioLoading) return;
    if (radioPlaying) {
      stopRadio();
    } else {
      setRadioLoading(true);
      try {
        // shouldPlayInBackground keeps the stream going when the app is
        // minimized or the phone locks (pairs with UIBackgroundModes: audio
        // in app.json — iOS needs both). doNotMix: expo-audio defaults to
        // mixWithOthers, and iOS never makes a mixable session the "Now
        // Playing" app — so Plexamp/Music kept playing alongside CDIR and
        // kept owning the lock screen and Bluetooth car display.
        await setAudioModeAsync({ playsInSilentMode: true, shouldPlayInBackground: true, interruptionMode: 'doNotMix' });
        retryTimesRef.current = [];
        startStream();
        if (Platform.OS !== 'web') {
          // Activate once: each setActiveForLockScreen call re-adds native
          // remote-command targets, so repeat calls stacked duplicate
          // play/pause handlers. Later plays only refresh the metadata.
          if (lockScreenActiveRef.current) {
            radioPlayer.updateLockScreenMetadata(lockScreenMetadata(nowPlaying));
          } else {
            radioPlayer.setActiveForLockScreen(true, lockScreenMetadata(nowPlaying));
            lockScreenActiveRef.current = true;
          }
        }
        setRadioPlaying(true);
      } catch {
        setRadioPlaying(false);
        WebBrowser.openBrowserAsync('https://radio.chadakoindigital.com').catch(() => {});
      } finally {
        setRadioLoading(false);
      }
    }
  }

  return (
    <RadioContext.Provider value={{ radioPlaying, radioLoading, nowPlaying, toggleRadio, ownerMode, toggleOwnerMode }}>
      {children}
    </RadioContext.Provider>
  );
}

export function useRadio() {
  return useContext(RadioContext);
}
