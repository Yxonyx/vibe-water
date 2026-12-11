// Each unit is one logical pixel. All motion is a function of scene time.
export function scene(
  canvas,
  t,
  power = 1,
  mode = 'Science',
  growth = 1,
  hue = 0,
) {
  const c = canvas.getContext('2d')
  const ink = '#090d21',
    white = '#eaffff',
    water = '#4de0ff',
    blue = '#218eff',
    gold = '#ffd352',
    red = ['#ff6246', '#b18aff', '#62e49c'][hue],
    green = '#9bf76c'
  function r(x, y, w, h, color) {
    c.fillStyle = color
    c.fillRect(Math.round(x), Math.round(y), w, h)
  }
  function line(x, y, a, b, w, col) {
    const n = Math.max(Math.abs(x - a), Math.abs(y - b), 1)
    for (let i = 0; i <= n; i++)
      r(x + ((a - x) * i) / n, y + ((b - y) * i) / n, w, w, col)
  }
  function sprite(x, y, rows, p) {
    rows.forEach((s, j) =>
      [...s].forEach((a, i) => {
        if (p[a]) r(x + i, y + j, 1, 1, p[a])
      }),
    )
  }
  const doom = mode === 'Doomer',
    garden = mode === 'Garden'
  r(0, 0, 160, 52, doom ? '#391931' : '#171a38')
  for (let i = 0; i < 42; i++)
    r(
      (i * 71) % 160,
      2 + ((i * 19) % 30),
      1,
      1,
      Math.sin(t * 3 + i) > 0.6 ? '#afbcfb' : '#424974',
    )
  r(125, 6, 6, 6, '#ffe9b0')
  r(127, 5, 5, 5, doom ? '#391931' : '#171a38')
  for (let i = 0; i < 19; i++) {
    let h = 6 + ((i * 37) % 16)
    r(i * 9, 45 - h, 8, h, '#252950')
    for (let j = 1; j < h - 1; j += 4)
      r(i * 9 + 2, 45 - h + j, 2, 2, (i + j) % 3 ? '#3c4168' : '#555383')
  }
  r(0, 44, 160, 8, ink)
  r(0, 44, 160, 1, '#515883')
  for (let i = 0; i < 18; i++)
    r((i * 29) % 160, 46 + ((i * 3) % 5), 3 + (i % 6), 1, '#252e52')
  if (garden) {
    for (let i = 0; i < 5; i++) {
      const x = 97 + i * 12,
        h = 5 + Math.round(Math.min(1, growth) * (10 + i * 3))
      r(x, 44 - h, 2, h, green)
      r(x - 4, 47 - h, 5, 3, '#40b780')
      r(x + 2, 50 - h, 4, 3, '#40b780')
      if (growth > 0.15 * i) {
        r(x - 1, 39 - h, 4, 8, red)
        r(x - 3, 41 - h, 8, 4, red)
        r(x, 42 - h, 2, 2, gold)
      }
    }
  } else {
    r(104, 24, 36, 19, ink)
    r(106, 25, 32, 16, '#98a4da')
    r(108, 27, 28, 12, ink)
    r(101, 42, 42, 2, '#acb8ea')
    line(111, 30, 114, 33, 1, green)
    line(114, 33, 111, 36, 1, green)
    if (t % 1 < 0.6) r(117, 35, 6, 1, green)
    for (let i = 0; i < 3; i++) {
      r(145, 26 + i * 6, 11, 5, '#606d9f')
      r(147, 28 + i * 6, 3, 1, ink)
      r(152, 28 + i * 6, 2, 1, (i + t) % 2 < 1 ? green : red)
    }
    if (power)
      for (let i = 0; i < 10; i++) {
        const h =
          3 +
          Math.round((doom ? 13 : 7) * (1 + Math.sin(t * 9 + i * 7.7)) * 0.55)
        r(106 + i * 3, 24 - h, 3, h, '#ff553c')
        r(106 + i * 3, 26 - h, 2, h - 2, gold)
      }
  }
  const bob = power ? Math.round(Math.sin(t * 10)) : 0
  line(0, 39, 11, 42, 3, '#d37132')
  line(11, 42, 30, 34, 3, gold)
  r(20, 41, 7, 3, ink)
  r(31, 41, 7, 3, ink)
  sprite(
    16,
    21 + bob,
    [
      '.......#######.......',
      '.....##rrrrrrr##.....',
      '....#rrrwwrrryyr#....',
      '...#rrwwrrrrryyr#....',
      '...#rrrrrrrrryyr#....',
      '..#rrdddddddddddr###.',
      '..###################',
      '....#ssss##########..',
      '....#ss##bbbbwbbwbb#.',
      '..###ss##bbbbwbbwbb#.',
      '.#yy#ss##bbbbbbbbbb#.',
      '.#yy#ssss##########..',
      '.#dd##ssssssssss##...',
      '.#yy#rrrrrrrrrrrr#...',
      '.#yy#rrryyyrr#######.',
      '.#dd#rrryyyrr#sssss#.',
      '..###rrrrrrrr#######.',
      '....#yyyyyyyyyyy#....',
      '....#ddddddddddd#....',
      '....#rrr######rrr#...',
      '....#####....#####...',
    ],
    {
      '#': ink,
      r: red,
      d: '#ac3f32',
      s: '#a9bdde',
      b: '#1b457a',
      y: gold,
      w: white,
    },
  )
  line(35, 35 + bob, 44, 29 + bob, 4, ink)
  line(36, 35 + bob, 44, 30 + bob, 2, '#a4aed5')
  r(42, 28 + bob, 5, 5, gold)
  if (!power) {
    r(47, 32 + ((t * 9) % 12), 1, 2, water)
    return
  }
  const size = Math.max(1, Math.min(5, Math.round(power * 4)))
  for (let i = 0; i < 76; i++) {
    const u = i / 75,
      y =
        29 +
        bob * (1 - u) -
        4 * (17 + size) * u * (1 - u) +
        u * 2 +
        Math.sin(t * 12 - i * 0.3) * u
    r(46 + i, y, 2, size + 1, blue)
    r(46 + i, y, 2, size, water)
    if ((i - Math.floor(t * 45)) % 10 < 5) r(46 + i, y, 2, 1, white)
  }
  for (let i = 0; i < 26; i++) {
    const u = (t * 1.7 + i * 0.37) % 1
    r(
      121 + u * (((i * 17) % 44) - 20),
      31 + u * 13 - 4 * u * (1 - u) * ((i % 11) + 3),
      2,
      2,
      i % 3 ? water : white,
    )
  }
  for (let i = 0; i < 7; i++)
    r(
      91 + ((i * 17 + Math.floor(t * 8)) % 49),
      45 + (i % 3),
      6,
      1,
      i % 2 ? blue : water,
    )
}
