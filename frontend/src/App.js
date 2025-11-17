// App.jsx
import { useEffect, useRef, useState } from "react";
import Operator from "./Operator";
import {
  AppBar,
  Toolbar,
  Typography,
  Container,
  Grid,
  Paper,
  Box,
  CssBaseline,
} from "@mui/material";

const DESIGN_WIDTH = 1280;
const DESIGN_HEIGHT = 720;

export default function App() {
  const previewRef = useRef(null);
  const [scale, setScale] = useState(0.4375);

  useEffect(() => {
    const container = previewRef.current;

    if (!container) return;

    const updateScale = () => {
      const containerWidth = container.clientWidth;
      if (!containerWidth) return;

      const newScale = Math.min(1, containerWidth / DESIGN_WIDTH);
      setScale(newScale);
    };

    updateScale();

    const obs = new ResizeObserver(updateScale);
    obs.observe(container);

    return () => obs.disconnect();
  }, []);

  return (
    <>
      <CssBaseline />

      <AppBar position="static">
        <Toolbar>
          <Typography variant="h6">Substitution Operator Dashboard</Typography>
        </Toolbar>
      </AppBar>

      <Container maxWidth="xl" sx={{ mt: 3 }}>
        <Grid container spacing={2}>
          
          {/* Left Panel — Operator */}
          <Grid item xs={12} md={3}>
            <Paper sx={{ p: 2 }}>
              <Operator />
            </Paper>
          </Grid>

          {/* Right Panel — Iframe Preview */}
          <Grid item xs={12} md={9}>
            <Paper sx={{ p: 2 }}>
              <Typography variant="subtitle1" sx={{ mb: 1 }}>
                Preview / Iframe
              </Typography>

              <Box
                ref={previewRef}
                sx={{
                  width: "500%",
                  height: 500,
                  overflow: "hidden",
                //   border: "1px solid #ddd",
                  borderRadius: 1,
                  position: "relative",
                }}
              >
                <iframe
                  title="embed"
                  src="/embed"
                  style={{
                    position: "absolute",
                    width: DESIGN_WIDTH,
                    height: DESIGN_HEIGHT,
                    border: "none",
                    transform: `scale(${scale})`,
                    transformOrigin: "0 0",
                  }}
                />
              </Box>
            </Paper>
          </Grid>

        </Grid>
      </Container>
    </>
  );
}
