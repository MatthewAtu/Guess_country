import './homepage.css';
import { useState, useRef, useEffect } from 'react';
import geoUrl from "../assets/custom.geo.json";
import { geoOrthographic, geoPath, geoGraticule10, geoContains } from "d3-geo";

const SIZE = 600;          // canvas size in CSS pixels
const SCALE = 250;         // fixed zoom
const SENSITIVITY = 0.25;  // degrees per pixel dragged
const FRICTION = 0.95;     // closer to 1 = longer glide

const features = geoUrl.features;
const graticule = geoGraticule10();
const sphere = { type: "Sphere" };

const OCEAN = "#cfe8ff";
const LAND = "#000";
const SELECTED = "#e4572e";

function Homepage({lastguesses}){
    const canvasRef = useRef(null);
    const projection = useRef(
        geoOrthographic().scale(SCALE).translate([SIZE / 2, SIZE / 2]).rotate([0, -20, 0])
    );
    const selectedRef = useRef(null);
    const drawFrame = useRef(null);
    const inertiaFrame = useRef(null);
    const velocity = useRef({ x: 0, y: 0 });
    const dragDistance = useRef(0);
    const [selected, setSelected] = useState(null);


    const draw = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    const dpr = window.devicePixelRatio || 1;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, SIZE, SIZE);

    const path = geoPath(projection.current, ctx);

    // ocean
    ctx.beginPath();
    path(sphere);
    ctx.fillStyle = OCEAN;
    ctx.fill();

    // graticule
    ctx.beginPath();
    path(graticule);
    ctx.strokeStyle = "rgba(255,255,255,0.5)";
    ctx.lineWidth = 0.5;
    ctx.stroke();

    // countries
    ctx.lineWidth = 0.5;
    ctx.strokeStyle = "#fff";
    for (const f of features) {
      ctx.beginPath();
      path(f);
      ctx.fillStyle = f === selectedRef.current ? SELECTED : LAND;
      ctx.fill();
      ctx.stroke();
    }

    // globe outline
    ctx.beginPath();
    path(sphere);
    ctx.strokeStyle = "#999";
    ctx.stroke();
  };

  const requestDraw = () => {
    if (drawFrame.current) return;
    drawFrame.current = requestAnimationFrame(() => {
      drawFrame.current = null;
      draw();
    });
  };

  const applyDelta = (dLambda, dPhi) => {
    const [lambda, phi, gamma] = projection.current.rotate();
    projection.current.rotate([
      lambda + dLambda,
      Math.max(-90, Math.min(90, phi + dPhi)),
      gamma,
    ]);
    requestDraw();
  };

  const startInertia = () => {
    const step = () => {
      velocity.current.x *= FRICTION;
      velocity.current.y *= FRICTION;
      if (Math.hypot(velocity.current.x, velocity.current.y) < 0.01) {
        inertiaFrame.current = null;
        return;
      }
      applyDelta(velocity.current.x, velocity.current.y);
      inertiaFrame.current = requestAnimationFrame(step);
    };
    inertiaFrame.current = requestAnimationFrame(step);
  };

  const pickCountry = (clientX, clientY) => {
    const rect = canvasRef.current.getBoundingClientRect();
    const x = ((clientX - rect.left) / rect.width) * SIZE;
    const y = ((clientY - rect.top) / rect.height) * SIZE;

    // ignore clicks outside the globe
    if (Math.hypot(x - SIZE / 2, y - SIZE / 2) > SCALE) return null;

    const lonLat = projection.current.invert([x, y]);
    if (!lonLat) return null;
    return features.find((f) => geoContains(f, lonLat)) || null;
  };

  const handlePointerDown = (e) => {
    cancelAnimationFrame(inertiaFrame.current);
    inertiaFrame.current = null;
    velocity.current = { x: 0, y: 0 };
    dragDistance.current = 0;

    let last = { x: e.clientX, y: e.clientY };

    const onMove = (ev) => {
      const dx = ev.clientX - last.x;
      const dy = ev.clientY - last.y;
      last = { x: ev.clientX, y: ev.clientY };
      dragDistance.current += Math.hypot(dx, dy);
      velocity.current = { x: dx * SENSITIVITY, y: -dy * SENSITIVITY };
      applyDelta(dx * SENSITIVITY, -dy * SENSITIVITY);
    };

    const onUp = (ev) => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onUp);

      if (dragDistance.current > 5) {
        startInertia();
      } else {
        // a click, not a drag
        const country = pickCountry(ev.clientX, ev.clientY);
        selectedRef.current = country;
        setSelected(country ? country.properties.name : null);
        requestDraw();
      }
    };

    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", onUp);
  };

  // set up high-DPI canvas and do the first draw
  useEffect(() => {
    const canvas = canvasRef.current;
    const dpr = window.devicePixelRatio || 1;
    canvas.width = SIZE * dpr;
    canvas.height = SIZE * dpr;
    draw();
    return () => {
      cancelAnimationFrame(drawFrame.current);
      cancelAnimationFrame(inertiaFrame.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

    return(
        <div>
            <div id='Map-container'>
            <canvas
                ref={canvasRef}
                onPointerDown={handlePointerDown}
                style={{
                    width: "100%",
                    maxWidth: SIZE,
                    height: "auto",
                    aspectRatio: "1 / 1",
                    cursor: "grab",
                    touchAction: "none",
                    userSelect: "none",
                    WebkitUserSelect: "none",
                    WebkitTouchCallout: "none",
                    WebkitTapHighlightColor: "transparent",
                }}
            />
            <p>Selected: {selected ?? "none"}</p>
            </div>
            <h3>Use the hints below to guess the country</h3>
        </div> 
    );

}
    

 


export default Homepage;
