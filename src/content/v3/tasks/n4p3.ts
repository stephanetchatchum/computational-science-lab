/**
 * Build tasks for project n4p3 (Clear the Air): TASKS[i] splits guide step i into small task cards (same order as the guide's steps).
 * Written to the rules in docs/TASKS.md. Every number in a check comes from a C++ reference solver written exactly as the
 * last hints say (g++ 13, -O2, C++17) plus numpy 2.5 for the Python side, and is re-checked in tests/tasks_n4p3.test.ts.
 *
 * Names used across the steps (keep them the same everywhere):
 *   src/fluid.h        AIR, WALL, INLET, OUTLET, struct Grid {nx, ny, nz, dx, u, v, w, p, type, T, c}, all declarations
 *   src/project.cpp    make_grid, idx, iu, iv, iw, divergence, max_divergence, neighbours, project, OMEGA
 *   src/fluid.cpp      u_free, v_free, w_free, sample, velocity_at, advect, diffuse, step
 *   src/scalar.cpp     add_buoyancy, advect_scalar, diffuse_scalar, total, drain_outlets, rescale
 *   src/main.cpp       poiseuille, cavity, cell, box, window, door, flow_in, flow_out, room, main
 *   tests/test_fluid.cpp  check, swirl and the test_ functions;  Makefile targets: test, fluid, run
 *   py/view.py (room_meshes, then show_aerosol), py/validate.py, py/risk.py, src/compare_fluent.py
 *
 * Two deliberate departures from the guide, both reported: the pressure sweeps update p in place and over-relax
 * (plain Jacobi into a new array stalls on most fields), and rescaling subtracts what has left through the door.
 */
import type { BuildTask } from '../../legacy/curriculum.js';

const GIT = (msg: string, files = 'src/ tests/ Makefile'): BuildTask => ({
  task: 'Save your work to Git.',
  where: 'Git Bash, in the project folder.',
  pattern: `git add ${files}\ngit commit -m "${msg}"\ngit push`,
  check: '{{git status}} afterwards says **nothing to commit**. The programs ({{fluid.exe}}, {{test_fluid.exe}}), **out/** and **.venv** must never be added: they are in **.gitignore**.',
});

const MAKEFILE_2 = `CXX = g++
CXXFLAGS = -O2 -std=c++17 -Wall
SRC = src/project.cpp

.PHONY: test fluid run

test:
\t$(CXX) $(CXXFLAGS) -o test_fluid tests/test_fluid.cpp $(SRC)
\t./test_fluid`;

const TEST_FILE = `#include <cstdio>
#include <cmath>
#include "../src/fluid.h"

int passed = 0, failed = 0;
void check(bool ok, const char* name) {          // Python: assert ok, name
    if (ok) { passed++; std::printf("PASS %s\\n", name); }
    else    { failed++; std::printf("FAIL %s\\n", name); }
}

void test_index() {
    Grid g = make_grid(4, 3, 0.1);
    check(idx(g, 2, 1) == 6, "idx: column 2, row 1 is box 6");
}

void test_one_cell() {                            // the lesson's worked example
    Grid g = make_grid(3, 3, 0.1);
    g.u[iu(g, 1, 1)] = 0.2; g.u[iu(g, 2, 1)] = 0.5;
    g.v[iv(g, 1, 1)] = 0.1; g.v[iv(g, 1, 2)] = 0.1;
    check(std::abs(divergence(g, 1, 1) - 3.0) < 1e-12, "divergence of the lesson's cell is 3");
}

bool air(const Grid& g, int i, int j) { return g.type[idx(g, i, j)] == AIR; }

void swirl(Grid& g) {                             // a swirl plus air pouring out of the middle
    double h = g.dx, mid = 0.5 * g.nx * h;
    for (int j = 0; j < g.ny; j++)
        for (int i = 0; i < g.nx; i++) {
            if (i > 0 && air(g, i - 1, j) && air(g, i, j)) {
                double x = (i * h - mid) / mid, y = ((j + 0.5) * h - mid) / mid;
                g.u[iu(g, i, j)] = -0.4 * y + x * std::exp(-3 * (x * x + y * y));
            }
            if (j > 0 && air(g, i, j - 1) && air(g, i, j)) {
                double x = ((i + 0.5) * h - mid) / mid, y = (j * h - mid) / mid;
                g.v[iv(g, i, j)] = 0.4 * x + y * std::exp(-3 * (x * x + y * y));
            }
        }
}

void test_projection() {
    Grid g = make_grid(32, 32, 0.1);
    swirl(g);
    std::printf("  before: max divergence %.4f\\n", max_divergence(g));
    int sweeps = project(g, 1e-6, 20000);
    std::printf("  after %d sweeps: max divergence %.2e\\n", sweeps, max_divergence(g));
    check(max_divergence(g) < 1e-6, "divergence below 1e-6 after projection");
}

int main() {
    test_index();
    test_one_cell();
    test_projection();
    std::printf("%d passed, %d failed\\n", passed, failed);
    return failed > 0 ? 1 : 0;
}`;

const TEST_CONS = `double conservation(bool fix) {
    Grid g = make_grid(12, 10, 0.2, 8);
    int warm = idx(g, 4, 4, 2), mouth = idx(g, 4, 4, 3);
    double dt = 0.5, released = 0, V = 0.2 * 0.2 * 0.2;
    for (int n = 1; n <= 120; n++) {
        add_buoyancy(g, dt);
        step(g, 0.001, dt);
        advect_scalar(g, g.T, dt);
        g.T[warm] = 3.0;
        advect_scalar(g, g.c, dt);
        diffuse_scalar(g, g.c, 0.001, dt, 10);
        if (n <= 60) { g.c[mouth] += 2.0 * dt / V; released += 2.0 * dt; }
        if (fix) rescale(g, g.c, released);
    }
    double err = std::abs(total(g, g.c) - released) / released;
    std::printf("  released %.1f, in the box %.6f, relative error %.1e\\n", released, total(g, g.c), err);
    return err;
}
void test_conservation() { check(conservation(true) < 1e-6, "scalar conserved to 1e-6 in a closed box"); }`;

export const TASKS: BuildTask[][] = [
  // Guide step 1 = page 1: put the waiting room on screen
  [
    {
      task: 'Make a new project folder with its own virtual environment, install the Python libraries, and start a Git repository with a **.gitignore**.',
      where: 'Git Bash, in the folder where you keep your projects (next to the others, not inside one).',
      pattern: 'mkdir clear-the-air\ncd clear-the-air\npython -m venv .venv\nsource .venv/Scripts/activate\npip install numpy scipy pyvista pytest matplotlib\ngit init\nprintf ".venv/\\nout/\\n*.exe\\nfluid\\ntest_fluid\\n__pycache__/\\n" > .gitignore',
      patternNote: 'Pure setup, copy it. {{matplotlib}} is not in the guide\'s list, but Go further: validation draws its plots with it. The last line keeps the compiled programs and the **out** folder of results out of Git.',
      check: '{{python -c "import pyvista, numpy; print(pyvista.__version__)"}} prints a version number. Your prompt starts with **(.venv)**.',
      mistakes: [['**ModuleNotFoundError: No module named \'pyvista\'**', 'The virtual environment is off. Run {{source .venv/Scripts/activate}} again, in the project folder.']],
    },
    {
      task: 'Make the folders and files: **src** for the C++ solver, **py** for the Python scripts, plus **tests**, **figures** and **out**.',
      where: 'Git Bash, in the project folder.',
      pattern: 'mkdir src py tests figures out\ntouch src/fluid.h src/project.cpp src/fluid.cpp src/scalar.cpp src/main.cpp src/compare_fluent.py\ntouch py/view.py py/validate.py py/risk.py tests/test_fluid.cpp',
      patternNote: 'Pure setup. Two files are not in the guide\'s list but C++ needs them: **fluid.h** (the list of what the .cpp files share, step 2) and **main.cpp** (the program you run, step 4). **out** holds what the solver writes; it is not saved to Git.',
      check: '{{ls src py}} lists **compare_fluent.py fluid.cpp fluid.h main.cpp project.cpp scalar.cpp** and **risk.py validate.py view.py**.',
    },
    {
      task: 'At the top of **py/view.py**, write down the room as named numbers: its size, the two windows, the door, the four seats, and which seat coughs.',
      goal: 'Every later file reads the room from this one place, so a change is made once. The room is **8 m × 6 m × 3 m**, which is **144.0 m³** of air. Two windows 1.0 m wide and 0.6 m tall sit in the north wall, a door 1.0 m wide and 2.0 m tall in the east wall, and four people sit in it; seat 1 is the one coughing.',
      how: [
        'z is up and 1 unit is 1 metre, in every file of the project. Say that in a comment at the top: the solver, the viewer and the risk script all read these numbers.',
        'Give each thing a name in capitals ({{ROOM}}, {{WINDOWS}}, {{DOOR}}, {{SEATS}}, {{COUGHER}}). Capitals mean a setting the code never changes.',
        'A window is a hole in a flat wall, so it is two x values (where it starts and stops along the wall) plus a sill height and a top height.',
        'Every edge must land on an edge of the 0.2 m grid you build in step 4, which is why the windows are 1.0 m wide and not the lesson picture\'s 1.2 m.',
      ],
      names: [['SHELF', '{{ROOM = (8.0, 6.0, 3.0)}}'], ['BOOKS', '{{WINDOWS}}, {{DOOR}} and {{SEATS}}: lists of numbers in metres'], ['READER', '{{COUGHER = 0}}: seat 1 coughs']],
      where: '**py/view.py**, under {{import pyvista as pv}}. Every later file uses these same numbers, so type them once, here.',
      pattern: "SHELF = (2.0, 0.3, 1.0)                       # length, depth, height in metres\nBOOKS = [(0.5, 0.1), (1.2, 0.1)]              # (x, y) of each book\nREADER = 0                                     # which book is open",
      patternNote: 'Yours: {{ROOM = (8.0, 6.0, 3.0)}}; windows on the north wall (y = 6) from x = 1.2 to 2.2 and 5.2 to 6.2, sill at 1.2 m, top at 1.8 m; the door on the east wall (x = 8) from y = 0.6 to 1.6, 2.0 m high; seats at (1.5, 1.2), (3.0, 1.2), (4.5, 1.2), (6.5, 4.6); {{COUGHER = 0}} (seat 1). z is up, 1 unit = 1 metre.',
      check: 'Add {{print(ROOM[0] * ROOM[1] * ROOM[2])}} for one run: **144.0** m³, the lesson\'s volume. Then delete the print.',
      hints: ['The windows are 1.0 m wide and 0.6 m tall, not the lesson picture\'s 1.2 m: the solver in step 4 uses 0.2 m cells, and every edge must sit on a cell edge (1.2, 2.2, 0.6, 1.6...). The door is 1.0 m wide for the same reason.', "{{WINDOWS = [(1.2, 2.2), (5.2, 6.2)]}}, {{SILL, TOP = 1.2, 1.8}}, {{DOOR = (0.6, 1.6, 2.0)}}, {{SEATS = [(1.5, 1.2), (3.0, 1.2), (4.5, 1.2), (6.5, 4.6)]}}"],
    },
    {
      task: 'Write {{room_meshes()}}: it returns a list of (mesh, colour, opacity) for the room box, the two windows and the door. Boxes only.',
      goal: 'Before any air moves, you want to see what you are filling with air: a see-through room with its two windows and its door in the right walls. The function hands back a list, so this file\'s viewer and the aerosol picture in step 8 draw the same room.',
      how: [
        'A PyVista box is made from its six bounds (x_min, x_max, y_min, y_max, z_min, z_max). The room itself is (0, 8, 0, 6, 0, 3).',
        'The hidden catch: a window is **in** a wall, not beside it. Make it a thin box straddling the wall, about 0.05 m thick around y = 6, or it floats inside the room.',
        'Keep the room nearly clear ({{opacity=0.15}}) so you can see the people through it, and later the aerosol.',
        'Return the list instead of drawing it here: the next card adds the people to the same list, and step 8 draws it under the cloud.',
      ],
      names: [['shelf_meshes', '{{room_meshes}}'], ['out', 'the list you return: room, window 1, window 2, door'], ['BOOKS', '{{WINDOWS}}']],
      where: '**py/view.py**, under the numbers.',
      pattern: "def shelf_meshes():\n    out = [(pv.Box(bounds=(0, 2, 0, 0.3, 1.0, 1.05)), 'white', 0.3)]\n    for x, y in BOOKS:\n        out.append((pv.Box(bounds=(x, x + 0.05, y, y + 0.15, 1.05, 1.3)), 'orange', 1.0))\n    return out",
      patternNote: 'A box is its six bounds (x_min, x_max, y_min, y_max, z_min, z_max), from the lesson. A window is a thin box sitting in the wall: 0.05 m thick around y = 6. The door is a thin box around x = 8.',
      check: 'Nothing to see until the next task. {{len(room_meshes())}} is **4** for now.',
      hints: ["The room: {{pv.Box(bounds=(0, 8, 0, 6, 0, 3))}} with opacity 0.15, so you can see in.", "In a loop over {{WINDOWS}}: {{pv.Box(bounds=(x0, x1, 5.975, 6.025, SILL, TOP))}} in light blue. The door: {{pv.Box(bounds=(7.975, 8.025, DOOR[0], DOOR[1], 0, DOOR[2]))}} in green."],
      mistakes: [['**The windows are inside the room or invisible**', 'Check the y bounds: the north wall is at y = 6, so the window box must straddle 6, not 0.']],
    },
    {
      task: 'Add the four seated people: a box 0.5 m × 0.5 m × 1.2 m tall centred on each seat. The cougher is red, the others orange.',
      goal: 'The four people are what you are protecting, and also obstacles the air must go round. Each is a box 0.5 m across and 1.2 m tall, the size of someone sitting down, and the cougher is red so the source is obvious at a glance.',
      how: [
        'A box 0.5 m across centred on the seat runs from x - 0.25 to x + 0.25, and the same in y: that is why the seats are given as centres.',
        'A seated person is about 1.2 m tall from the floor, so z runs 0 to 1.2. The head is at the top, and step 5 holds the air just above it warm.',
        '{{enumerate}} gives the seat number as well as its position, so you can colour seat {{COUGHER}} red and the other three orange.',
      ],
      names: [['BOOKS', '{{SEATS}}'], ['READER', '{{COUGHER}}'], ['colour', 'red for the cougher, orange for the rest']],
      where: 'Inside {{room_meshes()}}, before the {{return}}.',
      pattern: "for n, (x, y) in enumerate(BOOKS):\n    colour = 'red' if n == READER else 'orange'",
      patternNote: '{{enumerate}} gives the number of each seat as well as its position, so you can pick out the cougher.',
      check: '{{len(room_meshes())}} is now **8**. From seat 1 (the cougher) to seats 2, 3 and 4 is **1.5 m**, **3.0 m** and **6.05 m** ({{math.dist}}).',
      hints: ["{{pv.Box(bounds=(x - 0.25, x + 0.25, y - 0.25, y + 0.25, 0, 1.2))}}"],
    },
    {
      task: 'Show everything in one window, run the viewer, and look at where the windows are relative to the cougher.',
      goal: 'The first thing in this project you can actually look at: the room, the openings and four people, one of them red, and you can orbit round it. Where the openings sit **relative to the cougher** is the whole question of the project.',
      how: [
        'A {{pv.Plotter()}} is the window. You add each mesh to it, and {{pl.show()}} comes last of all: it opens the window and waits until you close it.',
        'Loop over what {{room_meshes()}} returned and unpack each item into its mesh, its colour and its opacity.',
        '{{pl.show_axes()}} puts the direction arrows in the corner, so you can tell which way is up (z, the blue one).',
        'The {{if __name__ == \'__main__\':}} line keeps this window from opening when step 8 imports {{room_meshes}} from the same file.',
      ],
      names: [['shelf_meshes', '{{room_meshes}}'], ['pl', 'your plotter window']],
      where: '**py/view.py**: a {{if __name__ == \'__main__\':}} block at the bottom.',
      pattern: "if __name__ == '__main__':\n    pl = pv.Plotter()\n    for mesh, colour, opacity in shelf_meshes():\n        pl.add_mesh(mesh, color=colour, opacity=opacity)\n    pl.show_axes()\n    pl.show()",
      patternNote: 'The {{if}} line means: only open the window when this file is run, not when another file imports {{room_meshes}} (step 8 does).',
      check: '{{python py/view.py}} opens a see-through room you can orbit with four boxes in it, one red. Window 1 is straight across the room from the cougher: same x, **4.8 m** away in y. The door is **6.5 m** from the cougher, on the right wall.',
      mistakes: [['**The window opens and closes at once, or nothing appears**', 'You forgot {{pl.show()}}, or it is not the last line.'], ['**Everything is flat**', 'Use the mouse: left-drag to orbit. z (up) is the blue axis.']],
    },
    GIT('Step 1: the waiting room in 3D', '.gitignore py/ src/ tests/'),
  ],
  // Guide step 2 = page 2: write the divergence check first
  [
    {
      task: 'Install a C++ compiler. On Windows that is **MSYS2**, which gives you {{g++}} (the compiler) and {{make}}.',
      where: 'Your browser and the MSYS2 window. Mac: run {{xcode-select --install}} instead and skip to the check. Linux: {{sudo apt install g++ make}}.',
      pattern: '# 1. Download and run the installer from msys2.org (keep the folder C:\\msys64).\n# 2. In the "MSYS2 UCRT64" window it opens, run:\npacman -S --needed mingw-w64-ucrt-x86_64-gcc mingw-w64-ucrt-x86_64-make\n# 3. Windows search: "Edit the system environment variables" -> Environment Variables\n#    -> Path (your user) -> New -> C:\\msys64\\ucrt64\\bin -> OK\n# 4. Close Git Bash and open it again.',
      patternNote: 'Pure setup. Python reads your file line by line as it runs; C++ is first translated whole by {{g++}} into a program (.exe), then you run that program.',
      check: 'In a **new** Git Bash: {{g++ --version}} prints a line starting **g++** with a version number (13 or newer is fine).',
      mistakes: [['**bash: g++: command not found**', 'Git Bash was open before you changed Path, or the Path entry has a typo. Check that **C:\\msys64\\ucrt64\\bin\\g++.exe** exists, then reopen Git Bash.'], ['**pacman asks "Proceed with installation? [Y/n]"**', 'Press Enter. If it asks which members of a group to install, Enter again takes all.']],
    },
    {
      task: 'Make {{make}} work in Git Bash. MSYS2 calls it {{mingw32-make}}; give it the short name.',
      where: 'Git Bash.',
      pattern: 'echo "alias make=mingw32-make" >> ~/.bashrc\nsource ~/.bashrc\nmake --version',
      patternNote: 'Setup. An alias is a nickname for a command, like {{import numpy as np}} for a module. Mac and Linux already have {{make}}: skip this.',
      check: '{{make --version}} prints **GNU Make** and a version number.',
      mistakes: [['**make: *** No targets specified and no makefile found.**', 'That means make works. It only needs a Makefile, which you write in task 6.']],
    },
    {
      task: 'Write **src/fluid.h**: the cell types, a {{struct Grid}} holding the grid, and one line for each function the .cpp files will share.',
      goal: 'C++ needs one list of what the solver\'s files share. Writing it first forces you to decide what a grid **is** before any maths: the lesson\'s staggered grid, with the sideways speeds on the left and right faces, the up and down speeds on the bottom and top faces, and pressure and cell type in the middle of each cell.',
      how: [
        'A header is read by every .cpp file that {{#include}}s it. {{#pragma once}} means read me only once per file.',
        'A {{struct}} is a box of named fields, like a Python dataclass, except every field names its type: {{int}}, {{double}}, {{std::vector<double>}} (a list of decimals).',
        'The sizes come straight from the staggered picture: u has (nx + 1) × ny faces, v has nx × (ny + 1), and p and type have one per cell.',
        'A **declaration** is a function\'s name, inputs and output, ending in a semicolon. It lets any file call the function while the real code lives elsewhere. Default values (like {{int nz = 1}}) go here and nowhere else.',
      ],
      names: [['Shelf', '{{Grid}}'], ['make_shelf', '{{make_grid}}'], ['total', 'your {{divergence}}, {{max_divergence}} and {{project}} lines']],
      where: '**src/fluid.h**, the whole file.',
      pattern: '// Python:  @dataclass\n//          class Shelf: n: int; width: float; books: list[float]\n#pragma once\n#include <vector>\n\nstruct Shelf {\n    int n;                       // every field has a type\n    double width;\n    std::vector<double> books;   // a list of decimals\n};\n\nShelf make_shelf(int n, double width);       // a declaration: name, inputs, output; ends with ;\ndouble total(const Shelf& s, int k = 0);     // const Shelf& = read it, do not copy it; k = 0 is a default',
      patternNote: 'Yours: {{const int AIR = 0, WALL = 1, INLET = 2, OUTLET = 3;}}, then {{struct Grid}} with {{int nx, ny, nz;}}, {{double dx;}}, {{std::vector<double> u, v, p;}} and {{std::vector<int> type;}}. Then declare {{make_grid}}, {{idx}}, {{iu}}, {{iv}}, {{divergence}}, {{max_divergence}} and {{project}}.',
      check: 'Nothing to compile yet: a header is only read by the .cpp files that {{#include}} it.',
      hints: ['{{u}} lives on the left/right faces: (nx + 1) × ny of them. {{v}} on the bottom/top faces: nx × (ny + 1). {{p}} and {{type}}: one per cell (the lesson\'s staggered grid). {{nz}} stays 1 until step 4.', 'Declarations: {{Grid make_grid(int nx, int ny, double dx, int nz = 1);}}, {{int idx(const Grid& g, int i, int j, int k = 0);}} (the same shape for {{iu}} and {{iv}}), {{double divergence(const Grid& g, int i, int j, int k = 0);}}, {{double max_divergence(const Grid& g);}}, {{int project(Grid& g, double tol, int max_sweeps);}}'],
      mistakes: [['**error: expected \';\' after struct definition**', 'A struct ends with {{};}}: brace **and** semicolon.']],
    },
    {
      task: 'In **src/project.cpp**, write {{make_grid}} (all zeros, a ring of WALL cells round the edge) and the three index functions {{idx}}, {{iu}}, {{iv}}.',
      goal: 'A grid of still air with a wall round the edge, and the one function that turns (i, j) into a place in a flat list. {{make_grid(32, 32, 0.1)}} gives 32 × 32 cells of 0.1 m, of which the inner 30 × 30 are air. Get the index right once and you never think about it again: on a 4-wide grid, cell (2, 1) is box **6**.',
      how: [
        'C++ has no NumPy arrays: a field is one long row of numbers and you work out the box number yourself, with the lesson\'s {{i + nx * (j + ny * k)}}.',
        'The u faces have one more column than the cells, so {{iu}} uses {{nx + 1}}; the v faces have one more row, so {{iv}} uses {{ny + 1}}. Each field has its own width.',
        '{{assign(n, 0.0)}} fills a vector with n zeros, like {{[0.0] * n}} in Python.',
        'The outer ring of cells is WALL: {{i == 0 || i == nx - 1 || j == 0 || j == ny - 1}}. Those cells are the room\'s walls for the rest of the project.',
      ],
      names: [['make_shelf', '{{make_grid}}'], ['s.books', '{{g.u}}, {{g.v}}, {{g.p}} and {{g.type}}']],
      where: '**src/project.cpp**, starting with {{#include "fluid.h"}}, {{#include <cmath>}} and {{#include <algorithm>}}.',
      pattern: '// Python: def make_shelf(n, width): return Shelf(n, width, [0.0] * n)\nShelf make_shelf(int n, double width) {\n    Shelf s;\n    s.n = n; s.width = width;\n    s.books.assign(n, 0.0);          // n zeros\n    for (int i = 0; i < n; i++)      // Python: for i in range(n):\n        if (i == 0 || i == n - 1)    // || is "or", && is "and"\n            s.books[i] = 1.0;\n    return s;\n}',
      patternNote: 'The lesson\'s flat index, written once: cells are {{i + nx * (j + ny * k)}}. The u faces have one more column, so {{iu}} uses {{nx + 1}}; the v faces have one more row, so {{iv}} uses {{ny + 1}}. A default ({{k = 0}}) goes in the header only, not here.',
      check: 'Checked by the first test in task 6: {{idx(g, 2, 1)}} on a 4-wide grid is **6**.',
      hints: ['A cell is WALL when {{i == 0 || i == nx - 1 || j == 0 || j == ny - 1}}. So {{make_grid(32, 32, 0.1)}} has 30 × 30 air cells inside a wall ring.', '{{int idx(const Grid& g, int i, int j, int k) { return i + g.nx * (j + g.ny * k); } }}, {{iu}}: {{i + (g.nx + 1) * (j + g.ny * k)}}, {{iv}}: {{i + g.nx * (j + (g.ny + 1) * k)}}'],
      mistakes: [['**error: redefinition of default argument**', 'You wrote {{int k = 0}} in project.cpp too. Defaults go only in fluid.h.']],
    },
    {
      task: 'Write {{divergence(g, i, j, k)}} (the lesson\'s out-minus-in over dx) and {{max_divergence(g)}} (the biggest size of it over the AIR cells).',
      goal: 'Divergence asks whether more air is leaving a cell than entering it. It is the one thing about this solver you can test exactly, and it catches nearly every bug. The lesson\'s cell (0.2 in on the left, 0.5 out on the right, 0.1 in at the bottom, 0.1 out at the top, cells of 0.1 m) comes out at **3** per second.',
      how: [
        'Out minus in, over the cell size: (right face - left face + top face - bottom face) / dx.',
        'Cell (i, j) has its left face at {{iu(g, i, j)}} and its right face at {{iu(g, i + 1, j)}}: same i, one further along. Mixing those two up is the classic staggered-grid mistake.',
        'The division by dx is what makes it a rate per second. Without it your answer is ten times too small on a 0.1 m grid.',
        '{{max_divergence}} walks every cell, skips anything that is not AIR (a wall has no air to conserve) and keeps the biggest size, with {{std::abs}}.',
      ],
      names: [['biggest', '{{max_divergence}}'], ['s.books[i]', '{{divergence(g, i, j)}} at every AIR cell']],
      where: '**src/project.cpp**, under the index functions.',
      pattern: 'double biggest(const Shelf& s) {\n    double m = 0.0;\n    for (int i = 0; i < s.n; i++)\n        m = std::max(m, std::abs(s.books[i]));   // Python: max(m, abs(x))\n    return m;\n}',
      patternNote: 'Cell (i, j) has its left face at {{iu(g, i, j)}} and its right face at {{iu(g, i + 1, j)}}; bottom {{iv(g, i, j)}}, top {{iv(g, i, j + 1)}}. Wall cells do not count: skip them with {{if (g.type[idx(g, i, j)] != AIR) continue;}}.',
      check: 'Checked by the second test: the lesson\'s cell (0.2 in, 0.5 out, 0.1 and 0.1, dx = 0.1) gives **3**.',
      hints: ['{{return (g.u[iu(g, i + 1, j)] - g.u[iu(g, i, j)] + g.v[iv(g, i, j + 1)] - g.v[iv(g, i, j)]) / g.dx;}}'],
      mistakes: [['**The test gives 0.3, not 3**', 'You forgot {{/ g.dx}}.'], ['**max_divergence is always about 0.4 or more on a still grid**', 'You included the WALL cells. Skip them.']],
    },
    {
      task: 'Paste the test file and write the **Makefile**, then run {{make test}} and read the error.',
      where: '**tests/test_fluid.cpp** (the code below) and a new file **Makefile** (no extension) in the project folder (the second pattern).',
      pattern: TEST_FILE + '\n\n# ---- Makefile ----\n' + MAKEFILE_2,
      patternNote: 'Setup: the guide gives no test code, so copy these as they are. No test library is needed: {{check}} plays the part of Python\'s {{assert}}, and {{main}} runs the tests like {{pytest}} would. In the Makefile the indented lines must start with a **Tab**, not spaces.',
      check: 'It compiles, then stops at the **link** stage: **undefined reference to `project(Grid&, double, int)\'** and **collect2.exe: error: ld returned 1 exit status**. That is the guide\'s starting point: the test calls {{project}}, which does not exist yet.',
      mistakes: [
        ['**Makefile:9: *** missing separator. Stop.**', 'Your editor put spaces before {{$(CXX)}}. Replace them with one Tab (in VS Code: bottom bar, "Spaces: 4", "Indent Using Tabs").'],
        ['**fatal error: ../src/fluid.h: No such file or directory**', 'You ran {{make}} from inside **tests**. Run it from the project folder, where the Makefile is.'],
        ['**src/project.cpp:10:79: error: expected \';\' before \'}\' token**', 'How to read any compiler error: file, **line 10**, column 79, then what it wanted. A missing {{;}} is reported at the next character. Fix the **first** error and compile again: later ones are often knock-ons.'],
      ],
    },
    {
      task: 'Add an empty {{project}} that does nothing, so the tests can run and you see the projection test fail for the right reason.',
      where: '**src/project.cpp**, at the bottom.',
      pattern: 'int project(Grid& g, double tol, int max_sweeps) {\n    return 0;    // no sweeps yet: step 3 fills this in\n}',
      patternNote: 'Setup: a placeholder, copy it.',
      check: '{{make test}}: **PASS** for the index and the one cell, then **before: max divergence 3.4995**, **after 0 sweeps: max divergence 3.50e+00**, **FAIL** for the projection, and **2 passed, 1 failed**. make then says **Error 1**: the test program returns 1 when a test fails, like pytest.',
    },
    GIT('Step 2: grid, divergence and the tests, failing first'),
  ],
  // Guide step 3 = page 3: write Stable Fluids in 2D first
  [
    {
      task: 'Write the real {{project}}: work out every AIR cell\'s divergence once, then sweep the lesson\'s pressure formula over the cells until the leftover divergence is below {{tol}}. Update {{p}} **in place**.',
      goal: 'The heart of the solver. The swirl in the test has air pouring out of the middle: its worst divergence is **3.4995** per second. These sweeps find the pressure whose push exactly cancels that, and after about **1630** sweeps the worst left is below **1e-6**, the guide\'s one hard requirement.',
      how: [
        'Work out every AIR cell\'s divergence **once**, into an array {{d}}, before any sweeping. It is the right-hand side of the lesson\'s pressure equation and must not change while you sweep.',
        'One sweep sets each cell\'s pressure from its neighbours: p = (sum of the open neighbours − dx² × div) ÷ how many there are. A WALL is not a neighbour at all; an OUTLET is a neighbour holding p = 0.',
        'Write the new p straight into {{g.p}}, so the next cell in the sweep already sees it. That is what makes it settle instead of stalling.',
        'After each sweep, measure what is left in each cell, {{d - (s - n * p) / dx²}}, and stop when the worst of those is below {{tol}} (or at {{max_sweeps}}, so it can never spin forever).',
        'Only when the sweeps are done, subtract the push: every face between two open cells loses (p on the far side − p on the near side) ÷ dx. That line is what actually changes the air.',
      ],
      names: [['t[i]', '{{g.p[c]}}: the pressure in cell c'], ['worst', 'the biggest leftover divergence in this sweep'], ['n', 'how many of the four neighbours are open']],
      where: '**src/project.cpp**: replace the placeholder. Put a small helper {{neighbours(g, i, j, s, n)}} above it.',
      pattern: '// Python: while sweep < max_sweeps: ...; if worst < tol: break\nint sweep = 0;\nwhile (sweep < max_sweeps) {\n    sweep++;\n    for (int i = 1; i < n - 1; i++)\n        t[i] = (t[i - 1] + t[i + 1]) / 2;    // writes into t itself: the next cell already sees the new t[i - 1]\n    double worst = /* biggest leftover */ 0.0;\n    if (worst < tol) break;\n}',
      patternNote: 'The lesson\'s board: p = (sum of neighbours − dx² × div) ÷ n, where n counts the neighbours that are AIR or OUTLET (walls are not neighbours; an OUTLET holds p = 0). The leftover in a cell is {{d - (s - n * p) / dx²}}. After the loop, subtract the push from every face between two open cells: {{u -= (p_right - p_left) / dx}}.',
      check: '{{make test}}: **after 1630 sweeps: max divergence 9.95e-07** and **3 passed, 0 failed**.',
      hints: ['{{neighbours}} adds up {{p}} over the 4 neighbours that are AIR (OUTLET adds 0) and counts them in {{n}}. Pass {{s}} and {{n}} as {{double& s, int& n}}: the {{&}} lets the function write into your variables (Python would return a tuple).', 'Inside the sweep: {{double s; int n; neighbours(g, i, j, s, n);}} then {{g.p[c] = (s - h2 * d[c]) / n;}} with {{h2 = g.dx * g.dx}}. Second loop: {{worst = std::max(worst, std::abs(d[c] - (s - n * g.p[c]) / h2));}}', 'After the loop, for each open cell c with an open left neighbour: {{g.u[iu(g, i, j)] -= (p_of(g, c) - p_of(g, idx(g, i - 1, j))) / g.dx;}}, the same for {{v}} with the cell below. {{p_of}} returns 0 for an OUTLET, else {{g.p[c]}}; {{opens(t)}} is {{t == AIR || t == OUTLET}}. Mark both {{static}}: helpers only this file uses.'],
      mistakes: [
        ['**It passes after about 1235 sweeps, but later, in the room runs of step 4, every step prints the maximum, 20000**', 'You wrote the new p into a second array (plain Jacobi, as in the lesson). On this symmetric test field that converges, but on almost any other field it stalls: with a little noise added it stops at about **0.106** and never reaches 1e-6. Write into {{g.p}} directly.'],
        ['**FAIL, and the divergence got bigger**', 'A sign. It is {{s - h2 * d[c]}} and then {{u -= (right - left)}}. Check with the lesson\'s board: neighbours 1, 2, 3, 4, dx = 0.1, div = 20 gives p = 2.45.'],
        ['**It never stops and the numbers are nan**', 'A cell with n = 0 (walled in on every side) divides by zero. Only update when {{n > 0}}.'],
      ],
    },
    {
      task: 'Make the sweeps faster with over-relaxation: move p a little **past** the formula\'s value each time.',
      goal: 'The same answer in a tenth of the time. Each sweep the pressure creeps towards its value; pushing it a fixed factor **past** that value gets there far sooner: **162** sweeps instead of 1630.',
      how: [
        'Write the update as "move from where you are towards the target": {{p += OMEGA * (target - p)}}. OMEGA = 1 is exactly the update you already have.',
        'Between 1 and 2 it overshoots on purpose and settles faster; at 2 or above it never settles at all. 1.9 is the fastest safe value on this grid.',
        'The answer does not change, because the stopping test is still the leftover divergence below 1e-6. A poor OMEGA costs sweeps, never accuracy.',
      ],
      names: [['guess', '{{g.p[c]}}'], ['target', '{{(s - h2 * d[c]) / n}}, the formula\'s value for this cell']],
      where: '**src/project.cpp**: a line {{double OMEGA = 1.9;}} above {{project}}, and your update line.',
      pattern: 'guess += 1.9 * (target - guess);   // 1.0 = plain update; between 1 and 2 = overshoot on purpose',
      patternNote: 'Each sweep the pressure creeps towards its answer; overshooting by a fixed factor gets there in far fewer sweeps, and the answer is the same. Above 2 it blows up.',
      check: '{{make test}}: **after 162 sweeps** instead of 1630, still **3 passed**. Try {{OMEGA = 1.5}}: 651 sweeps; 1.7: 377; 1.8: 242.',
      hints: ['{{if (n > 0) g.p[c] += OMEGA * ((s - h2 * d[c]) / n - g.p[c]);}}'],
      mistakes: [['**It gets slower, or the divergence grows**', 'OMEGA must be between 1 and 2. 2.0 or more never settles.']],
    },
    {
      task: 'In **src/fluid.cpp**, write {{u_free}} and {{v_free}} (a face between two AIR cells, the only ones advection and diffusion change) and the 2D {{sample(f, sx, sy, x, y)}}: bilinear reading of a grid at a position measured in cells. Add **fluid.cpp** to the Makefile.',
      goal: 'Two helpers the rest of the solver leans on. {{u_free}} says whether a face is one the flow may change (air on both sides; a face touching a wall or an inlet is fixed). {{sample}} reads a field at a position **between** cells by blending the ones around it, which is what look-back advection needs: the middle of 1, 2, 3, 4 is **2.5**.',
      how: [
        'Positions here are measured in cells, not metres: 0.5 means half way between cell 0 and cell 1. The caller divides metres by dx first.',
        'Bilinear means across, then up: blend the bottom row, blend the top row, then blend those two answers by the leftover height.',
        'The hidden catch: {{(int)x}} chops the decimals, so at the very last cell {{i0 + 1}} would read past the end of the vector. Clamp the position first, then clamp {{i0}} to {{sx - 2}}.',
        'The value at (i, j) in a field of width sx is {{f[i + sx * j]}}: the same flat idea as {{idx}}, but each field has its own width, which is why sx and sy are passed in.',
      ],
      names: [['blend', '{{sample}}, done twice: across, then up'], ['f, n, x', 'the field, its width, and the position in cells']],
      where: '**src/fluid.cpp** (new code, under {{#include "fluid.h"}}), declarations in **fluid.h**, and {{SRC = src/project.cpp src/fluid.cpp}} in the Makefile.',
      pattern: '// Python: np.interp in 1D, clamped at the ends\ndouble blend(const std::vector<double>& f, int n, double x) {\n    x = std::clamp(x, 0.0, n - 1.0);\n    int i0 = std::min((int)x, n - 2);     // (int) chops the decimals, like int() in Python\n    double fx = x - i0;\n    return f[i0] * (1 - fx) + f[i0 + 1] * fx;\n}',
      patternNote: 'The lesson\'s bilinear: across, then up. Value at (i, j) is {{f[i + sx * j]}}. Then add this fourth test to the test file, and call it in {{main}}: {{void test_sample() { std::vector<double> f = {1, 2, 3, 4}; check(std::abs(sample(f, 2, 2, 0.5, 0.5) - 2.5) < 1e-12, "sample: 2.5 in the middle of 1, 2, 3, 4"); } }}',
      check: '{{make test}}: **4 passed, 0 failed**.',
      hints: ['{{u_free(g, i, j)}}: {{i >= 1 && i <= g.nx - 1}} and both cells {{(i - 1, j)}} and {{(i, j)}} are AIR. {{v_free}}: the same with j.', 'Blend the bottom row across ({{a}}), the top row across ({{b}}), then {{return a * (1 - fy) + b * fy;}}'],
      mistakes: [['**Segmentation fault, or garbage numbers far from the walls**', 'Reading past the end of a vector. Clamp first, then {{i0 = std::min((int)x, sx - 2)}}, so {{i0 + 1}} is still inside.']],
    },
    {
      task: 'Write {{velocity_at(g, x, y, uu, vv)}} and {{advect(g, dt)}}: for every free face, find where it is in metres, look back by velocity × dt, and read the old field there.',
      goal: 'Advection is the air carrying itself along, and the lesson\'s trick is to look **backwards**: for each face, ask where the air that is here now came from a moment ago, and read the old field at that spot. It is stable at any step size, which is why this solver can later take 1-second steps.',
      how: [
        'Copy the whole grid first ({{Grid old = g;}} copies a struct in C++). Every read must come from {{old}}, or faces done earlier in the loop would change the answer for the rest.',
        'Each face has a position in metres, from the staggered picture: a u face (i, j) sits at x = i × dx, y = (j + 0.5) × dx. Half a cell wrong here smears the whole flow diagonally.',
        'Look back with a minus: {{x -= dt * uu}} and {{y -= dt * vv}}, using the velocity **at that face**, which is what {{velocity_at}} is for.',
        '{{velocity_at}} hands back two numbers through {{double& uu, double& vv}}. The {{&}} lets it write into your variables, where Python would return a tuple.',
        'Only free faces are advected. Fixed faces (walls, an inlet, the lid) keep the value you gave them.',
      ],
      names: [['old', 'your copy of the grid as it was before this step'], ['g.thing[n]', '{{g.u[iu(g, i, j)]}}, then the same for {{g.v}}'], ['shift_x, shift_y', 'the half cells: 0 and 0.5 for a u face, 0.5 and 0 for a v face']],
      where: '**src/fluid.cpp**, under {{sample}}.',
      pattern: 'Grid old = g;                       // Python: old = copy.deepcopy(g); C++ copies a struct on =\nfor (...) {\n    double x = pos_x, y = pos_y;\n    x -= dt * speed_x; y -= dt * speed_y;     // the lesson\'s look-back: x - u dt\n    g.thing[n] = sample(old.thing, w, h, x / g.dx - shift_x, y / g.dx - shift_y);\n}',
      patternNote: 'Positions from the staggered picture: a u face (i, j) is at x = i × dx, y = (j + 0.5) × dx; a v face at x = (i + 0.5) × dx, y = j × dx. To read u at a point, divide by dx and shift y by 0.5: {{sample(g.u, g.nx + 1, g.ny, x / h, y / h - 0.5)}}. For v shift x instead.',
      check: 'Nothing new to run yet: the step test in task 6 runs it. It must compile: {{make test}} still gives **4 passed**.',
      hints: ['{{velocity_at}} returns two numbers through {{double& uu, double& vv}}: {{uu = sample(g.u, g.nx + 1, g.ny, x / h, y / h - 0.5); vv = sample(g.v, g.nx, g.ny + 1, x / h - 0.5, y / h);}}', 'For a free u face: {{double x = i * h, y = (j + 0.5) * h; velocity_at(old, x, y, uu, vv); x -= dt * uu; y -= dt * vv; g.u[iu(g, i, j)] = sample(old.u, g.nx + 1, g.ny, x / h, y / h - 0.5);}}'],
      mistakes: [['**The flow drifts against the arrows**', 'You looked forward ({{x += dt * uu}}). Look **back**: minus.'], ['**Results change depending on loop order**', 'You read from {{g}} while writing into it. Read velocities and values from {{old}}.']],
    },
    {
      task: 'Write {{diffuse(g, nu, dt, sweeps)}}: the lesson\'s implicit step, new = (old + a × sum of 4 neighbours) ÷ (1 + 4a), swept in place. A neighbour face inside a wall counts as its mirror image.',
      goal: 'Viscosity: fast air drags its slower neighbours along. Done the lesson\'s **implicit** way, it is stable at any step size. The whole formula is one number, a = nu × dt ÷ dx²; with nu = 0.01, dt = 0.1 and dx = 0.1 that is **0.1**.',
      how: [
        'a says how far the spreading reaches in one step, measured in cells. It is the only number in the method.',
        'Copy the old values first: the new value needs the old one at the same face, and the sweeps overwrite as they go.',
        'Sweeping the same formula about 20 times is plenty here. It is the same in-place sweep idea as the pressure solve, on a much easier problem.',
        'The hidden catch is the wall. Use the mirror value across it, so the air exactly **on** the wall ends up at the wall\'s own speed (0, or 1 m/s for a moving lid) rather than half a cell\'s worth too fast.',
      ],
      names: [['nb', 'the neighbour face\'s value'], ['me', 'the value at the face you are updating'], ['side', 'your mirror helper, used only for the neighbours across the flow']],
      where: '**src/fluid.cpp**, under {{advect}}.',
      pattern: '// across a wall, use the mirror value, so the speed is exactly the wall\'s speed ON the wall\nstatic double side(double nb, bool nb_free, double me) { return nb_free ? nb : 2.0 * nb - me; }\n// Python:  nb if nb_free else 2 * nb - me',
      patternNote: 'That one helper is the **no-slip** wall: air touching a wall moves with the wall, so the wall face holds the wall\'s speed (0, or the lid\'s 1), and mirroring puts that speed half a cell out, on the wall itself. Use it for the two neighbours **across** the flow (for u: the faces above and below); the two **along** it are used as they are.',
      check: 'Compiles; still **4 passed**. With nu = 0.01, dt = 0.1 and dx = 0.1, a = **0.1**.',
      hints: ['Copy first: {{std::vector<double> u0 = g.u, v0 = g.v;}} and {{double a = nu * dt / (g.dx * g.dx);}}', 'For a free u face {{f = iu(g, i, j)}}, {{me = g.u[f]}}: {{sum = g.u[iu(g, i - 1, j)] + g.u[iu(g, i + 1, j)] + side(g.u[iu(g, i, j - 1)], u_free(g, i, j - 1), me) + side(g.u[iu(g, i, j + 1)], u_free(g, i, j + 1), me);}} then {{g.u[f] = (u0[f] + a * sum) / (1 + 4 * a);}}'],
      mistakes: [['**The air right beside a wall slides along as if the wall were not there (and in Go further: validation the cavity barely moves)**', 'The mirror is missing: without it the wall\'s speed counts half a cell too far in. Check that {{side}} is used for the across-the-flow neighbours.']],
    },
    {
      task: 'Write {{step(g, nu, dt)}}: advect, diffuse with 20 sweeps, project to 1e-6, and return the sweeps used. Add a fifth test that one whole step leaves the divergence below 1e-6.',
      goal: 'The whole solver in one function, in the lesson\'s order: advect, diffuse, project. Everything added later is either a force before it or a scalar carried after it. One whole step on the swirl needs **160** sweeps and still ends below 1e-6 (**9.52e-07**).',
      how: [
        'Advect first (the air carries itself), then diffuse (viscosity), then project (take the squeeze back out). Projection must be **last**, or the step ends with divergence left in it.',
        'Diffusion gets 20 sweeps; projection gets a tolerance of 1e-6 and a cap of 20,000 sweeps.',
        'Return the sweeps projection used. It is the one number that tells you the solver is healthy, and the room runs in step 4 print it.',
      ],
      names: [['test_step', 'copy it as it is: this is the guide\'s "divergence below 1e-6 after projection" check']],
      where: '**src/fluid.cpp** for {{step}}; **tests/test_fluid.cpp** for the test, called from {{main}}.',
      pattern: 'void test_step() {\n    Grid g = make_grid(32, 32, 0.1);\n    swirl(g);\n    project(g, 1e-6, 20000);\n    int sweeps = step(g, 0.01, 0.1);\n    std::printf("  one step: %d sweeps, max divergence %.2e\\n", sweeps, max_divergence(g));\n    check(max_divergence(g) < 1e-6, "divergence below 1e-6 after a whole step");\n}',
      patternNote: 'The test is setup, copy it. {{step}} is three lines and a return, in the lesson\'s order (forces come in step 5).',
      check: '{{make test}}: **one step: 160 sweeps, max divergence 9.52e-07** and **5 passed, 0 failed**. That is the guide\'s "divergence below 1e-6 after projection".',
      hints: ['{{int step(Grid& g, double nu, double dt) { advect(g, dt); diffuse(g, nu, dt, 20); return project(g, 1e-6, 20000); } }}'],
    },
    GIT('Step 3: Stable Fluids in 2D, divergence test passing'),
  ],
  // Guide step 4 = Go further: validation (outside the main path)
  [
    {
      task: 'Add a {{poiseuille()}} case to **src/main.cpp**: a 5 m × 1 m channel of 0.05 m cells (a 102 × 22 grid with its wall ring), INLET cells down the left at 0.1 m/s, OUTLET cells down the right, nu = 0.01, dt = 0.1, 3000 steps. Then write the profile 4 m from the inlet to **out/poiseuille.csv**.',
      goal: 'You already have **src/main.cpp**, its {{main}} dispatch and the Makefile\'s {{fluid}} target from step 4, and the whole 2D solver from step 3. This Go further step puts the solver next to two flows whose answers are known exactly: a channel (a parabola you can write down) and the lid-driven cavity (a published table).',
      where: '**src/main.cpp**, beside {{room}}, with {{if (what == "poiseuille") poiseuille();}} in {{main}}.',
      pattern: '// Python: with open("out/a.csv", "w") as out: out.write("y,u\\n")\nstd::ofstream out("out/a.csv");\nout << "y,u\\n";\nout << 0.025 << "," << 0.1 << "\\n";',
      patternNote: 'You wrote the same two lines in step 4 to save the room\'s results. The face u(1, j) between an INLET cell and the first AIR cell holds the inlet speed and is never changed (it is not free). 4 m from the inlet is the u face {{i = 81}}. Write y = (j − 0.5) × dx for j = 1 to 20.',
      check: '{{make fluid}} then {{./fluid poiseuille}} runs for about **20 s**. If you print the sweeps, the very first step needs **5354** (the whole channel starts moving); later steps need about 1 to 11. **out/poiseuille.csv** has a header and 20 rows.',
      hints: ["{{for (int j = 1; j < g.ny - 1; j++) { g.type[idx(g, 0, j)] = INLET; g.type[idx(g, g.nx - 1, j)] = OUTLET; g.u[iu(g, 1, j)] = 0.1; } }}", '{{for (int s = 1; s <= 3000; s++) step(g, 0.01, 0.1);}} then {{out << (j - 0.5) * g.dx << "," << g.u[iu(g, 81, j)] << "\\n";}}'],
      mistakes: [['**No such file or directory for out/poiseuille.csv (the file is just not there)**', 'C++ does not make folders. Make **out** once ({{mkdir out}}) and run from the project folder.'], ['**undefined reference to `WinMain\'**', 'main.cpp has no {{int main}}, or it is spelled differently.']],
    },
    {
      task: 'In **py/validate.py**, run the solver, read the profile, and compare it with the lesson\'s parabola, with u_max = 1.5 × the inlet speed. Report the biggest error as a % of u_max.',
      where: '**py/validate.py** (new code). Run it from the project folder.',
      pattern: "import os, subprocess\nimport numpy as np\n\nEXE = 'fluid.exe' if os.name == 'nt' else './fluid'\nsubprocess.run([EXE, 'poiseuille'], check=True)   # like typing it in Git Bash\ny, u = np.loadtxt('out/poiseuille.csv', delimiter=',', skiprows=1).T",
      patternNote: 'The same mass goes through every slice of the channel, so the mean speed stays 0.1; a parabola with mean 0.1 peaks at 1.5 × 0.1 = 0.15 (the lesson\'s u(y) = 4 u_max y (H − y) ÷ H², H = 1).',
      check: '{{python py/validate.py}} prints a biggest error of about **0.87%** of u_max (the guide wants under 2%). The fastest point is **0.1487 m/s** against 0.15, and the mean is **0.1000**.',
      hints: ['{{exact = 4 * 0.15 * y * (1 - y)}}, then {{err = 100 * np.max(np.abs(u - exact)) / 0.15}}'],
      mistakes: [['**About 50% error**', 'You compared with u_max = 0.1. The inlet speed is the **mean**; the peak is 1.5 times it.'], ['**FileNotFoundError: fluid.exe**', 'Run {{make fluid}} first, and run Python from the project folder.']],
    },
    {
      task: 'Add a {{cavity(n, t_end, dt)}} case: an n × n box of side 1 m, the lid moving at 1 m/s, nu = 0.01 (Re = 100, from the lesson). Write u down the vertical centre line to **out/cavity.csv**.',
      where: '**src/main.cpp**, and {{if (what == "cavity") cavity(32, 20, 0.02);}} in {{main}}.',
      pattern: 'for (int i = 1; i < g.nx; i++) g.u[iu(g, i, g.ny - 1)] = 1.0;   // the lid: the u faces inside the top wall row',
      patternNote: 'This one line is setup. The faces inside the top wall row are never free, so they keep 1.0, and {{diffuse}}\'s mirror makes the air touching the lid move at 1 m/s. Grid: {{make_grid(n + 2, n + 2, 1.0 / n)}}. The centre line is the u face {{i = n / 2 + 1}}.',
      check: '{{./fluid cavity}} takes about **2 s** (32 × 32, 1000 steps of 0.02 s). The divergence printed stays below 1e-6 every step.',
      hints: ['Write rows {{(j - 0.5) * g.dx}} and {{g.u[iu(g, n / 2 + 1, j)]}} for j = 1 to n.'],
    },
    {
      task: 'In **validate.py**, compare the cavity line with Ghia, Ghia and Shin (1982), Table I, Re = 100, at its 17 heights. Measure errors as a % of the lid speed, as the lesson said.',
      where: '**py/validate.py**, under the Poiseuille part. Type the 17 (y, u) pairs of the table as a list {{GHIA}}; the lesson\'s widget shows them too.',
      pattern: "yy = np.r_[0.0, y, 1.0]           # add the floor (u = 0) and the lid (u = 1)\nuu = np.r_[0.0, u, 1.0]\nmine = np.interp(G[:, 0], yy, uu)   # your u at Ghia's heights",
      check: 'Biggest error about **2.08%** of the lid speed (the guide wants under 5%), at y = **0.7344**, where u crosses zero. RMSE **0.0094**. Your lowest u is about **−0.194** against Ghia\'s −0.2109.',
      hints: ['{{err = 100 * np.max(np.abs(mine - G[:, 1])) / 1.0}}'],
      mistakes: [['**Errors of 100% near y = 0.73**', 'You divided by Ghia\'s own value there (0.00332). Divide by the lid speed, 1.'], ['**Over 5%**', 'Usually the lid: check that {{side}} mirrors across fixed faces, and that the lid faces hold 1.0. A 64 × 64 grid ({{cavity(64, 20, 0.02)}}, about 20 s) brings it down to about **1.05%**.']],
    },
    {
      task: 'Plot both comparisons and save them in **figures**.',
      where: '**py/validate.py**, at the bottom.',
      pattern: "import matplotlib.pyplot as plt\nfig, ax = plt.subplots()\nax.plot(u, y, label='solver')\nax.plot(exact, y, '--', label='exact')\nax.legend(); ax.set_xlabel('u (m/s)'); ax.set_ylabel('y (m)')\nfig.savefig('figures/poiseuille.png', dpi=150)",
      patternNote: 'Speed across, height up, as the lesson drew it. For the cavity, plot Ghia as dots and your line through them, and put "Ghia et al. 1982, Table I, Re = 100" in the title.',
      check: '**figures/poiseuille.png**: the two curves lie on top of each other. **figures/cavity.png**: your line passes through the 17 dots, a little shallow at the bottom of the S.',
    },
    GIT('Go further, validation: Poiseuille and cavity', 'src/ py/ tests/ figures/ Makefile'),
  ],
  // Guide step 5 = page 4: go to 3D with a real room
  [
    {
      task: 'Give the grid its third direction: {{w}} on the bottom/top faces, an {{iw}} index, and a wall ring at the floor and ceiling when {{nz > 1}}. Add the lesson\'s 3D index test.',
      goal: 'The same grid with a third direction: {{w}} on the bottom and top faces, a floor and a ceiling in the wall ring, and indices that take k. Nothing about the method changes, which is why {{idx}} took a k from the start. The lesson\'s check: in a 10 × 8 × 5 grid, cell (3, 2, 1) is box **103**.',
      how: [
        'The sizes are u: (nx + 1) × ny × nz, v: nx × (ny + 1) × nz, w: nx × ny × (nz + 1), and p and type one per cell. Miss a {{* nz}} and the solver reads past the end of a vector.',
        '{{iw}} looks exactly like {{idx}}, but its k runs one further, because there is one more layer of faces than of cells.',
        'When nz > 1 the k = 0 and k = nz − 1 cells become WALL as well: that is the floor and the ceiling.',
        'Everything 2D must keep working: a 2D grid is simply nz = 1, with no floor ring and no w faces. Run the old tests after this card, not just the new one.',
      ],
      where: '**src/fluid.h** ({{w}} next to {{u, v}}, and the {{iw}} line), **src/project.cpp** ({{make_grid}}, {{iw}}), **tests/test_fluid.cpp**.',
      pattern: '// size of each array, for nx x ny x nz cells\n// u: (nx + 1) * ny * nz    v: nx * (ny + 1) * nz    w: nx * ny * (nz + 1)    p, type: nx * ny * nz',
      patternNote: 'Your index functions already take {{k}} (it defaulted to 0), so every 2D line still works. {{iw}} is {{i + g.nx * (j + g.ny * k)}}, with k running to nz. New test, called from {{main}}: {{void test_index_3d() { Grid g = make_grid(10, 8, 0.1, 5); check(idx(g, 3, 2, 1) == 103, "idx in 3D: cell (3, 2, 1) is box 103"); } }}',
      check: '{{make test}}: **6 passed, 0 failed** (the 103 from the lesson). Grow every array with {{* nz}} or the 2D tests break.',
      hints: ['In {{make_grid}}: {{g.w.assign(nx * ny * (nz + 1), 0.0);}}, the other sizes gain {{* nz}}, and the WALL test gains {{if (nz > 1 && (k == 0 || k == nz - 1)) edge = true;}} inside a {{k}} loop.'],
    },
    {
      task: 'Add the third pair everywhere in the projection: {{divergence}} gains {{+ w_top − w_bottom}}, {{neighbours}} gains {{k}} and looks at 6 cells (4 when nz is 1), and the correction updates {{w}}. Add a 3D projection test.',
      goal: 'Projection in three dimensions, tested on a jet of air going straight up one column of a 12 × 10 × 8 box: it starts at **5.0000** per second of divergence, and the sweeps bring it under 1e-6 in **135** sweeps.',
      how: [
        'Divergence gains one more pair, + (w at the top face − w at the bottom face), still over dx.',
        'Replace the four copied neighbour blocks with a table of six directions and loop over it: four directions when nz is 1, six when it is more. Four near-identical blocks is where sign mistakes hide.',
        'Every loop in the file gains an outer {{for (int k = 0; k < g.nz; k++)}}.',
        'The correction gains the w faces: subtract (p above − p below) ÷ dx on every w face between two open cells.',
      ],
      names: [['di, dj, dk', 'the six directions: left, right, front, back, down, up'], ['dirs', '4 on a 2D grid, 6 in a real room']],
      where: '**src/project.cpp**, and the test file.',
      pattern: 'int di[6] = {-1, 1, 0, 0, 0, 0}, dj[6] = {0, 0, -1, 1, 0, 0}, dk[6] = {0, 0, 0, 0, -1, 1};\nint dirs = g.nz > 1 ? 6 : 4;          // Python: 6 if g.nz > 1 else 4\nfor (int d = 0; d < dirs; d++) { int c = idx(g, i + di[d], j + dj[d], k + dk[d]); /* ... */ }',
      patternNote: 'A table of the six directions replaces four copied blocks. Every loop gains an outer {{for (int k = 0; k < g.nz; k++)}}. Test: in a {{make_grid(12, 10, 0.2, 8)}} box set {{w = 1.0}} on the free w faces of column (5, 5) only (a jet straight up), project, check below 1e-6, and print the sweeps like the 2D test.',
      check: '{{make test}}: **3D before: max divergence 5.0000**, **3D after 135 sweeps**, and **7 passed, 0 failed**.',
      hints: ['{{+ g.w[iw(g, i, j, k + 1)] - g.w[iw(g, i, j, k)]}} inside the brackets of {{divergence}}.', 'Correction: {{if (k > 0 && opens(g.type[idx(g, i, j, k - 1)])) g.w[iw(g, i, j, k)] -= (p_of(g, c) - p_of(g, idx(g, i, j, k - 1))) / g.dx;}}'],
      mistakes: [['**The 2D tests now fail with huge divergence**', 'With nz = 1 there are no cells above or below: the 2D grid has no floor ring. Only look up and down when {{nz > 1}}.']],
    },
    {
      task: 'Make {{sample}}, {{velocity_at}}, {{advect}} and {{diffuse}} 3D: a z position, trilinear blending, {{w}} faces, and two more neighbours. Then rerun the whole test file as a regression check.',
      goal: 'The last of the 3D work, and then the proof that it cost nothing: every 2D number the tests print must come out exactly as it did in step 3.',
      how: [
        'Trilinear is bilinear twice: blend the layer below, blend the layer above, then blend those two by the leftover height.',
        'When sz is 1 there is only one layer, so clamp the lower index to {{std::max(n - 2, 0)}} and the upper to {{n - 1}} and a 2D grid still reads cleanly.',
        'A w face sits at ((i + 0.5) dx, (j + 0.5) dx, k dx): half a cell across in x and y, exactly on the layer in z. The u and v reads gain the same {{- 0.5}} in z.',
        'In {{diffuse}}, divide by {{1 + dirs * a}} and not by {{1 + 6 * a}}: with nz = 1 there are only four neighbours, and this is the line that silently changes your 2D answers.',
      ],
      where: '**src/fluid.cpp** (and the {{sample}} line in fluid.h and in {{test_sample}}).',
      pattern: '// trilinear = bilinear on the floor layer, bilinear on the layer above, then blend those two by fz\ndouble low  = a * (1 - fy) + b * fy;\ndouble high = c * (1 - fy) + d * fy;\nreturn low * (1 - fz) + high * fz;',
      patternNote: 'New signature: {{sample(f, sx, sy, sz, x, y, z)}}; when sz is 1 use the single layer (clamp the lower index to {{std::max(n - 2, 0)}} and the upper to {{n - 1}}). The test call becomes {{sample(f, 2, 2, 1, 0.5, 0.5, 0)}}. A w face sits at ((i + 0.5) dx, (j + 0.5) dx, k dx). {{w_free}} is false when nz is 1. In {{diffuse}} divide by {{1 + dirs * a}}.',
      check: '{{make test}}: **7 passed, 0 failed**, and the 2D numbers printed are **exactly** the ones from step 3: **after 162 sweeps** on the swirl and **one step: 160 sweeps**. A 2D grid is now a 3D grid one cell thick, and nothing about it moved.',
      hints: ['{{velocity_at}} gains {{ww = sample(g.w, g.nx, g.ny, g.nz + 1, X - 0.5, Y - 0.5, Z);}} and the u and v reads gain {{Z - 0.5}}.', 'In {{diffuse}}, for u: {{if (g.nz > 1) sum += side(g.u[iu(g, i, j, k - 1)], u_free(g, i, j, k - 1), me) + side(g.u[iu(g, i, j, k + 1)], u_free(g, i, j, k + 1), me);}}'],
      mistakes: [['**The 2D sweep counts are no longer 162 and 160**', 'Something in 2D changed: usually {{1 + 6 * a}} instead of {{1 + dirs * a}}, or z-neighbours used when nz is 1.']],
    },
    {
      task: 'Write the shell of **src/main.cpp**: a {{main}} that picks a case by name, and a {{fluid}} target in the Makefile.',
      where: '**src/main.cpp** (it is still empty from step 1), and the **Makefile**: a target {{fluid:}} whose line is {{$(CXX) $(CXXFLAGS) -o fluid src/main.cpp $(SRC)}} (a Tab first, as always).',
      pattern: '#include <fstream>\n#include <string>\n#include <cmath>\n#include "fluid.h"\n\nint main(int argc, char** argv) {            // Python: sys.argv\n    std::string what = argc > 1 ? argv[1] : "room";\n    std::string layout = argc > 2 ? argv[2] : "window";\n    double minutes = argc > 3 ? std::stod(argv[3]) : 30.0;\n    if (what == "room") room(layout, minutes);\n}',
      patternNote: 'Pure setup, copy it. {{argv}} is how you will run the five layouts in step 7 without recompiling: {{./fluid room cross 30}}. {{room}} comes in the next card, so write that card first or leave the {{if}} line out until it exists.',
      check: 'Once {{room}} exists, {{make fluid}} builds a program called **fluid** with no errors, and {{./fluid}} runs it with the defaults (room, window, 30 minutes).',
      mistakes: [['**undefined reference to `WinMain\'**', 'main.cpp has no {{int main}}, or it is spelled differently.'], ['**Makefile: missing separator**', 'The recipe line must start with a Tab, not spaces.']],
    },
    {
      task: 'Build the clinic in **main.cpp**: a 42 × 32 × 17 grid of 0.2 m cells (8 × 6 × 3 m of air inside the wall ring), the four people as WALL boxes, window 1 as INLET cells blowing in at 0.25 m/s, and the door as OUTLET cells. The same numbers as **view.py**.',
      goal: 'The real room, as cells: **17868** air cells of 0.2 m (8 × 6 × 3 m of air, less the 132 cells the four people fill), **15** window cells (0.6 m²) and **50** door cells (2.0 m²). The same numbers as **py/view.py**, so the picture and the solver are the same room.',
      how: [
        '{{cell(x)}} turns metres into an index. The {{+ 1}} skips the wall ring; the {{1e-9}} stops 1.2 ÷ 0.2 landing on 5.999999 and rounding down to the wrong cell.',
        'A box marks every cell whose **centre** is inside it, so people and openings land on whole cells and the counts above come out exactly.',
        'The window is a patch of the north wall (j = ny − 1) between two x values and two heights, and its faces hold the inflow speed.',
        'The hidden catch is the sign: north is +y, so blowing **into** the room is **−0.25** m/s. Positive and the air pours out of the window.',
        'The door is the same idea on the east wall (i = nx − 1), but as OUTLET cells: air may leave, and the pressure there is held at 0.',
      ],
      names: [['cell', 'your metres-to-index helper'], ['type', 'WALL for the people, INLET for the window, OUTLET for the door']],
      where: '**src/main.cpp**: helpers {{cell}}, {{box}}, {{window}} and {{door}} above a new {{room(layout, minutes)}}, which {{main}} already calls.',
      pattern: 'const double DX = 0.2;\nint cell(double x) { return (int)std::floor(x / DX + 1e-9) + 1; }   // metres -> index; +1 for the wall ring\n\n// mark every cell whose centre is inside a box\nfor (...) { double x = (i - 0.5) * DX, ...; if (x > x0 && x < x1 && ...) g.type[idx(g, i, j, k)] = type; }',
      patternNote: 'Setup-like, copy the shape. The {{1e-9}} stops 1.2 / 0.2 = 5.999999 rounding down. The window is on the north wall (j = ny − 1) from x 1.2 to 2.2 and z 1.2 to 1.8; inflow goes **towards −y**, so its v faces hold **−0.25**. The door is on the east wall (i = nx − 1), y 0.6 to 1.6, z 0 to 2.0. People: 0.5 × 0.5 m boxes, 1.2 m tall, on the seats.',
      check: 'Print the counts: **17868** air cells (18,000 minus the 132 cells of the people), **15** window cells, **50** door cells. Window area 15 × 0.04 = **0.6 m²**, door **2.0 m²**.',
      hints: ['{{void window(Grid& g, double x0, double x1, double speed) { for (int k = cell(1.2); k < cell(1.8); k++) for (int i = cell(x0); i < cell(x1); i++) { g.type[idx(g, i, g.ny - 1, k)] = INLET; g.v[iv(g, i, g.ny - 1, k)] = -speed; } } }}', 'People: {{for (auto& s : seats) box(g, s[0] - 0.25, s[0] + 0.25, s[1] - 0.25, s[1] + 0.25, 0.0, 1.2, WALL);}} with {{double seats[4][2] = {{1.5, 1.2}, {3.0, 1.2}, {4.5, 1.2}, {6.5, 4.6}};}}'],
      mistakes: [['**14 or 16 window cells, or 45 door cells**', 'Rounding: without the {{1e-9}}, {{cell(1.2)}} gives 6 instead of 7. Also check {{<}} (not {{<=}}) in the loops.'], ['**The air pours out of the window**', 'The sign: north is +y, so blowing **in** is −0.25.']],
    },
    {
      task: 'Write {{flow_in}} and {{flow_out}} (sum of face speed × face area over the window and the door), run the room, and check mass in equals mass out.',
      goal: 'The second exact check in the project: air cannot be squeezed, so what comes in must go out. Both come to **0.15000** m³/s (0.6 m² of window at 0.25 m/s), and they agree to about the 1e-6 the projection is solved to.',
      how: [
        'A flow rate is speed × area, added up over the faces of an opening. Each face here is 0.2 × 0.2 = **0.04 m²**.',
        'The window\'s faces hold a negative speed (air coming in), so subtract there and add at the door, and both numbers come out positive.',
        'A 1-second step is huge for air, and only possible because advection looks back and diffusion is implicit. nu = 0.001 m²/s is a deliberately rough mixing value for a grid far too coarse for real air: a limit for the README, not a bug.',
        'Print both flows every few minutes. When they stop drifting, the room has settled.',
      ],
      names: [['q', 'the sum of the face speeds over one opening'], ['DX * DX', 'the area of one face, 0.04 m²']],
      where: '**src/main.cpp**. In {{room}}: loop {{step(g, 0.001, 1.0)}} for {{minutes * 60}} steps and print both flows every few minutes.',
      pattern: 'double q = 0;\nfor (...) if (g.type[c] == OUTLET) q += g.u[iu(g, g.nx - 1, j, k)];   // speed through each door face\nreturn q * DX * DX;                                                // times the area of one face',
      patternNote: 'The inflow is v at the window faces, negative, so {{q -= ...}} there. nu = 0.001 m²/s is a deliberately rough "mixing" value; the grid is far too coarse for real air (lesson 4: a limit, not a bug). Add a Makefile target {{run: fluid}} with the line {{./fluid room window 30}}.',
      check: '{{./fluid room window 5}}: every line prints **in 0.15000** and **out 0.14999** or 0.15000 m³/s: the difference is the 1e-6 tolerance. The first steps need a few hundred sweeps, later ones under 50.',
      hints: ['{{for (int k = 0; k < g.nz; k++) for (int i = 0; i < g.nx; i++) if (g.type[idx(g, i, g.ny - 1, k)] == INLET) q -= g.v[iv(g, i, g.ny - 1, k)];}}'],
      mistakes: [['**out is 0**', 'The door faces are not free for advection (they touch an OUTLET cell), but projection must change them. Check its correction loop treats OUTLET as open.']],
    },
    {
      task: 'Work out the air change rate and compare it with WHO guidance for a waiting area, cited.',
      goal: 'The number ventilation guidance is written in, so your room can be compared with a recommendation instead of admired on its own: **3.75** air changes per hour against WHO\'s **6.0** for four patients. One window is short.',
      how: [
        'ACH = Q × 3600 ÷ V: your 0.15 m³/s of inflow over the room\'s 144 m³.',
        'WHO (2009), Natural Ventilation for Infection Control in Health-Care Settings, asks for 60 L/s per patient. Four people is 0.24 m³/s, which is 6.0 per hour.',
        'Write the citation down now, with its year and title. A number compared with a guideline is only worth as much as the named guideline.',
      ],
      where: 'A line printed by {{room}}, and a note for the README.',
      check: '0.15 × 3600 ÷ 144 = **3.75** air changes per hour. WHO (2009), Natural Ventilation for Infection Control in Health-Care Settings: 60 L/s per patient; for 4 people that is 0.24 m³/s, **6.0** per hour. One window is short.',
    },
    GIT('Step 4: 3D room with window inflow and door outflow'),
  ],
  // Guide step 6 = page 5: add buoyancy and the aerosol
  [
    {
      task: 'Give the grid two more fields, {{T}} (warming in K) and {{c}} (aerosol per m³), and write {{add_buoyancy(g, dt)}}: every free w face gets the lesson\'s g × ΔT ÷ T, using the average of the two cells it separates.',
      goal: 'The force that drives the air in a still room: warm air rises. A seated person is a 100 W heater, and air 3 K warmer than the room gains **0.100 m/s²** upwards (9.81 × 3 ÷ 293). Small, but it acts every second for half an hour, and it is what lifts the cough off the cougher\'s head.',
      how: [
        'Two more numbers per cell: {{T}}, how much warmer than the room this air is in K, and {{c}}, the aerosol in each m³. Both are sized like {{p}}, one per cell.',
        'The lesson\'s formula is upward acceleration = g × ΔT ÷ T, with T the room temperature in **kelvin** (20 °C is 293 K). Multiply by dt to turn it into a change of speed.',
        'Buoyancy belongs on the w faces, which sit between two cells, so use the average of those two cells\' warming.',
        'Up is +w and warm air must rise, so it is {{+=}}. A minus here makes every plume sink, and it is the easiest mistake in the step.',
      ],
      names: [['field', '{{g.T}}'], ['rate', '{{9.81 / 293.0}}']],
      where: '**src/fluid.h** ({{std::vector<double> T, c;}}, sized in {{make_grid}}) and **src/scalar.cpp** (add it to the Makefile\'s {{SRC}}).',
      pattern: 'for (...)\n    if (w_free(g, i, j, k)) {\n        double avg = 0.5 * (field[below] + field[above]);\n        g.w[iw(g, i, j, k)] += dt * rate * avg;\n    }',
      patternNote: 'Up is +w, and warm air must rise: {{+=}}. The room is at 293 K.',
      check: 'Air 3 K warm gets **0.100 m/s²** upwards (9.81 × 3 ÷ 293): after one 1 s step a face between two such cells has gained 0.100 m/s.',
      hints: ['{{g.w[iw(g, i, j, k)] += dt * 9.81 * avg / 293.0;}}'],
      mistakes: [['**The plume sinks**', 'A minus sign. Warm is positive ΔT, and positive w is up.']],
    },
    {
      task: 'Write {{advect_scalar(g, f, dt)}} and {{diffuse_scalar(g, f, kappa, dt, sweeps)}}: the same look-back and the same implicit sweep as for velocity, but at cell centres, for any field you pass in.',
      goal: 'The temperature and the aerosol ride the air exactly as the air rides itself, so write it once and pass the field in. The only difference is where the numbers live: in the middle of each cell, not on its faces.',
      how: [
        'A cell centre sits at ((i + 0.5) dx, (j + 0.5) dx, (k + 0.5) dx), so every read shifts by half a cell: {{x / h - 0.5}} on all three axes.',
        'Advect AIR **and** OUTLET cells, or the aerosol can never reach the door and nothing ever leaves the room.',
        'Diffuse AIR cells only, and leave out any neighbour that is not AIR, because walls let nothing through. So divide by {{1 + n * a}} with n the number of AIR neighbours you actually used.',
        'In C++ a function is defined once and declared wherever else it is used. Declare {{velocity_at}} at the top of scalar.cpp, and take any {{static}} off its definition in fluid.cpp.',
      ],
      names: [['c', 'the field you pass in: {{g.T}} one call, {{g.c}} the next']],
      where: '**src/scalar.cpp**. Declare {{velocity_at}} at the top ({{void velocity_at(const Grid& g, double x, double y, double z, double& uu, double& vv, double& ww);}}); if you marked it {{static}} in fluid.cpp, remove that word, so both files can use it.',
      pattern: 'advect(c, u, v, w, dt);   // the lesson: write it once, use it for temperature and aerosol',
      patternNote: 'Cell centres are at ((i + 0.5) dx, ...), so read with {{x / h - 0.5}} on every axis. Advect AIR **and** OUTLET cells (so the aerosol can reach the door). Diffuse AIR cells only; a neighbour that is not AIR is left out (the walls let nothing through), so divide by {{1 + n * a}} with n the AIR neighbours.',
      check: 'Compiles; **7 passed**. The real check is the next task.',
      hints: ['{{f[c] = sample(old, g.nx, g.ny, g.nz, x / h - 0.5, y / h - 0.5, z / h - 0.5);}}'],
      mistakes: [['**multiple definition of `velocity_at\'**', 'You copied the function into scalar.cpp. Declare it there (one line ending in ;) and define it once, in fluid.cpp.']],
    },
    {
      task: 'Write {{total(g, f)}} (sum of f × cell volume over AIR cells) and the conservation test: a closed 12 × 10 × 8 box, a warm cell to stir the air, 2 units/s released for 30 s, then 30 s more. The total must be 60 to 1e-6.',
      goal: 'The third exact check, and the one that catches a solver quietly losing material. In a closed box, what was released must still be there: 2 units/s for 30 s is **60** units. You will find **45.182660** of them, a **25%** loss. Seeing that honestly is the point of this card.',
      how: [
        '{{total}} adds up c × the volume of a cell over the AIR cells. Concentration is per m³, so a plain sum of concentrations is not an amount of anything.',
        'The test shuts the window and the door, warms one cell to stir the air, and releases for only the first half of the run, so the second half shows whether anything disappears on its own.',
        'Relative error is |total − released| ÷ released. That is what the guide\'s 1e-6 means.',
        '{{rescale}} does not exist yet, so comment that line out, watch the test fail, and fix it in the next card.',
      ],
      where: '**src/scalar.cpp** and the test file.',
      pattern: TEST_CONS,
      patternNote: 'The test is setup, copy it, and call {{test_conservation()}} from {{main}}. {{rescale}} does not exist yet, so put {{//}} in front of the {{if (fix)}} line for now (a comment, like Python\'s {{#}}).',
      check: '{{make test}}: **released 60.0, in the box 45.182660, relative error 2.5e-01**: a quarter lost to look-back advection near the walls. **7 passed, 1 failed**. This is the leak the guide warns about.',
      mistakes: [['**It prints exactly 60**', 'You did not advect: check {{advect_scalar(g, g.c, dt)}} is in the loop.']],
    },
    {
      task: 'Write {{rescale(g, f, expected)}}: multiply every AIR cell by expected ÷ total, so the total is what it should be. Call it at the end of each step of the test.',
      goal: 'The fix, with an honest label on it: scale every cell by what should be there over what is there, so the total comes out exactly right. The test goes from a 25% loss to a relative error of **1.3e-15**, and the README has to say that conservation is **enforced**, not earned.',
      how: [
        'Work the total out once, then multiply every AIR cell by expected ÷ total. The shape of the cloud is untouched; only its overall size changes.',
        'Guard the case where nothing has been released yet: if the total is 0 or less, return at once, or the division fills the grid with nan.',
        '{{size_t}} is C++\'s whole number for sizes and lengths, which is why the loop variable is one.',
        'This is a deliberate departure from the guide, so put it in the README with the 25% figure and let the reader judge it.',
      ],
      where: '**src/scalar.cpp**; in the test, remove the {{//}} in front of {{if (fix) rescale(g, g.c, released);}}.',
      pattern: 'double now = total(g, f);\nif (now <= 0) return;                        // nothing there yet: nothing to scale\nfor (size_t c = 0; c < f.size(); c++)        // size_t: a whole number for sizes, like len()\n    if (g.type[c] == AIR) f[c] *= expected / now;',
      check: '{{make test}}: **released 60.0, in the box 60.000000, relative error 1.3e-15** and **8 passed, 0 failed**. Write in the README that conservation is enforced by rescaling, not by the advection itself.',
    },
    {
      task: 'Put heat and the cough into the room loop: forces, {{step}}, temperature, aerosol, then keep the books. Hold the air cell just above each head at 3 K; add 1 quantum per hour into the one above the cougher.',
      goal: 'Everything together, in the order one second of a real room takes. By 30 minutes the cougher has released **0.500000** quanta, **0.098115** of them have gone out of the door and **0.401885** are still in the room.',
      how: [
        'Forces first ({{add_buoyancy}}), then {{step}}. A force added after projection would leave divergence behind it.',
        'Advect and diffuse the temperature, then hold the cell above each head at 3 K **again**, every step. The holding is what makes a steady plume instead of one puff.',
        'The cough is 1 quantum per hour into the cell above the cougher\'s head: {{emit / 3600 * dt}} units, divided by the cell volume to become a concentration.',
        'Keep two running totals, {{released}} and {{left}} (what {{drain_outlets}} took out of the door cells). The guide says rescale to {{released}}, but with the door open that puts back aerosol that really left: rescale to **released − left**.',
        'The rescale only moves the total by about 0.1% (0.401563 before it, 0.401885 after), so it is a correction and not a crutch.',
      ],
      names: [['head[s]', 'the cell just above seat s\'s head'], ['emit', '1.0 quantum per hour'], ['left', 'how much has gone out of the door so far']],
      where: '**src/main.cpp**, inside {{room}}\'s loop. Add {{drain_outlets(g, f)}} to scalar.cpp: it adds up what is in the OUTLET cells (× cell volume), sets them to 0, and returns the amount.',
      pattern: 'add_buoyancy(g, dt);\nstep(g, nu, dt);\nadvect_scalar(g, g.T, dt); diffuse_scalar(g, g.T, nu, dt, 10); drain_outlets(g, g.T);\nfor (int s = 0; s < 4; s++) g.T[head[s]] = 3.0;\nadvect_scalar(g, g.c, dt); diffuse_scalar(g, g.c, nu, dt, 10);\nleft += drain_outlets(g, g.c);\ng.c[head[0]] += emit / 3600.0 * dt / V;  released += emit / 3600.0 * dt;\nrescale(g, g.c, released - left);',
      patternNote: 'This order is the run, copy it. The head cell is {{idx(g, cell(x), cell(y), cell(1.3))}} for each seat. The guide says "rescale so its total matches the amount released": with the door open that is wrong, because some aerosol has really left. Match **released − left** instead.',
      check: '{{./fluid room window 30}} (about 3 to 4 minutes): at 30 min it prints **released 0.500000**, **left 0.098115**, **in room 0.401885**, and inflow/outflow still 0.15000. The rescale only moves the total by about 0.1%: **0.401563** before it.',
      mistakes: [['**in room equals released, and nothing ever leaves**', 'You rescaled to {{released}}, as the guide says. That puts back what went out of the door. Use {{released - left}}.'], ['**The plume does not rise**', 'Buoyancy must come before {{step}}, and T must be held at 3 after it is advected, every step.']],
    },
    {
      task: 'Write what the run saves: every 20 s the aerosol at the four head cells to **out/exposure_<layout>.csv**, and at the end the whole {{c}} field to **out/c_<layout>.raw**.',
      goal: 'Two files per run, because Python does the rest: a small table of what each person has been breathing, every 20 s, and one dump of the whole aerosol field at the end for the 3D picture in step 8. A 30-minute run gives **90** rows and a **182784**-byte field.',
      how: [
        'The CSV header is {{t,c1,c2,c3,c4}}: the time, then the concentration at each of the four head cells.',
        'Every 20 s, not every step: 1800 rows would add nothing to the dose, which is an area under a slow curve.',
        'The field goes out as raw bytes, x fastest, exactly as {{idx}} orders it. NumPy reads it back in one line and PyVista counts its points in the same order.',
        'Build both file names from the layout name, or the five runs in step 7 will overwrite each other.',
      ],
      where: '**src/main.cpp**, in and after the loop.',
      pattern: 'std::ofstream raw("out/c_window.raw", std::ios::binary);\nraw.write((const char*)g.c.data(), g.c.size() * sizeof(double));   // the numbers as bytes, x fastest',
      patternNote: 'The CSV header is {{t,c1,c2,c3,c4}}. Build the file name with {{"out/exposure_" + layout + ".csv"}}.',
      check: 'After a 30 min run, **out/exposure_window.csv** has **90** rows (1800 s ÷ 20), the last at t = **1800**; **out/c_window.raw** is 42 × 32 × 17 × 8 = **182784** bytes.',
    },
    GIT('Step 5: buoyancy, aerosol and conservation'),
  ],
  // Guide step 7 = page 6: compute exposure and infection risk
  [
    {
      task: 'In **py/risk.py**, read **out/exposure_window.csv** and work out each person\'s dose for an emission of 1 quantum per hour: breathing rate × the sum of c × Δt, with Δt in hours.',
      goal: 'The step that turns a flow field into a health number. Per quantum per hour emitted, seat 2 breathes in **1.535e-04**, seat 3 **8.69e-05** and seat 4 **3.08e-05**: nearest to the cougher is worst, across the room is best.',
      how: [
        'The area under a curve from a list of samples is the lesson\'s I = I + value × dt: add the column up and multiply by the gap, 20 s.',
        'Δt must be in **hours**, because the breathing rate is 0.5 m³ per hour: 20 ÷ 3600. In seconds every dose comes out 3600 times too big.',
        '{{conc.sum(axis=0)}} adds each column separately, so all four doses come out of one line.',
        'The run released exactly 1 quantum per hour and the aerosol is passive, so every concentration scales with the emission: this one run serves every value of q.',
        'Seat 1 is the cougher, breathing their own cloud (**0.0304**). Leave them out of the risk: they are the source, not a person at risk.',
      ],
      where: '**py/risk.py** (new code). Run {{./fluid room window 30}} first if the CSV is missing.',
      pattern: "d = np.loadtxt('out/exposure_window.csv', delimiter=',', skiprows=1)\nt, conc = d[:, 0], d[:, 1:]               # one column per seat\ndt_h = (t[1] - t[0]) / 3600                # 20 s in hours\narea = conc.sum(axis=0) * dt_h             # the lesson's I = I + value x dt, for every column at once",
      patternNote: 'The solver released 1 quantum per hour, and the aerosol is passive, so every concentration simply scales with the emission: for q quanta per hour, multiply the dose by q. One run serves every q. Breathing rate {{P_BREATH = 0.5}} m³/h (the lesson\'s seated value).',
      check: 'Doses per quantum/h for seats 2, 3, 4: about **1.535e-04**, **8.69e-05** and **3.08e-05**. Seat 1 (the cougher, breathing their own cloud) gets **0.0304**: leave them out of the risk, they are the source.',
      hints: ['{{unit = P_BREATH * area}}'],
      mistakes: [['**Doses 3600 times too big**', 'Δt must be in **hours**, because the breathing rate is per hour: 20 ÷ 3600.']],
    },
    {
      task: 'Apply Wells-Riley, P = 1 − e^(−dose), with a published emission rate, cited.',
      goal: 'Dose to chance, the standard way: each bit of dose carries the same small chance of infection, so the chance of escaping is e^(−dose). With a published 25 quanta/h over 30 minutes, seat 2 comes out at **0.383%**, seat 3 at **0.217%** and seat 4 at **0.077%**.',
      how: [
        'P = 1 − e^(−dose), worked out for the whole array at once: NumPy applies it element by element.',
        'Multiply the unit dose by q, the emission rate in quanta per hour, taken from a published source rather than invented.',
        'Cite that source in a comment **and** in the README. The absolute number is only as good as this one parameter, which the next card measures.',
      ],
      where: '**py/risk.py**, under the doses.',
      pattern: 'risk = 1 - np.exp(-dose)     # the lesson\'s formula, for a whole array at once',
      patternNote: 'Take q from a published source and cite it in a comment and the README (for example Buonanno, Morawska and Stabile 2020 give emission rates for SARS-CoV-2 by activity). The lesson used **q = 25 quanta/h**; use that unless your source says otherwise. Dose = q × unit dose.',
      check: 'With q = 25 for 30 minutes: seat 2 **0.383%**, seat 3 **0.217%**, seat 4 **0.077%**. Seat 2, 1.5 m from the cougher, comes out highest; seat 4, across the room, lowest.',
      hints: ['{{risk = 1 - np.exp(-25 * unit[1:])}}'],
    },
    {
      task: 'Carry the uncertainty in q through: 2,000 log-normal draws as in the lesson, a risk per seat for each draw, and the 5th, 50th and 95th percentiles. Also the room average over seats 2 to 4.',
      goal: 'q is uncertain by a large factor, so one risk number is a false promise. Draw 2,000 values of q, work out the risk for each, and report the middle with the 5th to 95th percentile: seat 2 **0.38%** (0.10 to 1.46), seat 3 **0.21%** (0.06 to 0.83), seat 4 **0.08%** (0.02 to 0.29), room average **0.22%** (0.06 to 0.86).',
      how: [
        'A quantity known only to within a **factor** is drawn log-normally: {{25 * np.exp(rng.normal(0, 0.8, size=2000))}}, so the spread multiplies instead of adding.',
        'Seed the generator ({{default_rng(1)}}) so today\'s numbers come back tomorrow, and so step 7 can reuse the same draws for all five layouts.',
        '{{np.outer(q, unit)}} gives one row per draw and one column per seat: 2,000 × 3 risks in one line.',
        'The room average is the mean **across the seats within each draw**, not the mean of the percentiles.',
      ],
      where: '**py/risk.py**.',
      pattern: "rng = np.random.default_rng(1)\nk = 3 * np.exp(rng.normal(0, 0.5, size=2000))    # 2000 values, spread by a factor\ngrid = np.outer(k, [1.0, 2.0])                    # every draw times every column: 2000 x 2",
      patternNote: 'Yours: {{q = 25 * np.exp(rng.normal(0, 0.8, size=2000))}} with seed 1, then {{risk = 1 - np.exp(-np.outer(q, unit[1:]))}}: one row per draw, one column per seat. The room average is the mean across the columns, per draw.',
      check: 'Medians and 5 to 95% ranges: seat 2 **0.38%** (0.10 to 1.46), seat 3 **0.21%** (0.06 to 0.83), seat 4 **0.08%** (0.02 to 0.29), room average **0.22%** (0.06 to 0.86). These absolute numbers are UNVERIFIED (the guide says so); the order of the seats is the meaningful part.',
      hints: ['{{np.percentile(risk[:, s], [5, 50, 95])}} for seat column s, and {{avg = risk.mean(axis=1)}}'],
      mistakes: [['**Slightly different percentiles**', 'Another seed, or {{normal(0, 0.8)}} written as {{normal(0.8, 0)}}. Seed 1, mean 0, spread 0.8.']],
    },
    GIT('Step 6: dose and Wells-Riley risk with uncertainty', 'py/ src/ tests/ Makefile'),
  ],
  // Guide step 8 = page 7: compare ventilation layouts
  [
    {
      task: 'Teach {{room}} the five layouts by name: {{closed}} (no window, no door), {{window}}, {{cross}} (both windows), {{fan}} (window 1 plus a fan) and {{spacing}} (window 1, seats 2 and 3 moved to x = 4.0 and 6.0). Everything else stays identical.',
      goal: 'The deliverable needs five rooms that differ in exactly one thing each. Cross-ventilation lets in **0.30000** m³/s, twice one window (7.5 air changes per hour), and the moved seats cover 12 fewer cells, so {{spacing}} has **17880** air cells against 17868.',
      how: [
        'The layout name arrives as {{argv[2]}} and chooses which openings are made. Everything else (the cougher, the emission, dt, nu, 30 minutes) is identical for all five, or the comparison means nothing.',
        '{{closed}} makes no window and no door at all: the room is sealed and nothing can leave.',
        'The fan is a push, not an opening: every step, before {{step}}, take 1.0 m/s² × dt off the free w faces in a block above head height, so it blows downwards.',
        '{{spacing}} moves seats 2 and 3 along x only. The cougher never moves, or you are comparing two different sources.',
      ],
      where: '**src/main.cpp**, at the top of {{room}}; the layout comes from {{argv[2]}}.',
      pattern: 'if (layout != "closed") { window(g, 1.2, 2.2, 0.25); door(g); }\nif (layout == "cross") window(g, 5.2, 6.2, 0.25);\nif (layout == "spacing") { seats[1][0] = 4.0; seats[2][0] = 6.0; }',
      patternNote: 'Setup, copy these three. The fan: every step, before {{step}}, push the free w faces in the block x 3.6 to 4.4, y 2.6 to 3.4, z 1.8 to 2.6 down by 1.0 m/s² × dt. Same cough seat, emission, time step, nu and 30 minutes for all five.',
      check: 'Air cells: **17868** for four layouts, **17880** for {{spacing}} (the moved people cover 12 fewer cells). Window cells **15**, **30** for {{cross}}, **0** for {{closed}}. Cross-ventilation lets in **0.30000** m³/s (7.5 per hour).',
      hints: ['{{for (k = cell(1.8); k < cell(2.6); k++) for (j = cell(2.6); j < cell(3.4); j++) for (i = cell(3.6); i < cell(4.4); i++) if (w_free(g, i, j, k)) g.w[iw(g, i, j, k)] -= dt * 1.0;}}'],
    },
    {
      task: 'Run all five, one after another.',
      goal: 'Five runs of 30 minutes of room time, with only the openings changed, so the comparison in the next card is fair. In {{closed}} nothing leaves (**left 0.000000**, all 0.500000 still in the room); {{fan}} pushes the most out of the door (**left 0.170885**).',
      how: [
        'One Git Bash loop runs all five, because the layout is an argument and nothing needs recompiling.',
        'Each run takes a few minutes, so start it and go and do something else. Watch the first one print its flows before you leave.',
        'Check the {{left}} and {{in room}} lines as each finishes: {{closed}} must leak nothing at all, which is the easiest sign that the openings really changed.',
      ],
      where: 'Git Bash, in the project folder, after {{make fluid}}.',
      pattern: 'for L in closed window cross fan spacing; do ./fluid room $L 30; done',
      patternNote: 'A Git Bash loop: like Python\'s {{for L in [...]:}}. Each run takes a few minutes; start it and take a break.',
      check: 'Five **out/exposure_*.csv** files of 90 rows each. In {{closed}} nothing leaves (**left 0.000000**, all 0.500000 in the room); {{fan}} sends the most out of the door (**left 0.170885**).',
    },
    {
      task: 'In **risk.py**, loop over the five layouts with the **same** 2,000 draws of q, and print a table ranked by room-average risk, with each layout\'s change against {{closed}}: (P_closed − P_layout) ÷ P_closed, draw by draw.',
      goal: 'The result, as a clinic manager would read it: five layouts ranked by room-average risk. closed **0.06%**, window **0.22%**, spacing **0.23%**, cross **0.29%**, fan **0.36%**. Over 30 minutes every layout is **worse** than the closed room, by −288%, −303%, −412% and −534%.',
      how: [
        'Turn step 6 into a function of the layout name, so the five runs are one loop over the same code and no layout gets special treatment.',
        'Draw q **once**, above the loop, and pass it in. A paired comparison: a high q raises both rooms alike and cancels when you divide.',
        'Work the change out draw by draw, (P_closed − P_layout) ÷ P_closed, and take the percentiles of **those** numbers. That is why the ranges come out only a few points wide while the risks themselves span a factor of ten.',
        'Sort the table by the median room average, so the table is itself the ranking.',
      ],
      where: '**py/risk.py**: turn step 6 into a function {{layout_risk(name, q)}} that returns the per-draw room average; draw q **once**, above the loop.',
      pattern: "change = 100 * (base - other) / base      # per draw: the paired comparison from the lesson\nprint(f'{name:8s} {np.median(avg)*100:.2f}%  change {np.median(change):.1f}% ({np.percentile(change, 5):.1f} to {np.percentile(change, 95):.1f})')",
      check: 'Room-average median risk for 30 min: closed **0.06%**, window **0.22%**, spacing **0.23%**, cross **0.29%**, fan **0.36%**. Against closed every layout is **worse**: window **−288%**, spacing **−303%**, cross **−412%**, fan **−534%**, each with a 5 to 95% range under 3 points wide.',
      mistakes: [['**The ranges of the change are huge**', 'You drew new q values for each layout. Draw once and reuse them: then a high q raises both rooms alike and cancels.']],
    },
    {
      task: 'Read the table honestly before you write it up: why does the closed room come out safest over 30 minutes?',
      goal: 'The ranking is a surprise, and the write-up lives or dies on explaining it instead of hiding it. Over 30 minutes the closed room is safest because the warm plume carries the cough straight up and the still air keeps it under the ceiling: seat 3 gets **4.7e-06** per quantum/h closed, against **8.69e-05** with the window open.',
      how: [
        'Look at where the aerosol is, not only at the risks: closed, it sits in a layer above head height; with the window, the draught brings it back down across the seats.',
        'Say what the result is **of**: a 30-minute, 0.2 m grid, laminar run with a rough mixing viscosity, and one cough source.',
        'A closed room keeps filling while a ventilated one levels off, so the ranking can turn over with a longer run. Quote the run length every time you quote the ranking.',
      ],
      where: 'Your README, under the table.',
      check: 'In the closed room the warm plume carries the cough straight up from seat 1, and with no draught it stays near the ceiling: seat 3 gets about **4.7e-06** per quantum/h, against 8.69e-05 with the window open. The window\'s draught brings it back down to the others. Say this is a 30-minute, coarse-grid, laminar result; the closed room keeps filling while a ventilated one levels off, so state the run length with the ranking.',
      mistakes: [['**You expected ventilation to win and want to change a setting until it does**', 'Do not. Any setting changed must change for all five layouts, and the reason must be written down. A surprising, honest ranking is a result.']],
    },
    GIT('Step 7: five layouts compared', 'py/ src/ tests/ Makefile'),
  ],
  // Guide step 9 = Go further: Fluent (outside the main path)
  [
    {
      task: 'Install Ansys Student (free) and open Fluent.',
      goal: 'You already have your own cavity profile in **out/cavity.csv** and the Ghia table in **py/validate.py** from Go further: validation, so do that one first. This step adds a third opinion: the commercial code an engineering consultancy would have used, measured against the same published table.',
      where: 'ansys.com, "Free Student Software". It runs on Windows and needs a free Ansys account and a lot of disk space.',
      check: 'Ansys Workbench opens and **Fluid Flow (Fluent)** is in its Toolbox on the left. The student licence allows up to **1,000,000** cells for fluids.',
      mistakes: [['**It will not install on a Mac**', 'Ansys Student is Windows only. Use a university Windows PC or remote desktop, and say in the README where it ran.']],
    },
    {
      task: 'Set up the lid-driven cavity in Fluent at Re = 100: a 1 m square, 129 × 129 cells, laminar, density 1, viscosity 0.01, the top wall moving at 1 m/s. Solve to steady state and export u along x = 0.5.',
      where: 'Workbench: Geometry (a 1 × 1 rectangle in DesignModeler, 2D) → Mesh (edge sizing 129 divisions, mapped face meshing) → Setup.',
      pattern: '# In Fluent:\n# Models > Viscous > Laminar\n# Materials > a new fluid: density 1, viscosity 0.01  (Re = 1 x 1 / 0.01 = 100)\n# Boundary conditions > top wall > Moving wall, translational, speed 1 m/s along x\n# Run calculation until the residuals fall below 1e-6\n# Surface > Line from (0.5, 0) to (0.5, 1); Plots > XY plot of x-velocity; Write to file',
      patternNote: 'This is clicking, not code. 129 × 129 is Ghia\'s grid: **16641** cells, far below the limit. Save the exported line as **out/fluent_cavity.csv** with two columns y, u.',
      check: 'Fluent\'s residual plot falls steadily and then flattens; the exported u goes from 0 at the floor to about **−0.21** near y = 0.45, then up to 1 at the lid. (Not computed here: Fluent cannot run in this course\'s checks.)',
      mistakes: [['**Re comes out 1.2 million**', 'Fluent\'s default material is real air (density 1.225, viscosity 1.79e-5). Make your own material.']],
    },
    {
      task: 'Write **src/compare_fluent.py**: read Ghia, your **out/cavity.csv** and Fluent\'s file, compute each one\'s RMSE against Ghia as a share of the lid speed, and plot all three on one chart.',
      where: '**src/compare_fluent.py**, run as {{python -m src.compare_fluent}} from the project folder.',
      pattern: "def rmse(y, u, G):\n    mine = np.interp(G[:, 0], y, u)           # read the curve at the table's heights\n    return np.sqrt(np.mean((mine - G[:, 1]) ** 2))",
      patternNote: 'Reuse {{GHIA}} from validate.py (copy the list, or {{from py.validate import GHIA}} if you move the running code under {{if __name__ == \'__main__\':}}). Add the floor (0, 0) and the lid (1, 1) to your own profile, as in Go further: validation.',
      check: 'Your solver: RMSE **0.0094** of the lid speed (0.94%) on 32 × 32. The chart **figures/fluent_cavity.png** has three curves. Say which of yours and Fluent\'s is nearer Ghia; do not assume it is Fluent.',
      mistakes: [['**ModuleNotFoundError: No module named \'src\'**', 'Run it from the project folder with {{-m}}, not from inside **src**.']],
    },
    {
      task: 'Run the room at steady state in Fluent (coarse: 0.1 m cells is 144,000, fine for the licence) and compare the air change rate and the overall pattern with yours.',
      where: 'Fluent: a velocity inlet 0.25 m/s on window 1, a pressure outlet at the door, people as solid blocks.',
      check: 'Fluent\'s air change rate must also be **3.75** per hour (it is set by the inlet). Compare where the jet from the window goes and where the air stalls, in words and two side-by-side slices at 1.2 m.',
    },
    GIT('Go further, Fluent: comparison with Fluent', 'src/ py/ figures/'),
  ],
  // Guide step 10 = page 8: build the 3D volume rendering and write it up
  [
    {
      task: 'In **py/view.py**, write {{show_aerosol(layout)}}: read **out/c_<layout>.raw** as one long array and put it on a PyVista grid of points at the cell centres.',
      goal: 'Read the field back into Python without touching its order: **22848** numbers (42 × 32 × 17) straight onto a grid of points at the cell centres. The biggest, about **0.138** per m³ per quantum/h, must land at cell (8, 7, 7), the air just above the cougher\'s head.',
      how: [
        '{{np.fromfile}} reads the doubles in the order C++ wrote them: x fastest, then y, then z.',
        'PyVista\'s {{ImageData}} counts its points in exactly that order, so the flat array goes straight in: **no reshaping and no transposing**. That is the whole reason for writing the file raw.',
        'The origin is −0.1 m, not 0: cell index 1 is the first air cell, centred at 0.1 m, so index 0 (the wall ring) is centred at −0.1.',
        'Check the brightest cell before drawing anything. If it is not above seat 1, the order is wrong and the picture would be a lie.',
      ],
      where: '**py/view.py**, under {{room_meshes}}.',
      pattern: "c = np.fromfile('out/c_window.raw')                 # doubles, in the order C++ wrote them\ngrid = pv.ImageData(dimensions=(42, 32, 17), spacing=(0.2, 0.2, 0.2), origin=(-0.1, -0.1, -0.1))\ngrid.point_data['c'] = c                            # x fastest: the same order as idx(i, j, k)",
      patternNote: 'The lesson\'s point: no reshaping. The origin is −0.1 because cell index 1 is the first air cell, centred at 0.1 m, so index 0 (the wall ring) is at −0.1.',
      check: '{{c.size}} is **22848** (42 × 32 × 17). The biggest value, about **0.138** per m³ per quantum/h, is at cell (8, 7, 7): the air just above the cougher\'s head. **10406** cells hold more than 1% of it.',
      hints: ["{{i = np.argmax(c); print(i % 42, (i // 42) % 32, i // (42 * 32))}} gives 8 7 7."],
      mistakes: [['**The cloud is in the wrong corner or smeared into stripes**', 'You reshaped to (42, 32, 17) and flattened in a different order. Do not reshape at all.']],
    },
    {
      task: 'Volume-render the aerosol over the room meshes, with a log colour scale and a fixed opacity mapping. Use the same mapping for every layout you show.',
      goal: 'The picture this project exists for: the aerosol as a cloud you can see through the room, with the people in it. Concentrations span four powers of ten, so colour by log₁₀ and fix the range from −4 to −1 for every layout.',
      how: [
        '{{add_volume}} draws every cell as partly see-through colour. {{opacity=\'sigmoid\'}} leaves the empty air clear and makes the plume solid.',
        'Colour by {{np.log10(np.maximum(c, 1e-6))}}: the maximum keeps log of zero from being minus infinity.',
        'Fix {{clim=(-4, -1)}} by hand. An automatic range rescales each layout to itself, and then two pictures cannot be compared at all.',
        'Draw the room meshes from step 1 first, so the cloud sits inside a room instead of floating in the dark.',
        'The mapping from concentration to opacity is your choice and it decides what the viewer sees, so say it in the caption.',
      ],
      where: '**py/view.py**, inside {{show_aerosol}}.',
      pattern: "pl = pv.Plotter()\nfor mesh, colour, opacity in room_meshes():\n    pl.add_mesh(mesh, color=colour, opacity=opacity)\ngrid.point_data['log_c'] = np.log10(np.maximum(c, 1e-6))\npl.add_volume(grid, scalars='log_c', clim=(-4, -1), opacity='sigmoid', cmap='magma')\npl.show()",
      patternNote: 'The lesson: concentrations span powers of ten, so colour by log₁₀. {{clim=(-4, -1)}} fixes the range for every layout, so two pictures can be compared. Put the mapping in the figure caption.',
      check: '{{python py/view.py}} shows a bright column above seat 1 spreading under the ceiling, inside the see-through room with the four people. Save a screenshot as **figures/aerosol_window.png** ({{pl.show(screenshot=...)}}).',
      mistakes: [['**A solid block fills the room**', 'The opacity is too high at low values: zeros must be clear. {{np.maximum(c, 1e-6)}} plus {{clim}} starting at −4 keeps the empty air invisible.']],
    },
    {
      task: 'Render the closed room the same way, and put the two pictures side by side.',
      goal: 'The finish: one picture that shows why the ranking came out as it did. With the window open the draught drags the cloud down off the ceiling and across the seats; with everything shut the plume stays pinned above the cougher\'s head, which is why the closed room scored best over 30 minutes.',
      how: [
        'You already have **out/c_closed.raw** from the five runs in step 7, so nothing needs running again.',
        'Call {{show_aerosol(\'closed\')}} as well as {{show_aerosol(\'window\')}}. The same {{clim=(-4, -1)}} and the same colour map must be used for both, or the two pictures cannot be compared.',
        'Save each as a screenshot in **figures**, named after its layout, and say the mapping in the caption.',
      ],
      where: '**py/view.py**, in the {{if __name__ == \'__main__\':}} block.',
      pattern: "for name in ['window', 'closed']:\n    show_aerosol(name, screenshot=f'figures/aerosol_{name}.png')",
      patternNote: 'One loop, two runs of the function you already wrote. Pass the screenshot path through to {{pl.show}}.',
      check: 'Two files, **figures/aerosol_window.png** and **figures/aerosol_closed.png**, on the same colour scale. In **closed** the bright aerosol sits in a layer under the ceiling above seat 1; in **window** it is pulled down and towards the door, which is how seat 3 goes from **4.7e-06** to **8.69e-05** per quantum/h.',
      mistakes: [['**The two pictures cannot be told apart**', 'You re-read the same **.raw** file. The file name must be built from the layout name.'], ['**One picture looks much brighter**', 'A different {{clim}} or an automatic range. Fix both to (−4, −1).']],
    },
    {
      task: 'Write the README: headline first (the layout ranking with its run length and ranges), then the evidence, then the limits.',
      goal: 'Anyone opening the project sees the result in five seconds: over a 30-minute run, with everything else identical, the closed room scored best and every opening made it worse, by **−288%** (one window) to **−534%** (the fan). Then the evidence that the solver can be believed, and then the limits.',
      how: [
        'Headline first, in bold, with the run length in it: a ranking without its run length is not a result.',
        'Then the evidence in the order you built it: divergence below 1e-6 (**8 passed**), mass in equal to mass out at 0.15000 m³/s and **3.75** air changes per hour against WHO\'s 6.0, and conservation by rescaling.',
        'Then the two departures from the guide, each with its number: in-place over-relaxed sweeps instead of Jacobi, and rescaling to released − left.',
        'Then the limits, each with a number where you have one, and the plain sentence that this is not a clinical risk assessment.',
      ],
      where: '**README.md** in the project folder.',
      check: 'It has: the ranking table from step 7 with the 30-minute run length; the divergence test (below **1e-6**, **8 passed**); mass in equals mass out at **0.15000** m³/s, which is **3.75** air changes per hour against WHO\'s 6.0; conservation by rescaling (25% lost without it in the test); the sweeps changed from Jacobi to over-relaxed in-place sweeps, and why; and the two pictures. **Limits**: passive scalar (no settling: a 10 µm drop falls 1.5 m in about 8 minutes), 0.2 m grid, laminar with a rough mixing viscosity, 30-minute runs, Wells-Riley parameters uncertain by a large factor, and: **not a clinical risk assessment**. If you did Go further: validation or Go further: Fluent, add their numbers under their own heading.',
    },
    GIT('Step 8: volume rendering and README', 'README.md py/ src/ tests/ figures/ Makefile'),
  ],
];
