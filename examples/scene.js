// Original procedural fixture. Draw exactly the same scene in the live demo
// and in the two encoded reference clips. No third-party media or fonts.
(function () {
  'use strict';
  const W = 960,
    H = 540;
  function draw(c, t, revised) {
    const cool = revised && t >= 2 && t < 3.5;
    const typo = revised && t >= 5.5 && t < 6.5;
    const price = revised && t >= 1;
    const sweep = Math.sin((t * Math.PI) / 4);
    function grad(x, y, x2, y2, colors) {
      const fill = c.createLinearGradient(x, y, x2, y2);
      colors.forEach((item, i) => {
        const [stop, color] = Array.isArray(item) ? item : [i / (colors.length - 1), item];
        fill.addColorStop(stop, color);
      });
      return fill;
    }
    function rect(x, y, w, h, r, fill, stroke, width = 1) {
      c.beginPath();
      c.roundRect(x, y, w, h, r);
      if (fill) {
        c.fillStyle = fill;
        c.fill();
      }
      if (stroke) {
        c.strokeStyle = stroke;
        c.lineWidth = width;
        c.stroke();
      }
    }
    function text(s, x, y, font, ink, align = 'left') {
      c.textAlign = align;
      c.fillStyle = ink;
      c.font = font;
      c.fillText(s, x, y);
    }
    function oval(x, y, rx, ry, angle, fill) {
      c.beginPath();
      c.ellipse(x, y, rx, ry, angle, 0, 2 * Math.PI);
      c.fillStyle = fill;
      c.fill();
    }
    c.save();
    // Keep the fixture's lettering independent of the interface language.
    // Otherwise a different fallback font can change the measured typo area.
    if ('lang' in c) c.lang = 'en';
    c.setTransform(c.canvas.width / W, 0, 0, c.canvas.height / H, 0, 0);
    rect(0, 0, W, H, 0, grad(0, 40, 930, 520, ['#ffeccf', '#f4c59d', '#ae6245']));
    const sunlight = c.createRadialGradient(445 + 55 * sweep, 147, 12, 445, 180, 457);
    sunlight.addColorStop(0, '#fffde4aa');
    sunlight.addColorStop(1, '#fff0dc00');
    rect(0, 0, W, H, 0, sunlight);
    c.save();
    c.translate(706 + 20 * sweep, 0);
    c.rotate(0.49);
    rect(-125, -380, 380, 1000, 180, grad(-60, 0, 270, 0, ['#fff4c35e', '#ffd9b354', '#f5a76e48']));
    rect(90, -400, 68, 1000, 0, grad(90, 0, 158, 0, ['#fff6ce00', '#ffedbe68', '#fff7c900']));
    rect(187, -400, 105, 1000, 0, grad(187, 0, 292, 0, ['#8d4c3900', '#a3644557', '#73312000']));
    c.restore();
    // Stone pedestal, cast shadows, reflected light.
    const stone = grad(385, 0, 1010, 0, ['#f7cb9d', '#eaa774', '#c8774a', '#9a4c34']);
    rect(379, 456, 630, 100, 0, stone);
    oval(694, 456, 315, 49, 0, grad(690, 407, 690, 506, ['#f4bc88', '#ffdcab', '#ffe7bd']));
    oval(800, 457, 201, 26, 0.035, grad(600, 442, 997, 472, ['#8e401f91', '#ae4c2382', '#a2461e00']));
    oval(686, 456, 136, 14, 0, '#6f2f2066');
    oval(640, 469, 73, 7, 0, '#fffdca92');
    // Rounded glass edges and liquid.
    c.save();
    c.translate(683, 451);
    c.rotate(-0.035 + 0.027 * sweep);
    const edge = grad(-114, 0, 114, 0, [
      '#805437',
      '#ffeeca',
      '#ffe9be',
      '#ffc28c',
      '#f2ac73',
      '#995e36',
      '#fff9d6',
      '#985133',
    ]);
    const liquor = cool
      ? ['#193849', '#31809b', '#88cfce', '#387d96', '#173b4a']
      : ['#8a3410', '#e3781d', '#ffbc47', '#ef8427', '#942b0d'];
    rect(
      -43,
      -318,
      86,
      69,
      10,
      grad(-43, 0, 43, 0, ['#643119', '#fff9db', '#d1a16c', '#ffecae', '#562918']),
    );
    rect(-116, -280, 232, 287, 32, edge, '#76331788', 2);
    rect(-110, -274, 220, 269, 28, grad(0, -268, 0, -11, ['#fff9e4', '#ffd4a6', '#e4a46f', '#713516']));
    rect(-101, -256, 202, 245, 25, grad(-101, 0, 101, 0, liquor), '#a94f235c', 2);
    rect(
      -101,
      -256,
      202,
      245,
      25,
      grad(0, -256, 0, -11, ['#74301144', '#fff8cd18', '#fdb54400', '#65280e65']),
    );
    rect(-93, -253, 186, 4, 2, '#fffde180');
    rect(-109, -269, 218, 265, 26, null, '#fff9e19a', 3);
    rect(-112, -277, 224, 282, 29, null, '#fffea3a3', 2);
    rect(-108, -254, 14, 227, 7, grad(-108, 0, -94, 0, ['#ffffde30', '#fffceec9', '#ffffde11']));
    rect(91, -252, 12, 228, 6, grad(91, 0, 103, 0, ['#ffffde08', '#fff4c0b8', '#fffce529']));
    rect(-92, -272, 183, 6, 3, '#fff7deb0');
    rect(-86, -4, 173, 6, 3, '#fff2b2bd');
    // Brass atomizer and fluted black cap.
    rect(
      -54,
      -316,
      108,
      31,
      5,
      grad(-54, 0, 54, 0, [
        '#5a290e',
        '#f9bc58',
        '#fff8d1',
        '#da913d',
        '#975117',
        '#6b300d',
        '#eab45c',
      ]),
    );
    rect(-54, -297, 108, 2, 0, '#4926167d');
    rect(
      -67,
      -388,
      134,
      79,
      10,
      grad(-67, 0, 67, 0, ['#211a18', '#473835', '#231d1a', '#120e0f', '#0b0909', '#3c2923']),
    );
    for (let k = -62; k < 65; k += 4) rect(k, -383, 1.5, 69, 0, '#efcaa637');
    rect(-62, -387, 124, 3, 2, '#ffdeb85c');
    rect(-65, -314, 130, 4, 2, '#17100f');
    // Print label with a subtle specular sweep.
    rect(-82, -206, 164, 137, 1, '#ffefd9', '#af7541', 1);
    rect(-76, -200, 152, 125, 1, null, '#ae784993', 1);
    text('M É R A', 0, -164, 'bold 22px Georgia, serif', '#432213', 'center');
    text('Soleil', 0, -122, 'italic 32px Georgia, serif', '#432213', 'center');
    text('N °   0 7     /     5 0   M L', 0, -94, 'bold 9px Arial, sans-serif', '#70442b', 'center');
    const shine = -65 + 59 * sweep;
    rect(
      -100,
      -251,
      200,
      230,
      24,
      grad(shine - 20, -200, shine + 52, -185, ['#fffee100', '#fffcea3f', '#fffbdc00']),
    );
    c.restore();
    const ink = '#432415';
    text('M  É  R  A', 74, 97, 'bold 24px Georgia, serif', ink);
    rect(75, 122, 56, 2, 1, '#613e2e97');
    text(typo ? 'Soliel' : 'Soleil', 64, 271, 'italic 118px Georgia, serif', ink);
    text('E A U   D E   P A R F U M     /     5 0   M L', 74, 320, 'bold 15px Arial, sans-serif', ink);
    rect(74, 389, 191, 59, 30, ink);
    text(price ? '$38' : '$48', 110, 430, 'bold 32px Arial, sans-serif', '#fff5dc');
    c.beginPath();
    c.moveTo(198, 419);
    c.lineTo(229, 419);
    c.moveTo(218, 408);
    c.lineTo(229, 419);
    c.lineTo(218, 430);
    c.strokeStyle = '#fff4dd';
    c.lineWidth = 2.6;
    c.stroke();
    c.restore();
  }
  window.CutFenceScene = { draw, width: W, height: H, duration: 8 };
})();
