// frontend/src/Operator.jsx
import React, { useState } from 'react';
import { gql, useMutation } from '@apollo/client';
import {
  Box,
  Button,
  TextField,
  Typography,
  Grid,
  CircularProgress,
  Paper,
  useTheme,
} from '@mui/material';

const SEND_SUB = gql`
  mutation sendSub(
    $outName: String!
    $outNumber: String!
    $inName: String!
    $inNumber: String!
  ) {
    sendSub(
      outName: $outName
      outNumber: $outNumber
      inName: $inName
      inNumber: $inNumber
    ) {
      id
      outName
      outNumber
      inName
      inNumber
      time
    }
  }
`;

export default function Operator() {
  const theme = useTheme();
  const [outName, setOutName] = useState('');
  const [outNumber, setOutNumber] = useState('');
  const [inName, setInName] = useState('');
  const [inNumber, setInNumber] = useState('');
  const [sendSub, { loading }] = useMutation(SEND_SUB);

  const trigger = async () => {
    if (!outName || !inName) {
      alert('Enter both names');
      return;
    }
    try {
      await sendSub({
        variables: {
          outName,
          outNumber: outNumber || '-',
          inName,
          inNumber: inNumber || '-',
        },
      });
      // optional: clear inputs is commented out, preserving original behavior
      // setOutName(''); setOutNumber(''); setInName(''); setInNumber('');
    } catch (e) {
      console.error(e);
      alert('Error sending');
    }
  };

  const clearInputs = () => {
    setOutName('');
    setOutNumber('');
    setInName('');
    setInNumber('');
  };

  return (
    <Paper
      elevation={8} // Higher elevation for prominence
      sx={{
        p: 4,
        m: 3,
        maxWidth: 600,
        mx: 'auto',
        borderRadius: theme.shape.borderRadius * 2,
        // Rely on theme.palette.background.paper for consistency
        backgroundColor: theme.palette.background.paper,
        // Subtle glow effect consistent with the dark preview aesthetic
        boxShadow: `0 10px 20px rgba(0,0,0,0.4), inset 0 1px 0 rgba(255, 255, 255, 0.05)`,
      }}
    >
      <Typography
        variant="h5"
        gutterBottom
        sx={{
          fontWeight: 'bold',
          mb: 3,
          // Use a subtle primary color for the title in dark mode
          color: theme.palette.primary.light,
        }}
      >
        ⚽ Substitution Operator Panel
      </Typography>

      <Grid container spacing={3}>
        {/* Player OUT section */}
        <Grid item xs={12}>
          <Box
            sx={{
              p: 2.5,
              borderRadius: theme.shape.borderRadius * 1.5,
              // Background to visually group the OUT fields
              backgroundColor: 'rgba(255, 0, 0, 0.08)',
              border: `1px solid ${theme.palette.error.dark}`,
              boxShadow: `0 0 10px rgba(255, 0, 0, 0.3)`,
            }}
          >
            <Typography
              variant="h6"
              color="error"
              sx={{ mb: 1.5, fontWeight: 700 }}
            >
              PLAYER OUT 🟥
            </Typography>
            <Grid container spacing={2}>
              <Grid item xs={8}>
                <TextField
                  fullWidth
                  required
                  label="Player OUT Name"
                  value={outName}
                  onChange={(e) => setOutName(e.target.value)}
                  placeholder="Name of the player leaving"
                  variant="filled" // Use filled variant for dark mode contrast
                  color="error"
                  InputLabelProps={{ shrink: true }}
                />
              </Grid>
              <Grid item xs={4}>
                <TextField
                  fullWidth
                  label="OUT Number"
                  value={outNumber}
                  onChange={(e) =>
                    setOutNumber(e.target.value.replace(/[^0-9]/g, ''))
                  } // Restrict to numbers
                  placeholder="Number"
                  variant="filled"
                  color="error"
                  InputLabelProps={{ shrink: true }}
                />
              </Grid>
            </Grid>
          </Box>
        </Grid>

        {/* Player IN section */}
        <Grid item xs={12}>
          <Box
            sx={{
              p: 2.5,
              borderRadius: theme.shape.borderRadius * 1.5,
              // Background to visually group the IN fields
              backgroundColor: 'rgba(0, 255, 0, 0.08)',
              border: `1px solid ${theme.palette.success.dark}`,
              boxShadow: `0 0 10px rgba(0, 255, 0, 0.3)`,
            }}
          >
            <Typography
              variant="h6"
              color="success.main"
              sx={{ mb: 1.5, fontWeight: 700 }}
            >
              PLAYER IN 🟢
            </Typography>
            <Grid container spacing={2}>
              <Grid item xs={8}>
                <TextField
                  fullWidth
                  required
                  label="Player IN Name"
                  value={inName}
                  onChange={(e) => setInName(e.target.value)}
                  placeholder="Name of the player entering"
                  variant="filled" // Use filled variant for dark mode contrast
                  color="success"
                  InputLabelProps={{ shrink: true }}
                />
              </Grid>
              <Grid item xs={4}>
                <TextField
                  fullWidth
                  label="IN Number"
                  value={inNumber}
                  onChange={(e) =>
                    setInNumber(e.target.value.replace(/[^0-9]/g, ''))
                  } // Restrict to numbers
                  placeholder="Number"
                  variant="filled"
                  color="success"
                  InputLabelProps={{ shrink: true }}
                />
              </Grid>
            </Grid>
          </Box>
        </Grid>
      </Grid>

      {/* Controls section */}
      <Box sx={{ mt: 4, display: 'flex', gap: 2, justifyContent: 'flex-end' }}>
        <Button
          variant="outlined"
          // Using a consistent secondary color for "Clear"
          color="secondary"
          onClick={clearInputs}
          disabled={loading}
          sx={{
            fontWeight: 600,
          }}
        >
          Clear
        </Button>
        <Button
          variant="contained"
          // Primary color for the main action
          color="primary"
          onClick={trigger}
          disabled={loading || !outName || !inName}
          startIcon={
            loading ? <CircularProgress size={20} color="inherit" /> : null
          }
          sx={{
            fontWeight: 700,
            py: 1.2,
          }}
        >
          {loading ? 'Sending...' : 'Trigger Substitution'}
        </Button>
      </Box>
    </Paper>
  );
}
