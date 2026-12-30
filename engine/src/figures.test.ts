import assert from "node:assert/strict";
import test from "node:test";
import {
  partsWithLimbs,
  Recipe,
  recipeProblems,
  sculptAll,
  unpack,
} from "./figures.ts";

test("as simple parts a figure keeps what one sees, not what was drawn first", () => {
  const lock = (i: number) => ({
    form: "tube" as const,
    color: "3a2418",
    path: [
      [i * 0.01, 5, 0, 0.05],
      [i * 0.01, 4.6, 0.1, 0.05],
      [i * 0.01, 4.2, 0, 0.03],
    ],
  });
  const recipe = Recipe.parse({
    stiff: true,
    bones: { Body: { at: [0, 1, 0] } },
    pieces: [
      {
        bone: "Body",
        kind: "soft",
        shapes: Array.from({ length: 30 }, (_, i) => lock(i)),
      },
      {
        bone: "Body",
        kind: "soft",
        shapes: [
          { form: "egg", at: [0, 3, 0], size: [2, 3, 1], color: "2e5a45" },
          { form: "ball", at: [0, 5, 0], size: [1, 1, 1], color: "eadcc0" },
        ],
      },
    ],
  });
  const lines = partsWithLimbs(recipe).lines;
  assert.ok(lines.length <= 40);
  assert.ok(lines.some((l) => l.includes("eadcc0")));
  assert.ok(lines.some((l) => l.includes("2e5a45")));
});

const boat = (areas: object[] = [], more: object = {}) => ({
  stiff: true,
  bones: { Body: { at: [0, 0, 0] } },
  pieces: [
    {
      bone: "Body",
      kind: "hull",
      color: "f4f6f7",
      rings: [
        [-20, 0, 0, 0, 0],
        [-18, 0, 3, 3, 3],
        [-10, 0, 6, 6, 6],
        [20, 0, 6, 6, 6],
      ],
      areas,
      ...more,
    },
  ],
});
const door = {
  view: "side",
  side: -1,
  open: true,
  outline: [
    [2, -3],
    [8, -3],
    [8, 3],
    [2, 3],
  ],
};

test("a skin over rings knows its limits and has rough parts as a stand-in", () => {
  const parsed = Recipe.parse(boat([door]));
  const lines = partsWithLimbs(parsed).lines;
  assert.ok(lines.length >= 3 && lines.length <= 12, String(lines.length));
  assert.throws(() =>
    Recipe.parse(
      boat([], {
        rings: [
          [0, 0, -1, 1, 1],
          [5, 0, 1, 1, 1],
        ],
      }),
    ),
  );
  // Laid along x, as a wing is.
  const wing = partsWithLimbs(
    Recipe.parse(boat([], { tilt: [0, 90, 0] })),
  ).lines;
  const far = Math.max(
    ...wing.map((l) => Math.abs(+l.split("|")[1].split(",")[0])),
  );
  assert.ok(far > 10, "The stand-in does not turn with the piece");
});

test("what lies in a bowl keeps its colour, it is not buried in it", (t) => {
  const round = (at: number[], wide: number, color: string, cut = false) => ({
    form: "ball",
    at,
    size: [wide, wide, wide],
    color,
    ...(cut ? { cut, melt: 0.01 } : {}),
  });
  const bowl = (hollow: boolean) =>
    Recipe.parse({
      stiff: true,
      bones: { Body: { at: [0, 0, 0] } },
      pieces: [
        {
          bone: "Body",
          kind: "soft",
          shapes: [
            round([0, 2, 0], 4, "ffffff"),
            ...(hollow
              ? [
                  round([0, 2, 0], 3.6, "ffffff", true),
                  {
                    form: "box",
                    at: [0, 4, 0],
                    size: [6, 4, 6],
                    color: "ffffff",
                    cut: true,
                    melt: 0.01,
                  },
                ]
              : []),
          ],
        },
        {
          bone: "Body",
          kind: "soft",
          material: "Fabric",
          shapes: [round([0, 1.6, 0], 1, "ffc21a")],
        },
      ],
    });
  const made = sculptAll({ Bowl: bowl(true), Stone: bowl(false) });
  if (made.missing) return t.skip("Blender is not installed here");
  const red = (name: string) => {
    const ball = unpack(made.figures[name]).meshes.find(
      (m) => m.material === "Fabric",
    )!;
    const all = ball.color.filter((_, i) => i % 3 === 0);
    return all.reduce((a, b) => a + b, 0) / all.length;
  };
  const inside = red("Bowl");
  const buried = red("Stone");
  assert.ok(inside > buried * 1.3, `${inside} in the bowl, ${buried} in stone`);
});

test("doors are real holes in a skin, panes are glass of their own", (t) => {
  const pane = {
    view: "side",
    side: 1,
    clear: 0.7,
    material: "Glass",
    color: "9fc4d8",
    outline: [
      [-6, -1],
      [-2, -1],
      [-2, 2],
      [-6, 2],
    ],
  };
  const all = {
    Shut: Recipe.parse(boat()),
    Open: Recipe.parse(boat([door, pane], { inside: ["c9c6bc", 0.3] })),
  };
  const made = sculptAll(all);
  if (made.missing) return t.skip("Blender is not installed here");
  // How much of the left side lies in the place of the door, seen from the side.
  const covered = (name: "Shut" | "Open") => {
    let sum = 0;
    for (const m of unpack(made.figures[name]).meshes)
      for (let i = 0; i < m.faces.length; i += 3) {
        const [a, b, c] = [0, 1, 2].map((k) => {
          const v = m.faces[i + k] * 3;
          return [m.at[v], m.at[v + 1], m.at[v + 2]];
        });
        const mid = [0, 1, 2].map((k) => (a[k] + b[k] + c[k]) / 3);
        if (
          mid[0] > -4 ||
          mid[2] < 2.3 ||
          mid[2] > 7.7 ||
          Math.abs(mid[1]) > 2.7
        )
          continue;
        sum +=
          Math.abs(
            (b[2] - a[2]) * (c[1] - a[1]) - (c[2] - a[2]) * (b[1] - a[1]),
          ) / 2;
      }
    return sum;
  };
  assert.ok(covered("Shut") > 15, String(covered("Shut")));
  assert.ok(covered("Open") < 1, String(covered("Open")));
  assert.ok(
    made.figures.Open.meshes.some(
      (m) => m.material === "Glass" && m.clear === 0.7,
    ),
  );
});

const somebody = (more: object = {}) => ({
  pieces: [
    {
      kind: "person",
      seed: 5,
      skin: "c98a5e",
      hair: { cut: "short", color: "2a1810" },
      wear: [
        { wear: "sweater", color: "d9a441" },
        { wear: "jeans", color: "4a6076" },
        { wear: "sneakers", color: "e8e4da" },
      ],
      ...more,
    },
  ],
  tris: 9000,
});

test("a person needs no bones, but clothes, and only one body", () => {
  assert.deepEqual(recipeProblems("Ana", somebody()), []);
  const bare = somebody({
    wear: [
      { wear: "shoes", color: "111111" },
      { wear: "tee", color: "ffffff" },
    ],
  });
  assert.match(recipeProblems("Ana", bare).join(), /nothing on the legs/);
  const two = somebody();
  two.pieces.push(two.pieces[0]);
  assert.match(recipeProblems("Ana", two).join(), /two are two figures/);
  const badge = Recipe.parse({
    pieces: [
      ...somebody().pieces,
      {
        bone: "Body",
        kind: "block",
        at: [0.3, 4, -0.5],
        size: [0.2, 0.1, 0.03],
        color: "d9b45a",
      },
    ],
  });
  assert.deepEqual(recipeProblems("Ana", badge), []);
  // From afar somebody is still head, body, arms and legs of the right height.
  const { lines, limbs } = partsWithLimbs(badge);
  assert.ok(lines.some((l) => l.includes("c98a5e")));
  assert.match(limbs, /ArmL/);
  assert.match(limbs, /LegR/);
});

test("people are Roblox characters, the round body is only for statues", (t) => {
  const { figures, missing } = sculptAll({
    Player: Recipe.parse(somebody()),
    Statue: Recipe.parse(somebody({ real: true })),
    Crowd: Recipe.parse({ ...somebody(), tris: 3000 }),
  });
  if (missing) return t.skip(missing);
  // How much of the trunk looks straight ahead, aside or up, as on a block.
  const square = (name: string) => {
    const f = figures[name];
    const width = (bone: string) => {
      const mine = f.meshes.filter((m) => f.bones[m.bone - 1][0] === bone);
      return (
        Math.max(...mine.map((m) => m.high[0])) -
        Math.min(...mine.map((m) => m.low[0]))
      );
    };
    return { trunk: width("Body"), head: width("Head"), arm: width("ArmL") };
  };
  const player = square("Player");
  assert.ok(player.trunk > 1.6 && player.trunk < 1.9, `${player.trunk}`);
  assert.ok(player.head > 1.15, `${player.head}`);
  assert.ok(player.arm > 0.65, `${player.arm}`);
  assert.ok(square("Statue").head < 1.1);
  const crowd = figures.Crowd.meshes.reduce((sum, m) => sum + m.faces, 0);
  assert.ok(crowd < 4300, `somebody far away costs ${crowd}`);
});

test("a person stands on the ground and stays in its budget", (t) => {
  const { figures, missing } = sculptAll({
    Stands: Recipe.parse(somebody()),
    Sits: Recipe.parse(somebody({ pose: "sit", tall: 5 })),
  });
  if (missing) return t.skip(missing);
  for (const [name, high] of [
    ["Stands", [5.3, 6]],
    ["Sits", [3.8, 4.7]],
  ] as const) {
    const f = figures[name];
    const at = (bone: number) => f.bones[bone - 1][3] as number;
    const low = Math.min(...f.meshes.map((m) => m.low[1] + at(m.bone)));
    const top = Math.max(...f.meshes.map((m) => m.high[1] + at(m.bone)));
    assert.ok(Math.abs(low) < 0.08, `${name} starts at ${low}`);
    assert.ok(top > high[0] && top < high[1], `${name} ends at ${top}`);
    const faces = f.meshes.reduce((sum, m) => sum + m.faces, 0);
    // A square body needs fewer than the round one did.
    assert.ok(faces > 4000 && faces < 10500, `${name} has ${faces} triangles`);
    const names = f.bones.map((b) => b[0]);
    for (const b of ["Body", "Head", "ArmL", "ArmR", "LegL", "LegR"])
      assert.ok(names.includes(b), `${name} has no ${b}`);
  }
});
