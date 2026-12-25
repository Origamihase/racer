// Hannover, Messe am 17.12.2022. Adam hält den ferngesteuerten Drachen im Arm
// (y5eaT0EBdb0?t=64 und 84). Im Spiel hat das Spielzeug die Fernsteuerung selbst in den Pfoten.
export function messedrache(b) {
  const { F } = b;
  const nah = b.lod === 0;
  const mint = 0x31baa6;
  const blau = 0x147286;
  const bauch = 0xffe6a5;
  const gold = 0xffb632;
  const rot = 0xf64e58;
  const dunkel = 0x17243b;
  const rund = nah ? { ws: 6, hs: 4 } : { ws: 4, hs: 3 };
  const klein = nah ? { ws: 5, hs: 3 } : { ws: 4, hs: 2 };
  b.xf([0, 0, 0], [0, 0, 0], 1.65, () => {
    // Die obere Kante des Sockels bleibt auch aus der Ferne goldfarben.
    F.lathe(0, 0, 0, nah ? [[0.38, 0], [0.38, 0.185], [0.38, 0.245]] : [[0.38, 0], [0.38, 0.245]], nah ? [blau, gold] : gold, { seg: nah ? 8 : 5 });
    F.ball(0, 0.427, -0.035, 0.205, mint, { ...rund, sy: 1.19 });
    if (nah) F.ball(0, 0.426, 0.096, 0.146, bauch, { ...rund, sy: 1.23, sz: 0.61 });
    F.ball(0, 0.699, 0.027, 0.212, mint, { ws: nah ? 10 : 6, hs: nah ? 6 : 3, sx: 1.17, sy: 0.91 });
    F.ball(0, 0.638, 0.195, 0.138, bauch, { ...rund, sx: 1.14, sy: 0.61, sz: 0.9 });
    for (const s of [-1, 1]) {
      F.rod([s * 0.148, 0.796, -0.012], [s * 0.222, 0.983, -0.098], 0.073, gold, { r1: 0.002, seg: nah ? 5 : 3 });
      F.ball(s * 0.112, 0.749, 0.201, 0.043, dunkel, { ...klein, sy: 1.29, sz: 0.7 });
      if (nah) {
        F.disc(s * 0.112 - 0.009, 0.767, 0.231, 0.012, 0xffffff, { seg: 6 });
        F.disc(s * 0.059, 0.66, 0.311, 0.015, blau, { seg: 6 });
      }
      if (nah) F.ball(s * 0.153, 0.314, 0.094, 0.101, blau, { ...klein, sy: 0.81, sz: 1.34 });
      F.ball(s * 0.164, 0.453, 0.174, 0.079, mint, { ...klein, sz: 1.42 });
      // Gezackter Saum am Flügel.
      const ansatz = [s * 0.105, 0.444, -0.106];
      const spitze = [s * 0.398, 0.793, -0.194];
      const saum = nah ? [[0.121, 0.412], [0.216, 0.411], [0.285, 0.51], [0.339, 0.462], [0.389, 0.576], [0.46, 0.54]] : [[0.216, 0.411], [0.46, 0.54]];
      F.tri(ansatz, [s * 0.129, 0.563, -0.134], spitze, blau, { beide: true });
      let vor = ansatz;
      for (const [x, y] of saum) {
        const punkt = [s * x, y, -0.128];
        F.tri(spitze, vor, punkt, rot, { beide: true });
        vor = punkt;
      }
    }
    // Fernsteuerung mit zwei Knöpfen und einer goldenen Kugel auf der Antenne.
    F.box(0, 0.369, 0.242, 0.295, 0.145, 0.098, dunkel);
    if (nah) {
      for (const s of [-1, 1]) F.disc(s * 0.074, 0.441, 0.293, 0.035, s < 0 ? gold : rot, { seg: 6 });
      F.rod([0.113, 0.489, 0.246], [0.355, 0.639, 0.247], 0.008, dunkel, { seg: 4 });
      F.ball(0.355, 0.639, 0.247, 0.032, gold, { ws: 4, hs: 2 });
    }
  });
  return { w: 1.6, d: 1.3, h: 1.66, fleck: [1.66, 1.66] };
}
