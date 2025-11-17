// frontend/src/EmbedIframe.jsx
import React, { useEffect, useRef, useState } from 'react';
import { gql, useSubscription } from '@apollo/client';
import LottieCaption from './LottieCaption';
import { Box, Typography, useTheme, keyframes } from '@mui/material';

// --- GraphQL Subscription Definition ---
const SUB = gql`
  subscription {
    subEvent {
      id
      outName
      outNumber
      inName
      inNumber
      time
    }
  }
`;

// Define custom keyframes for the pulse animation using MUI's utility
const pulseCustom = keyframes`
  0% { transform: scale(1); opacity: 1; }
  50% { transform: scale(1.04); opacity: 0.9; }
  100% { transform: scale(1); opacity: 1; }
`;

export default function EmbedIframe() {
  const theme = useTheme();
  const [queue, setQueue] = useState([]);
  const [current, setCurrent] = useState(null);
  const [visible, setVisible] = useState(false);
  const [status, setStatus] = useState('connecting'); // connecting | connected | error
  const hideTimerRef = useRef(null);
  const DISPLAY_MS = 10000; // 10 seconds
  const mountedRef = useRef(true);

  // --- Subscription: push events into queue ---
  useSubscription(SUB, {
    onSubscriptionData: ({ subscriptionData }) => {
      const evt = subscriptionData.data?.subEvent;
      if (evt) {
        setQueue((q) => [...q, evt]);
        setStatus('connected');
      }
    },
    onError: (err) => {
      console.error('Subscription error', err);
      setStatus('error');
    },
  });

  // --- Process queue ---
  useEffect(() => {
    if (!current && queue.length > 0) {
      const [next, ...rest] = queue;
      setQueue(rest);
      showEvent(next);
    }
  }, [queue, current]);

  // --- show a substitution event ---
  function showEvent(evt) {
    clearTimeout(hideTimerRef.current);
    setCurrent(evt);
    setVisible(true);

    hideTimerRef.current = setTimeout(() => {
      setVisible(false);
      // give CSS transition time then clear current
      setTimeout(() => setCurrent(null), 220);
    }, DISPLAY_MS);
  }

  // --- postMessage control interface (for parent operator or OBS) ---
  useEffect(() => {
    function onMessage(e) {
      // optional: validate e.origin when in production
      const data = e?.data;
      if (!data || typeof data !== 'object') return;
      if (data.type === 'hide') {
        clearTimeout(hideTimerRef.current);
        setVisible(false);
        setTimeout(() => setCurrent(null), 220);
      } else if (data.type === 'clear') {
        clearTimeout(hideTimerRef.current);
        setQueue([]);
        setVisible(false);
        setTimeout(() => setCurrent(null), 220);
      } else if (data.type === 'show-now' && data.event) {
        // immediate show
        clearTimeout(hideTimerRef.current);
        // keep queue intact
        showEvent(data.event);
      }
    }
    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, []);

  // --- Setup for OBS/Embed (transparent background) ---
  useEffect(() => {
    // set body background transparent (important for OBS browser source)
    try {
      document.documentElement.style.background = 'transparent';
      document.body.style.background = 'transparent';
      // allow clicks in preview (developer friendly) — for OBS you'd set pointer-events:none
      document.body.style.pointerEvents = 'auto';
      document.documentElement.classList.add('embed');
    } catch (e) {}
    return () => {
      mountedRef.current = false;
    };
  }, []);

  // --- cleanup timers ---
  useEffect(() => {
    return () => clearTimeout(hideTimerRef.current);
  }, []);

  // --- Helper for Preview Chip styling (Material UI-based) ---
  const PreviewChip = ({ kind, name, number }) => {
    const isOut = kind === 'OUT';
    // OUT: Red/Maroon style
    const outStyles = {
      bgcolor: 'rgba(239, 68, 68, 0.1)', // red-500/10
      color: 'rgb(254, 202, 202)', // red-100
      boxShadow:
        '0 10px 15px -3px rgba(239, 68, 68, 0.1), 0 4px 6px -2px rgba(239, 68, 68, 0.05)', // Custom shadow based on red-500/10
      alignItems: 'flex-start',
    };
    // IN: Green style
    const inStyles = {
      bgcolor: 'rgba(34, 197, 94, 0.1)', // green-500/10
      color: 'rgb(220, 252, 231)', // green-100
      boxShadow:
        '0 10px 15px -3px rgba(34, 197, 94, 0.1), 0 4px 6px -2px rgba(34, 197, 94, 0.05)', // Custom shadow based on green-500/10
      alignItems: 'flex-end',
      textAlign: 'right',
    };

    return (
      <Box
        sx={{
          minWidth: '120px',
          maxWidth: 'xs',
          p: 1.5,
          borderRadius: 2, // rounded-xl
          display: 'flex',
          flexDirection: 'column',
          transition: theme.transitions.create('all', { duration: 300 }),
          ...theme.typography.inter, // Assuming 'inter' is set in theme or can be omitted
          ...(isOut ? outStyles : inStyles),
        }}
      >
        <Typography
          variant="caption"
          sx={{
            opacity: 0.8,
            textTransform: 'uppercase',
            letterSpacing: '0.1em',
            fontWeight: 'semibold',
          }}
        >
          {kind}
        </Typography>
        <Typography
          variant="h6"
          component="div"
          sx={{
            fontWeight: 800, // font-extrabold
            mt: 0.5,
            textAlign: isOut ? 'left' : 'right',
          }}
        >
          {name || '—'}
        </Typography>
        <Typography variant="body2" sx={{ opacity: 0.9, mt: 0.5 }}>
          #{number || '—'}
        </Typography>
      </Box>
    );
  };

  // --- Main Component Render ---
  return (
    <Box
      sx={{
        width: '100vw',
        height: '100vh',
        minWidth: '1280px',
        minHeight: '720px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        overflow: 'hidden',
        color: 'white',
        // Custom background for the "preview" area - OBS source should be transparent
        background:
          'radial-gradient(1200px 600px at 50% 20%, rgba(255,255,255,0.02), rgba(0,0,0,0.6)), linear-gradient(180deg,#061021 0%, #03111b 100%)',
        // Media query conversion from Tailwind:
        [theme.breakpoints.down('lg')]: {
          '& .gc-card': {
            width: '96% !important',
            height: 'auto !important',
            flexDirection: 'column',
            gap: theme.spacing(1.25), // gap-3
            padding: theme.spacing(1),
          },
        },
      }}
    >
      {/* Center card */}
      <Box
        className="gc-card"
        sx={{
          width: '1100px',
          maxWidth: '92%',
          height: '600px',
          borderRadius: '18px',
          position: 'relative',
          display: 'flex',
          flexDirection: { xs: 'column', md: 'row' },
          alignItems: 'stretch',
          overflow: 'hidden',
          border: '1px solid rgba(255,255,255,0.05)',
          transform: 'translateY(-8px)', // transform -translate-y-2 (2px * 4 = 8px)
          boxShadow:
            '0 30px 60px rgba(2,6,23,0.6), inset 0 1px 0 rgba(255,255,255,0.02)',
          background:
            'linear-gradient(180deg, rgba(255,255,255,0.02), rgba(255,255,255,0.01))',
        }}
      >
        {/* Left preview / branding column */}
        <Box
          sx={{
            width: { xs: '100%', md: '320px' }, // md:w-80 (320px)
            p: 2.5, // p-5
            display: 'flex',
            flexDirection: 'column',
            gap: 1.5, // gap-3
            alignItems: 'flex-start',
            justifyContent: 'center',
            background:
              'linear-gradient(180deg, rgba(255,255,255,0.01), rgba(255,255,255,0.005))',
          }}
        >
          {/* Logo and Title */}
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
            <Box
              sx={{
                width: '58px',
                height: '58px',
                borderRadius: 2, // rounded-xl
                background:
                  'linear-gradient(to bottom right, #00BFFF, #8A2BE2)', // sky-500 to purple-600
                boxShadow: (theme) =>
                  `0 10px 15px -3px var(--tw-shadow-color), 0 4px 6px -2px var(--tw-shadow-color)`,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: 'white',
                fontWeight: 800, // font-extrabold
                fontSize: '1.25rem',
                letterSpacing: '-0.05em', // tracking-tighter
              }}
            >
              GX
            </Box>
            <Box sx={{ color: 'rgb(220, 252, 255)' }}>
              <Typography variant="body1" sx={{ fontWeight: 700 }}>
                Live Graphics
              </Typography>
              <Typography variant="body2" sx={{ opacity: 0.8 }}>
                Substitution captions • Realtime
              </Typography>
            </Box>
          </Box>

          {/* Preview chips */}
          <Box sx={{ display: 'flex', gap: 1.5, mt: 1.5 }}>
            <PreviewChip
              kind="OUT"
              name={current ? current.outName : '—'}
              number={current ? current.outNumber : '—'}
            />
            <PreviewChip
              kind="IN"
              name={current ? current.inName : '—'}
              number={current ? current.inNumber : '—'}
            />
          </Box>

          {/* Timestamp + small help text */}
          <Typography
            variant="body2"
            sx={{ mt: 1, color: 'rgba(147, 197, 253, 0.8)' }}
          >
            {current
              ? `Event time: ${new Date(current.time).toLocaleTimeString()}`
              : 'Waiting for events...'}
          </Typography>
        </Box>

        {/* Visual divider */}
        <Box
          sx={{
            width: { xs: '100%', md: '1px' },
            height: { xs: '1px', md: 'auto' },
            background:
              'linear-gradient(180deg, rgba(255,255,255,0.02), rgba(0,0,0,0.25))',
          }}
        />

        {/* Right content area — Lottie container */}
        <Box
          sx={{
            flexGrow: 1,
            position: 'relative',
            display: 'flex',
            // 💡 Ensure the parent of LottieCaption is centered
            alignItems: 'center',
            justifyContent: 'center',
            p: 2.5, // p-5
          }}
        >
          {/* Subtle backdrop/plate */}
          <Box
            sx={{
              position: 'absolute',
              inset: 2.5, // inset-5
              borderRadius: 2, // rounded-xl
              pointerEvents: 'none',
              background:
                'linear-gradient(180deg, rgba(255,255,255,0.006), rgba(0,0,0,0.35))',
              boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.02)',
            }}
          />

          <Box
            sx={{
              width: '100%',
              height: '100%',
              maxWidth: 'none',

              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',

              zIndex: 10,
            }}
          >
            <LottieCaption
              event={current}
              visible={visible}
              animationPath="/lottie/substitution.json"
              className="lc-centered"
            />
          </Box>

          {/* Status badge (bottom-left of the right content area) */}
          <Box
            sx={{
              position: 'absolute',
              left: theme.spacing(3.5),
              bottom: theme.spacing(2.5),
              pointerEvents: 'none',
            }}
          >
            <Box
              aria-hidden
              sx={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 1,
                px: 1.5,
                py: 0.75,
                borderRadius: 4, // rounded-full
                color: 'white',
                fontSize: '0.875rem', // text-sm
                fontWeight: 700, // font-bold
                boxShadow: theme.shadows[4],
                backgroundColor: 'black', // fallback
                transition: theme.transitions.create('all', { duration: 300 }),
                // Conditional styles for status
                ...(status === 'connected' && {
                  background: 'linear-gradient(to right, #10B981, #06B6D4)', // emerald-500 to cyan-500
                }),
                ...(status === 'connecting' && {
                  background: 'linear-gradient(to right, #2563EB, #06B6D4)', // blue-600 to cyan-600
                  animation: `${pulseCustom} 1800ms infinite`,
                }),
                ...(status === 'error' && {
                  background: 'linear-gradient(to right, #DC2626, #F97316)', // red-600 to orange-500
                }),
              }}
            >
              <Box
                sx={{
                  width: 10,
                  height: 10,
                  borderRadius: '50%',
                  display: 'inline-block',
                  boxShadow: theme.shadows[2],
                  // Conditional background for inner circle
                  ...(status === 'connected' && { bgcolor: '#34D399' }), // emerald-400
                  ...(status === 'connecting' && { bgcolor: '#60A5FA' }), // blue-400
                  ...(status === 'error' && { bgcolor: '#F87171' }), // red-400
                }}
              />
              <Typography
                variant="body2"
                component="span"
                sx={{
                  textTransform: 'uppercase',
                  letterSpacing: '0.1em',
                  fontWeight: 700,
                }}
              >
                {status}
              </Typography>
            </Box>
          </Box>
        </Box>
      </Box>

      {/* subtle footer text */}
      <Typography
        variant="caption"
        sx={{
          position: 'absolute',
          bottom: theme.spacing(1.5),
          right: theme.spacing(2.5),
          color: 'rgba(255,255,255,0.2)',
        }}
      >
        Graphics Engine • preview mode
      </Typography>

      {/* Removed the custom <style> block as the pulse animation is now defined via MUI's keyframes and applied via sx */}
    </Box>
  );
}
