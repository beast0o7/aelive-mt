// frontend/src/LottieCaption.jsx
import React, { useEffect, useRef, useState } from 'react';
import lottie from 'lottie-web';
import PropTypes from 'prop-types';
import { Box, useTheme } from '@mui/material';

/**
 * LottieCaption — forces playback of the full frame range using playSegments,
 * sets speed=1, and hides only after final frame is reached.
 * Variable names kept unchanged.
 */

/**
 * Layer-aware mapping: replace text inside layers based on layer names.
 * - layers with names containing "PlayersOn" -> inName / inNumber
 * - layers with names containing "PlayersOff" -> outName / outNumber
 * - fallback heuristics for names containing "name"/"number"/"strSecondName"
 *
 * Returns approx number of changes performed.
 */
function applyPerLayerMapping(animationData, event) {
  if (!animationData) return 0;
  let changed = 0;

  const setTextOnLayer = (layer, newText) => {
    if (!layer || !layer.t || !Array.isArray(layer.t.d?.k)) return;
    layer.t.d.k.forEach((k) => {
      if (k.s && typeof k.s.t === 'string') {
        if (k.s.t !== newText) {
          k.s.t = newText;
          changed++;
        }
      }
    });
  };

  const setNumberOnLayer = (layer, newNum) => {
    if (!layer || !layer.t || !Array.isArray(layer.t.d?.k)) return;
    layer.t.d.k.forEach((k) => {
      if (k.s && typeof k.s.t === 'string') {
        if (/^\s*\d+\s*$/.test(k.s.t)) {
          if (k.s.t !== String(newNum)) {
            k.s.t = String(newNum);
            changed++;
          }
        }
      }
    });
  };

  const processLayer = (layer) => {
    if (!layer) return;
    const name = (layer.nm || layer.cl || '').toString();
    const lname = name.toLowerCase();

    // explicit matches first
    if (
      lname.includes('playerson') ||
      lname.includes('players_on') ||
      lname.includes('players.on') ||
      lname.includes('players on')
    ) {
      if (event.inName) setTextOnLayer(layer, event.inName);
      if (event.inNumber) setNumberOnLayer(layer, event.inNumber);
      return;
    }
    if (
      lname.includes('playersoff') ||
      lname.includes('players_off') ||
      lname.includes('players.off') ||
      lname.includes('players off')
    ) {
      if (event.outName) setTextOnLayer(layer, event.outName);
      if (event.outNumber) setNumberOnLayer(layer, event.outNumber);
      return;
    }

    // AE common name patterns
    if (
      lname.includes('strsecondname') ||
      lname.includes('secondname') ||
      lname.includes('second_name') ||
      lname.includes('name')
    ) {
      if (lname.includes('on')) {
        if (event.inName) setTextOnLayer(layer, event.inName);
      } else if (lname.includes('off')) {
        if (event.outName) setTextOnLayer(layer, event.outName);
      } else {
        // if uncertain, do not override numeric judgment — prefer inName if available
        if (event.inName) setTextOnLayer(layer, event.inName);
      }
      return;
    }

    if (
      lname.includes('shirt') ||
      lname.includes('number') ||
      lname.includes('jersey')
    ) {
      if (lname.includes('on')) {
        if (event.inNumber) setNumberOnLayer(layer, event.inNumber);
      } else if (lname.includes('off')) {
        if (event.outNumber) setNumberOnLayer(layer, event.outNumber);
      } else {
        // fallback: set both to inNumber if present
        if (event.inNumber) setNumberOnLayer(layer, event.inNumber);
      }
      return;
    }
  };

  // top-level layers
  if (Array.isArray(animationData.layers)) {
    animationData.layers.forEach(processLayer);
  }

  // assets comps
  if (Array.isArray(animationData.assets)) {
    animationData.assets.forEach((asset) => {
      if (Array.isArray(asset.layers)) {
        asset.layers.forEach(processLayer);
      }
    });
  }

  return changed;
}

/**
 * Safe global token replacement for explicit tokens only:
 * - {PlayerInName}, {PlayerOutName}, {PlayerInNumber}, {PlayerOutNumber}
 *
 * This will only replace those exact token strings (case-insensitive).
 * Returns number of replacements performed.
 */
function replaceTokenStrings(animationData, event) {
  if (!animationData) return 0;
  const tokens = [
    { rx: /\{PlayerInName\}/gi, val: event.inName },
    { rx: /\{PlayerOutName\}/gi, val: event.outName },
    {
      rx: /\{PlayerInNumber\}/gi,
      val:
        event.inNumber !== undefined && event.inNumber !== null
          ? String(event.inNumber)
          : '',
    },
    {
      rx: /\{PlayerOutNumber\}/gi,
      val:
        event.outNumber !== undefined && event.outNumber !== null
          ? String(event.outNumber)
          : '',
    },
  ];

  let replaced = 0;

  const walk = (node) => {
    if (Array.isArray(node)) {
      for (let i = 0; i < node.length; i++) {
        const v = node[i];
        if (typeof v === 'string') {
          let nv = v;
          // eslint-disable-next-line
          tokens.forEach((t) => {
            if (t.val !== undefined && t.val !== null && t.val !== '') {
              const newStr = nv.replace(t.rx, t.val);
              if (newStr !== nv) {
                nv = newStr;
                replaced++;
              }
            }
          });
          if (nv !== v) node[i] = nv;
        } else if (typeof v === 'object' && v !== null) {
          walk(v);
        }
      }
      return;
    }
    if (node && typeof node === 'object') {
      Object.keys(node).forEach((k) => {
        const v = node[k];
        if (typeof v === 'string') {
          let nv = v;
          tokens.forEach((t) => {
            if (t.val !== undefined && t.val !== null && t.val !== '') {
              const newStr = nv.replace(t.rx, t.val);
              if (newStr !== nv) {
                nv = newStr;
                replaced++;
              }
            }
          });
          if (nv !== v) node[k] = nv;
        } else {
          walk(v);
        }
      });
    }
  };

  walk(animationData);
  return replaced;
}

export default function LottieCaption({
  event,
  visible,
  animationPath = '/lottie/substitution.json',
  autoHideMs = 10000,
  className = '',
}) {
  const theme = useTheme();
  const containerRef = useRef(null);
  const animRef = useRef(null);
  const baseJsonRef = useRef(null);
  const animationDurationMsRef = useRef(null);
  const hideTimerRef = useRef(null);
  const completeHandlerRef = useRef(null);
  const domLoadedHandlerRef = useRef(null);
  const enterFrameHandlerRef = useRef(null);
  const [internalVisible, setInternalVisible] = useState(false);

  // Load base JSON once and compute duration (ms)
  useEffect(() => {
    let mounted = true;
    fetch(animationPath)
      .then((r) => {
        if (!r.ok) throw new Error('Failed to fetch Lottie JSON');
        return r.json();
      })
      .then((json) => {
        if (!mounted) return;
        baseJsonRef.current = json;

        // compute duration from op/ip/fr if available
        try {
          const fr = Number(json.fr) || null;
          const op = Number(json.op) || null;
          const ip = Number(json.ip) || 0;
          if (fr && op) {
            const secs = (op - ip) / fr;
            animationDurationMsRef.current = Math.max(
              0,
              Math.round(secs * 1000)
            );
          } else {
            animationDurationMsRef.current = null;
          }
        } catch (e) {
          animationDurationMsRef.current = null;
        }

        // initial load (unaltered)
        try {
          animRef.current = lottie.loadAnimation({
            container: containerRef.current,
            renderer: 'svg',
            loop: false,
            autoplay: true,
            animationData: json,
            rendererSettings: { preserveAspectRatio: 'xMidYMid meet' },
          });
        } catch (e) {
          console.warn('Initial lottie.loadAnimation failed', e);
        }
      })
      .catch((err) => {
        console.warn('Lottie fetch error', err);
      });

    return () => {
      mounted = false;
      // cleanup all handlers/timers
      clearTimeout(hideTimerRef.current);
      try {
        if (animRef.current && domLoadedHandlerRef.current) {
          animRef.current.removeEventListener(
            'DOMLoaded',
            domLoadedHandlerRef.current
          );
        }
        if (animRef.current && completeHandlerRef.current) {
          animRef.current.removeEventListener(
            'complete',
            completeHandlerRef.current
          );
        }
        if (animRef.current && enterFrameHandlerRef.current) {
          animRef.current.removeEventListener(
            'enterFrame',
            enterFrameHandlerRef.current
          );
        }
        animRef.current?.destroy();
      } catch (e) {}
    };
  }, [animationPath]);

  // Play and replace JSON when event is triggered; hide when final frame reached
  useEffect(() => {
    // aggressively clear previous timers/listeners
    clearTimeout(hideTimerRef.current);
    try {
      if (animRef.current && domLoadedHandlerRef.current) {
        animRef.current.removeEventListener(
          'DOMLoaded',
          domLoadedHandlerRef.current
        );
        domLoadedHandlerRef.current = null;
      }
      if (animRef.current && completeHandlerRef.current) {
        animRef.current.removeEventListener(
          'complete',
          completeHandlerRef.current
        );
        completeHandlerRef.current = null;
      }
      if (animRef.current && enterFrameHandlerRef.current) {
        animRef.current.removeEventListener(
          'enterFrame',
          enterFrameHandlerRef.current
        );
        enterFrameHandlerRef.current = null;
      }
    } catch (e) {
      // ignore
    }

    if (event && visible) {
      setInternalVisible(true);

      const base = baseJsonRef.current;
      if (!base) {
        // base not loaded yet; effect will re-run
        const t = setTimeout(() => {}, 50);
        return () => clearTimeout(t);
      }

      // deep copy base JSON
      const jsonCopy = JSON.parse(JSON.stringify(base));

      // 1) best-effort layer-aware mapping to ensure IN/OUT are different
      const layerChanged = applyPerLayerMapping(jsonCopy, event);
      // 2) explicit token replacement fallback for {PlayerInName} etc.
      const tokenReplaced = replaceTokenStrings(jsonCopy, event);

      console.info(
        '[LottieCaption] applyPerLayerMapping changed =',
        layerChanged,
        'tokenReplaced =',
        tokenReplaced
      );

      // destroy previous animation
      try {
        animRef.current?.destroy();
      } catch (e) {}

      // load modified JSON
      try {
        animRef.current = lottie.loadAnimation({
          container: containerRef.current,
          renderer: 'svg',
          loop: false,
          autoplay: true,
          animationData: jsonCopy,
          rendererSettings: { preserveAspectRatio: 'xMidYMid meet' },
        });
      } catch (e) {
        console.warn('Lottie reload failed', e);
      }

      // on DOMLoaded -> play full frame range and attach listeners
      const onDomLoaded = () => {
        try {
          // force speed 1 again
          if (typeof animRef.current.setSpeed === 'function')
            animRef.current.setSpeed(1);

          // diagnostic logs to help us debug
          const runtimeTotalFrames = Math.floor(
            animRef.current.totalFrames || 0
          );
          const jsonOp = base && base.op ? Number(base.op) : null;
          const jsonIp = base && base.ip ? Number(base.ip) : 0;
          console.info('[LottieCaption] onDomLoaded diagnostics:', {
            runtimeTotalFrames,
            jsonOp,
            jsonIp,
            animationDurationMs: animationDurationMsRef.current,
          });

          // compute play segment using JSON op/ip (use op if present; otherwise fallback to runtime totalFrames)
          let startFrame = jsonIp || 0;
          let endFrame = jsonOp
            ? jsonOp
            : runtimeTotalFrames > 0
            ? runtimeTotalFrames - 1
            : -1;

          if (endFrame <= startFrame && runtimeTotalFrames > 0) {
            endFrame = runtimeTotalFrames - 1;
          }

          if (endFrame >= 0) {
            try {
              console.info('[LottieCaption] forcing playSegments:', [
                startFrame,
                endFrame,
              ]);
              animRef.current.playSegments([startFrame, endFrame], true);
            } catch (segErr) {
              console.warn(
                '[LottieCaption] playSegments failed, falling back to goToAndPlay',
                segErr
              );
              animRef.current.goToAndPlay(startFrame, true);
            }
          } else {
            animRef.current.goToAndPlay(0, true);
          }
        } catch (e) {
          console.warn('[LottieCaption] onDomLoaded play error', e);
          try {
            animRef.current.goToAndPlay(0, true);
          } catch (err) {}
        }

        // ENTER FRAME handler: hide only when final frame reached
        const onEnterFrame = () => {
          try {
            const currentFrame = Math.floor(animRef.current.currentFrame || 0);
            const totalFrames = Math.floor(
              animRef.current.totalFrames || (base.op ? Number(base.op) : 0)
            );
            if (totalFrames > 0 && currentFrame >= totalFrames - 1) {
              setTimeout(() => setInternalVisible(false), 120);

              // cleanup listeners/timers
              try {
                if (animRef.current && enterFrameHandlerRef.current) {
                  animRef.current.removeEventListener(
                    'enterFrame',
                    enterFrameHandlerRef.current
                  );
                  enterFrameHandlerRef.current = null;
                }
                if (animRef.current && completeHandlerRef.current) {
                  animRef.current.removeEventListener(
                    'complete',
                    completeHandlerRef.current
                  );
                  completeHandlerRef.current = null;
                }
                clearTimeout(hideTimerRef.current);
              } catch (e) {}
            }
          } catch (err) {
            // swallow — non-critical
          }
        };

        enterFrameHandlerRef.current = onEnterFrame;
        try {
          animRef.current.addEventListener('enterFrame', onEnterFrame);
        } catch (e) {
          // if addEventListener fails, we'll fall back to 'complete' + timer below
        }

        // COMPLETE handler (backup)
        const onComplete = () => {
          console.info('[LottieCaption] complete event fired');
          setTimeout(() => setInternalVisible(false), 120);
          try {
            if (animRef.current && enterFrameHandlerRef.current) {
              animRef.current.removeEventListener(
                'enterFrame',
                enterFrameHandlerRef.current
              );
              enterFrameHandlerRef.current = null;
            }
          } catch (e) {}
        };

        completeHandlerRef.current = onComplete;
        try {
          animRef.current.addEventListener('complete', onComplete);
        } catch (e) {}
      };

      domLoadedHandlerRef.current = onDomLoaded;
      try {
        animRef.current.addEventListener('DOMLoaded', onDomLoaded);
      } catch (e) {
        // if DOMLoaded is not available, schedule immediate play + handlers
        setTimeout(() => {
          try {
            if (typeof animRef.current.setSpeed === 'function')
              animRef.current.setSpeed(1);
            const totalFrames = Math.floor(
              animRef.current.totalFrames || (base.op ? Number(base.op) : 0)
            );
            if (totalFrames > 0) {
              try {
                animRef.current.playSegments([0, totalFrames - 1], true);
              } catch {
                animRef.current.goToAndPlay(0, true);
              }
            } else {
              animRef.current.goToAndPlay(0, true);
            }
          } catch (err) {
            try {
              animRef.current.play();
            } catch {}
          }
        }, 40);
      }

      // fallback timer if enterFrame/complete never fire
      const durationMs = animationDurationMsRef.current;
      const bufferMs = 300;
      const finalHideMs = durationMs
        ? Math.max(autoHideMs, durationMs + bufferMs)
        : autoHideMs;
      hideTimerRef.current = setTimeout(() => {
        setInternalVisible(false);
        try {
          if (animRef.current && enterFrameHandlerRef.current) {
            animRef.current.removeEventListener(
              'enterFrame',
              enterFrameHandlerRef.current
            );
            enterFrameHandlerRef.current = null;
          }
          if (animRef.current && completeHandlerRef.current) {
            animRef.current.removeEventListener(
              'complete',
              completeHandlerRef.current
            );
            completeHandlerRef.current = null;
          }
        } catch (e) {}
      }, finalHideMs + 400);
    } else {
      setInternalVisible(false);
      try {
        animRef.current?.stop();
      } catch (e) {}
    }

    return () => {
      clearTimeout(hideTimerRef.current);
    };
  }, [event, visible, autoHideMs]);

  return (
    <Box
      className={`lottie-caption-root ${className}`}
      sx={{
        width: '100%',
        height: '100%',
        position: 'relative',
        overflow: 'hidden',
        pointerEvents: 'none',
        // Add MUI theme-aware styles for transitions (replacing inline styles and CSS)
        '&[aria-hidden="true"]': {
          opacity: 0,
          transform: 'translateY(-8px)',
          transition: theme.transitions.create(['transform', 'opacity'], {
            duration: 180,
            easing: theme.transitions.easing.easeOut,
          }),
        },
        '&[aria-hidden="false"]': {
          opacity: 1,
          transform: 'translateY(0)',
          transition: theme.transitions.create(['transform', 'opacity'], {
            duration: 220,
            easing: theme.transitions.easing.easeOut,
          }),
        },
      }}
      aria-hidden={!internalVisible}
    >
      <Box ref={containerRef} sx={{ width: '100%', height: '100%' }} />
      {/* DEBUG: Download Loaded Lottie JSON */}

      {/* {event && internalVisible && (
        <Box
          sx={{
            position: 'absolute',
            inset: 0,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: theme.spacing(1.5), // Use theme spacing
            pointerEvents: 'none',
          }}
        > */}
      {/* OUT Player Display */}

      {/* IN Player Display */}
      {/* </Box>
      )} */}

      {/* The transition CSS is replaced by the `sx` prop on the root Box component */}
    </Box>
  );
}

LottieCaption.propTypes = {
  event: PropTypes.shape({
    id: PropTypes.any,
    outName: PropTypes.string,
    outNumber: PropTypes.oneOfType([PropTypes.string, PropTypes.number]),
    inName: PropTypes.string,
    inNumber: PropTypes.oneOfType([PropTypes.string, PropTypes.number]),
    time: PropTypes.any,
  }),
  visible: PropTypes.bool,
  animationPath: PropTypes.string,
  autoHideMs: PropTypes.number,
  className: PropTypes.string,
};

LottieCaption.defaultProps = {
  event: null,
  visible: false,
  animationPath: '/lottie/substitution.json',
  autoHideMs: 10000,
  className: '',
};
