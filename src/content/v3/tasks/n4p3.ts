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
  // Step 1: put the waiting room on screen
  [
    {
      task: 'Make a new project folder with its own virtual environment, install the Python libraries, and start a Git repository with a **.gitignore**.',
      where: 'Git Bash, in the folder where you keep your projects (next to the others, not inside one).',
      pattern: 'mkdir clear-the-air\ncd clear-the-air\npython -m venv .venv\nsource .venv/Scripts/activate\npip install numpy scipy pyvista pytest matplotlib\ngit init\nprintf ".venv/\\nout/\\n*.exe\\nfluid\\ntest_fluid\\n__pycache__/\\n" > .gitignore',
      patternNote: 'Pure setup, copy it. {{matplotlib}} is not in the guide\'s list, but step 4 draws its plots with it. The last line keeps the compiled programs and the **out** folder of results out of Git.',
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
      where: '**py/view.py**, under {{import pyvista as pv}}. Every later file uses these same numbers, so type them once, here.',
      pattern: "SHELF = (2.0, 0.3, 1.0)                       # length, depth, height in metres\nBOOKS = [(0.5, 0.1), (1.2, 0.1)]              # (x, y) of each book\nREADER = 0                                     # which book is open",
      patternNote: 'Yours: {{ROOM = (8.0, 6.0, 3.0)}}; windows on the north wall (y = 6) from x = 1.2 to 2.2 and 5.2 to 6.2, sill at 1.2 m, top at 1.8 m; the door on the east wall (x = 8) from y = 0.6 to 1.6, 2.0 m high; seats at (1.5, 1.2), (3.0, 1.2), (4.5, 1.2), (6.5, 4.6); {{COUGHER = 0}} (seat 1). z is up, 1 unit = 1 metre.',
      check: 'Add {{print(ROOM[0] * ROOM[1] * ROOM[2])}} for one run: **144.0** m³, the lesson\'s volume. Then delete the print.',
      hints: ['The windows are 1.0 m wide and 0.6 m tall, not the lesson picture\'s 1.2 m: the solver in step 5 uses 0.2 m cells, and every edge must sit on a cell edge (1.2, 2.2, 0.6, 1.6...). The door is 1.0 m wide for the same reason.', "{{WINDOWS = [(1.2, 2.2), (5.2, 6.2)]}}, {{SILL, TOP = 1.2, 1.8}}, {{DOOR = (0.6, 1.6, 2.0)}}, {{SEATS = [(1.5, 1.2), (3.0, 1.2), (4.5, 1.2), (6.5, 4.6)]}}"],
    },
    {
      task: 'Write {{room_meshes()}}: it returns a list of (mesh, colour, opacity) for the room box, the two windows and the door. Boxes only.',
      where: '**py/view.py**, under the numbers.',
      pattern: "def shelf_meshes():\n    out = [(pv.Box(bounds=(0, 2, 0, 0.3, 1.0, 1.05)), 'white', 0.3)]\n    for x, y in BOOKS:\n        out.append((pv.Box(bounds=(x, x + 0.05, y, y + 0.15, 1.05, 1.3)), 'orange', 1.0))\n    return out",
      patternNote: 'A box is its six bounds (x_min, x_max, y_min, y_max, z_min, z_max), from the lesson. A window is a thin box sitting in the wall: 0.05 m thick around y = 6. The door is a thin box around x = 8.',
      check: 'Nothing to see until the next task. {{len(room_meshes())}} is **4** for now.',
      hints: ["The room: {{pv.Box(bounds=(0, 8, 0, 6, 0, 3))}} with opacity 0.15, so you can see in.", "In a loop over {{WINDOWS}}: {{pv.Box(bounds=(x0, x1, 5.975, 6.025, SILL, TOP))}} in light blue. The door: {{pv.Box(bounds=(7.975, 8.025, DOOR[0], DOOR[1], 0, DOOR[2]))}} in green."],
      mistakes: [['**The windows are inside the room or invisible**', 'Check the y bounds: the north wall is at y = 6, so the window box must straddle 6, not 0.']],
    },
    {
      task: 'Add the four seated people: a box 0.5 m × 0.5 m × 1.2 m tall centred on each seat. The cougher is red, the others orange.',
      where: 'Inside {{room_meshes()}}, before the {{return}}.',
      pattern: "for n, (x, y) in enumerate(BOOKS):\n    colour = 'red' if n == READER else 'orange'",
      patternNote: '{{enumerate}} gives the number of each seat as well as its position, so you can pick out the cougher.',
      check: '{{len(room_meshes())}} is now **8**. From seat 1 (the cougher) to seats 2, 3 and 4 is **1.5 m**, **3.0 m** and **6.05 m** ({{math.dist}}).',
      hints: ["{{pv.Box(bounds=(x - 0.25, x + 0.25, y - 0.25, y + 0.25, 0, 1.2))}}"],
    },
    {
      task: 'Show everything in one window, run the viewer, and look at where the windows are relative to the cougher.',
      where: '**py/view.py**: a {{if __name__ == \'__main__\':}} block at the bottom.',
      pattern: "if __name__ == '__main__':\n    pl = pv.Plotter()\n    for mesh, colour, opacity in shelf_meshes():\n        pl.add_mesh(mesh, color=colour, opacity=opacity)\n    pl.show_axes()\n    pl.show()",
      patternNote: 'The {{if}} line means: only open the window when this file is run, not when another file imports {{room_meshes}} (step 10 does).',
      check: '{{python py/view.py}} opens a see-through room you can orbit with four boxes in it, one red. Window 1 is straight across the room from the cougher: same x, **4.8 m** away in y. The door is **6.5 m** from the cougher, on the right wall.',
      mistakes: [['**The window opens and closes at once, or nothing appears**', 'You forgot {{pl.show()}}, or it is not the last line.'], ['**Everything is flat**', 'Use the mouse: left-drag to orbit. z (up) is the blue axis.']],
    },
    GIT('Step 1: the waiting room in 3D', '.gitignore py/ src/ tests/'),
  ],
  // Step 2: write the divergence check first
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
      where: '**src/fluid.h**, the whole file.',
      pattern: '// Python:  @dataclass\n//          class Shelf: n: int; width: float; books: list[float]\n#pragma once\n#include <vector>\n\nstruct Shelf {\n    int n;                       // every field has a type\n    double width;\n    std::vector<double> books;   // a list of decimals\n};\n\nShelf make_shelf(int n, double width);       // a declaration: name, inputs, output; ends with ;\ndouble total(const Shelf& s, int k = 0);     // const Shelf& = read it, do not copy it; k = 0 is a default',
      patternNote: 'Yours: {{const int AIR = 0, WALL = 1, INLET = 2, OUTLET = 3;}}, then {{struct Grid}} with {{int nx, ny, nz;}}, {{double dx;}}, {{std::vector<double> u, v, p;}} and {{std::vector<int> type;}}. Then declare {{make_grid}}, {{idx}}, {{iu}}, {{iv}}, {{divergence}}, {{max_divergence}} and {{project}}.',
      check: 'Nothing to compile yet: a header is only read by the .cpp files that {{#include}} it.',
      hints: ['{{u}} lives on the left/right faces: (nx + 1) × ny of them. {{v}} on the bottom/top faces: nx × (ny + 1). {{p}} and {{type}}: one per cell (the lesson\'s staggered grid). {{nz}} stays 1 until step 5.', 'Declarations: {{Grid make_grid(int nx, int ny, double dx, int nz = 1);}}, {{int idx(const Grid& g, int i, int j, int k = 0);}} (the same shape for {{iu}} and {{iv}}), {{double divergence(const Grid& g, int i, int j, int k = 0);}}, {{double max_divergence(const Grid& g);}}, {{int project(Grid& g, double tol, int max_sweeps);}}'],
      mistakes: [['**error: expected \';\' after struct definition**', 'A struct ends with {{};}}: brace **and** semicolon.']],
    },
    {
      task: 'In **src/project.cpp**, write {{make_grid}} (all zeros, a ring of WALL cells round the edge) and the three index functions {{idx}}, {{iu}}, {{iv}}.',
      where: '**src/project.cpp**, starting with {{#include "fluid.h"}}, {{#include <cmath>}} and {{#include <algorithm>}}.',
      pattern: '// Python: def make_shelf(n, width): return Shelf(n, width, [0.0] * n)\nShelf make_shelf(int n, double width) {\n    Shelf s;\n    s.n = n; s.width = width;\n    s.books.assign(n, 0.0);          // n zeros\n    for (int i = 0; i < n; i++)      // Python: for i in range(n):\n        if (i == 0 || i == n - 1)    // || is "or", && is "and"\n            s.books[i] = 1.0;\n    return s;\n}',
      patternNote: 'The lesson\'s flat index, written once: cells are {{i + nx * (j + ny * k)}}. The u faces have one more column, so {{iu}} uses {{nx + 1}}; the v faces have one more row, so {{iv}} uses {{ny + 1}}. A default ({{k = 0}}) goes in the header only, not here.',
      check: 'Checked by the first test in task 6: {{idx(g, 2, 1)}} on a 4-wide grid is **6**.',
      hints: ['A cell is WALL when {{i == 0 || i == nx - 1 || j == 0 || j == ny - 1}}. So {{make_grid(32, 32, 0.1)}} has 30 × 30 air cells inside a wall ring.', '{{int idx(const Grid& g, int i, int j, int k) { return i + g.nx * (j + g.ny * k); } }}, {{iu}}: {{i + (g.nx + 1) * (j + g.ny * k)}}, {{iv}}: {{i + g.nx * (j + (g.ny + 1) * k)}}'],
      mistakes: [['**error: redefinition of default argument**', 'You wrote {{int k = 0}} in project.cpp too. Defaults go only in fluid.h.']],
    },
    {
      task: 'Write {{divergence(g, i, j, k)}} (the lesson\'s out-minus-in over dx) and {{max_divergence(g)}} (the biggest size of it over the AIR cells).',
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
  // Step 3: write Stable Fluids in 2D first
  [
    {
      task: 'Write the real {{project}}: work out every AIR cell\'s divergence once, then sweep the lesson\'s pressure formula over the cells until the leftover divergence is below {{tol}}. Update {{p}} **in place**.',
      where: '**src/project.cpp**: replace the placeholder. Put a small helper {{neighbours(g, i, j, s, n)}} above it.',
      pattern: '// Python: while sweep < max_sweeps: ...; if worst < tol: break\nint sweep = 0;\nwhile (sweep < max_sweeps) {\n    sweep++;\n    for (int i = 1; i < n - 1; i++)\n        t[i] = (t[i - 1] + t[i + 1]) / 2;    // writes into t itself: the next cell already sees the new t[i - 1]\n    double worst = /* biggest leftover */ 0.0;\n    if (worst < tol) break;\n}',
      patternNote: 'The lesson\'s board: p = (sum of neighbours − dx² × div) ÷ n, where n counts the neighbours that are AIR or OUTLET (walls are not neighbours; an OUTLET holds p = 0). The leftover in a cell is {{d - (s - n * p) / dx²}}. After the loop, subtract the push from every face between two open cells: {{u -= (p_right - p_left) / dx}}.',
      check: '{{make test}}: **after 1630 sweeps: max divergence 9.95e-07** and **3 passed, 0 failed**.',
      hints: ['{{neighbours}} adds up {{p}} over the 4 neighbours that are AIR (OUTLET adds 0) and counts them in {{n}}. Pass {{s}} and {{n}} as {{double& s, int& n}}: the {{&}} lets the function write into your variables (Python would return a tuple).', 'Inside the sweep: {{double s; int n; neighbours(g, i, j, s, n);}} then {{g.p[c] = (s - h2 * d[c]) / n;}} with {{h2 = g.dx * g.dx}}. Second loop: {{worst = std::max(worst, std::abs(d[c] - (s - n * g.p[c]) / h2));}}', 'After the loop, for each open cell c with an open left neighbour: {{g.u[iu(g, i, j)] -= (p_of(g, c) - p_of(g, idx(g, i - 1, j))) / g.dx;}}, the same for {{v}} with the cell below. {{p_of}} returns 0 for an OUTLET, else {{g.p[c]}}; {{opens(t)}} is {{t == AIR || t == OUTLET}}. Mark both {{static}}: helpers only this file uses.'],
      mistakes: [
        ['**It passes after about 1235 sweeps, but in step 4 every step prints the maximum, 20000**', 'You wrote the new p into a second array (plain Jacobi, as in the lesson). On this symmetric test field that converges, but on almost any other field it stalls: with a little noise added it stops at about **0.106** and never reaches 1e-6. Write into {{g.p}} directly.'],
        ['**FAIL, and the divergence got bigger**', 'A sign. It is {{s - h2 * d[c]}} and then {{u -= (right - left)}}. Check with the lesson\'s board: neighbours 1, 2, 3, 4, dx = 0.1, div = 20 gives p = 2.45.'],
        ['**It never stops and the numbers are nan**', 'A cell with n = 0 (walled in on every side) divides by zero. Only update when {{n > 0}}.'],
      ],
    },
    {
      task: 'Make the sweeps faster with over-relaxation: move p a little **past** the formula\'s value each time.',
      where: '**src/project.cpp**: a line {{double OMEGA = 1.9;}} above {{project}}, and your update line.',
      pattern: 'guess += 1.9 * (target - guess);   // 1.0 = plain update; between 1 and 2 = overshoot on purpose',
      patternNote: 'Each sweep the pressure creeps towards its answer; overshooting by a fixed factor gets there in far fewer sweeps, and the answer is the same. Above 2 it blows up.',
      check: '{{make test}}: **after 162 sweeps** instead of 1630, still **3 passed**. Try {{OMEGA = 1.5}}: 651 sweeps; 1.7: 377; 1.8: 242.',
      hints: ['{{if (n > 0) g.p[c] += OMEGA * ((s - h2 * d[c]) / n - g.p[c]);}}'],
      mistakes: [['**It gets slower, or the divergence grows**', 'OMEGA must be between 1 and 2. 2.0 or more never settles.']],
    },
    {
      task: 'In **src/fluid.cpp**, write {{u_free}} and {{v_free}} (a face between two AIR cells, the only ones advection and diffusion change) and the 2D {{sample(f, sx, sy, x, y)}}: bilinear reading of a grid at a position measured in cells. Add **fluid.cpp** to the Makefile.',
      where: '**src/fluid.cpp** (new code, under {{#include "fluid.h"}}), declarations in **fluid.h**, and {{SRC = src/project.cpp src/fluid.cpp}} in the Makefile.',
      pattern: '// Python: np.interp in 1D, clamped at the ends\ndouble blend(const std::vector<double>& f, int n, double x) {\n    x = std::clamp(x, 0.0, n - 1.0);\n    int i0 = std::min((int)x, n - 2);     // (int) chops the decimals, like int() in Python\n    double fx = x - i0;\n    return f[i0] * (1 - fx) + f[i0 + 1] * fx;\n}',
      patternNote: 'The lesson\'s bilinear: across, then up. Value at (i, j) is {{f[i + sx * j]}}. Then add this fourth test to the test file, and call it in {{main}}: {{void test_sample() { std::vector<double> f = {1, 2, 3, 4}; check(std::abs(sample(f, 2, 2, 0.5, 0.5) - 2.5) < 1e-12, "sample: 2.5 in the middle of 1, 2, 3, 4"); } }}',
      check: '{{make test}}: **4 passed, 0 failed**.',
      hints: ['{{u_free(g, i, j)}}: {{i >= 1 && i <= g.nx - 1}} and both cells {{(i - 1, j)}} and {{(i, j)}} are AIR. {{v_free}}: the same with j.', 'Blend the bottom row across ({{a}}), the top row across ({{b}}), then {{return a * (1 - fy) + b * fy;}}'],
      mistakes: [['**Segmentation fault, or garbage numbers far from the walls**', 'Reading past the end of a vector. Clamp first, then {{i0 = std::min((int)x, sx - 2)}}, so {{i0 + 1}} is still inside.']],
    },
    {
      task: 'Write {{velocity_at(g, x, y, uu, vv)}} and {{advect(g, dt)}}: for every free face, find where it is in metres, look back by velocity × dt, and read the old field there.',
      where: '**src/fluid.cpp**, under {{sample}}.',
      pattern: 'Grid old = g;                       // Python: old = copy.deepcopy(g); C++ copies a struct on =\nfor (...) {\n    double x = pos_x, y = pos_y;\n    x -= dt * speed_x; y -= dt * speed_y;     // the lesson\'s look-back: x - u dt\n    g.thing[n] = sample(old.thing, w, h, x / g.dx - shift_x, y / g.dx - shift_y);\n}',
      patternNote: 'Positions from the staggered picture: a u face (i, j) is at x = i × dx, y = (j + 0.5) × dx; a v face at x = (i + 0.5) × dx, y = j × dx. To read u at a point, divide by dx and shift y by 0.5: {{sample(g.u, g.nx + 1, g.ny, x / h, y / h - 0.5)}}. For v shift x instead.',
      check: 'Nothing new to run yet: the step test in task 6 runs it. It must compile: {{make test}} still gives **4 passed**.',
      hints: ['{{velocity_at}} returns two numbers through {{double& uu, double& vv}}: {{uu = sample(g.u, g.nx + 1, g.ny, x / h, y / h - 0.5); vv = sample(g.v, g.nx, g.ny + 1, x / h - 0.5, y / h);}}', 'For a free u face: {{double x = i * h, y = (j + 0.5) * h; velocity_at(old, x, y, uu, vv); x -= dt * uu; y -= dt * vv; g.u[iu(g, i, j)] = sample(old.u, g.nx + 1, g.ny, x / h, y / h - 0.5);}}'],
      mistakes: [['**The flow drifts against the arrows**', 'You looked forward ({{x += dt * uu}}). Look **back**: minus.'], ['**Results change depending on loop order**', 'You read from {{g}} while writing into it. Read velocities and values from {{old}}.']],
    },
    {
      task: 'Write {{diffuse(g, nu, dt, sweeps)}}: the lesson\'s implicit step, new = (old + a × sum of 4 neighbours) ÷ (1 + 4a), swept in place. A neighbour face inside a wall counts as its mirror image.',
      where: '**src/fluid.cpp**, under {{advect}}.',
      pattern: '// across a wall, use the mirror value, so the speed is exactly the wall\'s speed ON the wall\nstatic double side(double nb, bool nb_free, double me) { return nb_free ? nb : 2.0 * nb - me; }\n// Python:  nb if nb_free else 2 * nb - me',
      patternNote: 'That one helper is the no-slip wall from step 4\'s lesson: the wall face holds the wall\'s speed (0, or the lid\'s 1), and mirroring puts that speed half a cell out, on the wall itself. Use it for the two neighbours **across** the flow (for u: the faces above and below); the two **along** it are used as they are.',
      check: 'Compiles; still **4 passed**. With nu = 0.01, dt = 0.1 and dx = 0.1, a = **0.1**.',
      hints: ['Copy first: {{std::vector<double> u0 = g.u, v0 = g.v;}} and {{double a = nu * dt / (g.dx * g.dx);}}', 'For a free u face {{f = iu(g, i, j)}}, {{me = g.u[f]}}: {{sum = g.u[iu(g, i - 1, j)] + g.u[iu(g, i + 1, j)] + side(g.u[iu(g, i, j - 1)], u_free(g, i, j - 1), me) + side(g.u[iu(g, i, j + 1)], u_free(g, i, j + 1), me);}} then {{g.u[f] = (u0[f] + a * sum) / (1 + 4 * a);}}'],
      mistakes: [['**In step 4 the cavity barely moves, or Poiseuille comes out flat**', 'The mirror is missing: without it the wall\'s speed counts half a cell too far in. Check that {{side}} is used for the across-the-flow neighbours.']],
    },
    {
      task: 'Write {{step(g, nu, dt)}}: advect, diffuse with 20 sweeps, project to 1e-6, and return the sweeps used. Add a fifth test that one whole step leaves the divergence below 1e-6.',
      where: '**src/fluid.cpp** for {{step}}; **tests/test_fluid.cpp** for the test, called from {{main}}.',
      pattern: 'void test_step() {\n    Grid g = make_grid(32, 32, 0.1);\n    swirl(g);\n    project(g, 1e-6, 20000);\n    int sweeps = step(g, 0.01, 0.1);\n    std::printf("  one step: %d sweeps, max divergence %.2e\\n", sweeps, max_divergence(g));\n    check(max_divergence(g) < 1e-6, "divergence below 1e-6 after a whole step");\n}',
      patternNote: 'The test is setup, copy it. {{step}} is three lines and a return, in the lesson\'s order (forces come in step 6).',
      check: '{{make test}}: **one step: 160 sweeps, max divergence 9.52e-07** and **5 passed, 0 failed**. That is the guide\'s "divergence below 1e-6 after projection".',
      hints: ['{{int step(Grid& g, double nu, double dt) { advect(g, dt); diffuse(g, nu, dt, 20); return project(g, 1e-6, 20000); } }}'],
    },
    GIT('Step 3: Stable Fluids in 2D, divergence test passing'),
  ],
  // Step 4: validate against two exact cases
  [
    {
      task: 'Write **src/main.cpp** with a {{poiseuille()}} case: a 5 m × 1 m channel of 0.05 m cells (a 102 × 22 grid with its wall ring), INLET cells down the left at 0.1 m/s, OUTLET cells down the right, nu = 0.01, dt = 0.1, 3000 steps. Then write the profile 4 m from the inlet to **out/poiseuille.csv**.',
      where: '**src/main.cpp** (new), and a target in the Makefile: {{fluid:}} with the line {{$(CXX) $(CXXFLAGS) -o fluid src/main.cpp $(SRC)}} (Tab first).',
      pattern: '#include <fstream>\n#include <string>\n// Python: with open("out/a.csv", "w") as out: out.write("y,u\\n")\nstd::ofstream out("out/a.csv");\nout << "y,u\\n";\nout << 0.025 << "," << 0.1 << "\\n";\n\nint main(int argc, char** argv) {            // Python: sys.argv\n    std::string what = argc > 1 ? argv[1] : "room";\n    if (what == "poiseuille") poiseuille();\n}',
      patternNote: 'The face u(1, j) between an INLET cell and the first AIR cell holds the inlet speed and is never changed (it is not free). 4 m from the inlet is the u face {{i = 81}}. Write y = (j − 0.5) × dx for j = 1 to 20.',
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
    GIT('Step 4: Poiseuille and cavity validation', 'src/ py/ tests/ figures/ Makefile'),
  ],
  // Step 5: go to 3D with a real room
  [
    {
      task: 'Give the grid its third direction: {{w}} on the bottom/top faces, an {{iw}} index, and a wall ring at the floor and ceiling when {{nz > 1}}. Add the lesson\'s 3D index test.',
      where: '**src/fluid.h** ({{w}} next to {{u, v}}, and the {{iw}} line), **src/project.cpp** ({{make_grid}}, {{iw}}), **tests/test_fluid.cpp**.',
      pattern: '// size of each array, for nx x ny x nz cells\n// u: (nx + 1) * ny * nz    v: nx * (ny + 1) * nz    w: nx * ny * (nz + 1)    p, type: nx * ny * nz',
      patternNote: 'Your index functions already take {{k}} (it defaulted to 0), so every 2D line still works. {{iw}} is {{i + g.nx * (j + g.ny * k)}}, with k running to nz. New test, called from {{main}}: {{void test_index_3d() { Grid g = make_grid(10, 8, 0.1, 5); check(idx(g, 3, 2, 1) == 103, "idx in 3D: cell (3, 2, 1) is box 103"); } }}',
      check: '{{make test}}: **6 passed, 0 failed** (the 103 from the lesson). Grow every array with {{* nz}} or the 2D tests break.',
      hints: ['In {{make_grid}}: {{g.w.assign(nx * ny * (nz + 1), 0.0);}}, the other sizes gain {{* nz}}, and the WALL test gains {{if (nz > 1 && (k == 0 || k == nz - 1)) edge = true;}} inside a {{k}} loop.'],
    },
    {
      task: 'Add the third pair everywhere in the projection: {{divergence}} gains {{+ w_top − w_bottom}}, {{neighbours}} gains {{k}} and looks at 6 cells (4 when nz is 1), and the correction updates {{w}}. Add a 3D projection test.',
      where: '**src/project.cpp**, and the test file.',
      pattern: 'int di[6] = {-1, 1, 0, 0, 0, 0}, dj[6] = {0, 0, -1, 1, 0, 0}, dk[6] = {0, 0, 0, 0, -1, 1};\nint dirs = g.nz > 1 ? 6 : 4;          // Python: 6 if g.nz > 1 else 4\nfor (int d = 0; d < dirs; d++) { int c = idx(g, i + di[d], j + dj[d], k + dk[d]); /* ... */ }',
      patternNote: 'A table of the six directions replaces four copied blocks. Every loop gains an outer {{for (int k = 0; k < g.nz; k++)}}. Test: in a {{make_grid(12, 10, 0.2, 8)}} box set {{w = 1.0}} on the free w faces of column (5, 5) only (a jet straight up), project, check below 1e-6, and print the sweeps like the 2D test.',
      check: '{{make test}}: **3D before: max divergence 5.0000**, **3D after 135 sweeps**, and **7 passed, 0 failed**.',
      hints: ['{{+ g.w[iw(g, i, j, k + 1)] - g.w[iw(g, i, j, k)]}} inside the brackets of {{divergence}}.', 'Correction: {{if (k > 0 && opens(g.type[idx(g, i, j, k - 1)])) g.w[iw(g, i, j, k)] -= (p_of(g, c) - p_of(g, idx(g, i, j, k - 1))) / g.dx;}}'],
      mistakes: [['**The 2D tests now fail with huge divergence**', 'With nz = 1 there are no cells above or below: the 2D grid has no floor ring. Only look up and down when {{nz > 1}}.']],
    },
    {
      task: 'Make {{sample}}, {{velocity_at}}, {{advect}} and {{diffuse}} 3D: a z position, trilinear blending, {{w}} faces, and two more neighbours. Then rerun everything from step 4 as a regression check.',
      where: '**src/fluid.cpp** (and the {{sample}} line in fluid.h and in {{test_sample}}).',
      pattern: '// trilinear = bilinear on the floor layer, bilinear on the layer above, then blend those two by fz\ndouble low  = a * (1 - fy) + b * fy;\ndouble high = c * (1 - fy) + d * fy;\nreturn low * (1 - fz) + high * fz;',
      patternNote: 'New signature: {{sample(f, sx, sy, sz, x, y, z)}}; when sz is 1 use the single layer (clamp the lower index to {{std::max(n - 2, 0)}} and the upper to {{n - 1}}). The test call becomes {{sample(f, 2, 2, 1, 0.5, 0.5, 0)}}. A w face sits at ((i + 0.5) dx, (j + 0.5) dx, k dx). {{w_free}} is false when nz is 1. In {{diffuse}} divide by {{1 + dirs * a}}.',
      check: '{{make test}}: **7 passed**. {{make fluid}}, {{python py/validate.py}}: **exactly** the same 0.87% and 2.08% as step 4. A 2D grid is now a 3D grid one cell thick, and nothing changed.',
      hints: ['{{velocity_at}} gains {{ww = sample(g.w, g.nx, g.ny, g.nz + 1, X - 0.5, Y - 0.5, Z);}} and the u and v reads gain {{Z - 0.5}}.', 'In {{diffuse}}, for u: {{if (g.nz > 1) sum += side(g.u[iu(g, i, j, k - 1)], u_free(g, i, j, k - 1), me) + side(g.u[iu(g, i, j, k + 1)], u_free(g, i, j, k + 1), me);}}'],
      mistakes: [['**validate.py gives different numbers from step 4**', 'Something in 2D changed: usually {{1 + 6 * a}} instead of {{1 + dirs * a}}, or z-neighbours used when nz is 1.']],
    },
    {
      task: 'Build the clinic in **main.cpp**: a 42 × 32 × 17 grid of 0.2 m cells (8 × 6 × 3 m of air inside the wall ring), the four people as WALL boxes, window 1 as INLET cells blowing in at 0.25 m/s, and the door as OUTLET cells. The same numbers as **view.py**.',
      where: '**src/main.cpp**: helpers {{cell}}, {{box}}, {{window}} and {{door}} above a new {{room(layout, minutes)}}; {{if (what == "room") ...}} in {{main}}.',
      pattern: 'const double DX = 0.2;\nint cell(double x) { return (int)std::floor(x / DX + 1e-9) + 1; }   // metres -> index; +1 for the wall ring\n\n// mark every cell whose centre is inside a box\nfor (...) { double x = (i - 0.5) * DX, ...; if (x > x0 && x < x1 && ...) g.type[idx(g, i, j, k)] = type; }',
      patternNote: 'Setup-like, copy the shape. The {{1e-9}} stops 1.2 / 0.2 = 5.999999 rounding down. The window is on the north wall (j = ny − 1) from x 1.2 to 2.2 and z 1.2 to 1.8; inflow goes **towards −y**, so its v faces hold **−0.25**. The door is on the east wall (i = nx − 1), y 0.6 to 1.6, z 0 to 2.0. People: 0.5 × 0.5 m boxes, 1.2 m tall, on the seats.',
      check: 'Print the counts: **17868** air cells (18,000 minus the 132 cells of the people), **15** window cells, **50** door cells. Window area 15 × 0.04 = **0.6 m²**, door **2.0 m²**.',
      hints: ['{{void window(Grid& g, double x0, double x1, double speed) { for (int k = cell(1.2); k < cell(1.8); k++) for (int i = cell(x0); i < cell(x1); i++) { g.type[idx(g, i, g.ny - 1, k)] = INLET; g.v[iv(g, i, g.ny - 1, k)] = -speed; } } }}', 'People: {{for (auto& s : seats) box(g, s[0] - 0.25, s[0] + 0.25, s[1] - 0.25, s[1] + 0.25, 0.0, 1.2, WALL);}} with {{double seats[4][2] = {{1.5, 1.2}, {3.0, 1.2}, {4.5, 1.2}, {6.5, 4.6}};}}'],
      mistakes: [['**14 or 16 window cells, or 45 door cells**', 'Rounding: without the {{1e-9}}, {{cell(1.2)}} gives 6 instead of 7. Also check {{<}} (not {{<=}}) in the loops.'], ['**The air pours out of the window**', 'The sign: north is +y, so blowing **in** is −0.25.']],
    },
    {
      task: 'Write {{flow_in}} and {{flow_out}} (sum of face speed × face area over the window and the door), run the room, and check mass in equals mass out.',
      where: '**src/main.cpp**. In {{room}}: loop {{step(g, 0.001, 1.0)}} for {{minutes * 60}} steps and print both flows every few minutes.',
      pattern: 'double q = 0;\nfor (...) if (g.type[c] == OUTLET) q += g.u[iu(g, g.nx - 1, j, k)];   // speed through each door face\nreturn q * DX * DX;                                                // times the area of one face',
      patternNote: 'The inflow is v at the window faces, negative, so {{q -= ...}} there. nu = 0.001 m²/s is a deliberately rough "mixing" value; the grid is far too coarse for real air (lesson 4: a limit, not a bug). Add a Makefile target {{run: fluid}} with the line {{./fluid room window 30}}.',
      check: '{{./fluid room window 5}}: every line prints **in 0.15000** and **out 0.14999** or 0.15000 m³/s: the difference is the 1e-6 tolerance. The first steps need a few hundred sweeps, later ones under 50.',
      hints: ['{{for (int k = 0; k < g.nz; k++) for (int i = 0; i < g.nx; i++) if (g.type[idx(g, i, g.ny - 1, k)] == INLET) q -= g.v[iv(g, i, g.ny - 1, k)];}}'],
      mistakes: [['**out is 0**', 'The door faces are not free for advection (they touch an OUTLET cell), but projection must change them. Check its correction loop treats OUTLET as open.']],
    },
    {
      task: 'Work out the air change rate and compare it with WHO guidance for a waiting area, cited.',
      where: 'A line printed by {{room}}, and a note for the README.',
      check: '0.15 × 3600 ÷ 144 = **3.75** air changes per hour. WHO (2009), Natural Ventilation for Infection Control in Health-Care Settings: 60 L/s per patient; for 4 people that is 0.24 m³/s, **6.0** per hour. One window is short.',
    },
    GIT('Step 5: 3D room with window inflow and door outflow'),
  ],
  // Step 6: add buoyancy and the aerosol
  [
    {
      task: 'Give the grid two more fields, {{T}} (warming in K) and {{c}} (aerosol per m³), and write {{add_buoyancy(g, dt)}}: every free w face gets the lesson\'s g × ΔT ÷ T, using the average of the two cells it separates.',
      where: '**src/fluid.h** ({{std::vector<double> T, c;}}, sized in {{make_grid}}) and **src/scalar.cpp** (add it to the Makefile\'s {{SRC}}).',
      pattern: 'for (...)\n    if (w_free(g, i, j, k)) {\n        double avg = 0.5 * (field[below] + field[above]);\n        g.w[iw(g, i, j, k)] += dt * rate * avg;\n    }',
      patternNote: 'Up is +w, and warm air must rise: {{+=}}. The room is at 293 K.',
      check: 'Air 3 K warm gets **0.100 m/s²** upwards (9.81 × 3 ÷ 293): after one 1 s step a face between two such cells has gained 0.100 m/s.',
      hints: ['{{g.w[iw(g, i, j, k)] += dt * 9.81 * avg / 293.0;}}'],
      mistakes: [['**The plume sinks**', 'A minus sign. Warm is positive ΔT, and positive w is up.']],
    },
    {
      task: 'Write {{advect_scalar(g, f, dt)}} and {{diffuse_scalar(g, f, kappa, dt, sweeps)}}: the same look-back and the same implicit sweep as for velocity, but at cell centres, for any field you pass in.',
      where: '**src/scalar.cpp**. Declare {{velocity_at}} at the top ({{void velocity_at(const Grid& g, double x, double y, double z, double& uu, double& vv, double& ww);}}); if you marked it {{static}} in fluid.cpp, remove that word, so both files can use it.',
      pattern: 'advect(c, u, v, w, dt);   // the lesson: write it once, use it for temperature and aerosol',
      patternNote: 'Cell centres are at ((i + 0.5) dx, ...), so read with {{x / h - 0.5}} on every axis. Advect AIR **and** OUTLET cells (so the aerosol can reach the door). Diffuse AIR cells only; a neighbour that is not AIR is left out (the walls let nothing through), so divide by {{1 + n * a}} with n the AIR neighbours.',
      check: 'Compiles; **7 passed**. The real check is the next task.',
      hints: ['{{f[c] = sample(old, g.nx, g.ny, g.nz, x / h - 0.5, y / h - 0.5, z / h - 0.5);}}'],
      mistakes: [['**multiple definition of `velocity_at\'**', 'You copied the function into scalar.cpp. Declare it there (one line ending in ;) and define it once, in fluid.cpp.']],
    },
    {
      task: 'Write {{total(g, f)}} (sum of f × cell volume over AIR cells) and the conservation test: a closed 12 × 10 × 8 box, a warm cell to stir the air, 2 units/s released for 30 s, then 30 s more. The total must be 60 to 1e-6.',
      where: '**src/scalar.cpp** and the test file.',
      pattern: TEST_CONS,
      patternNote: 'The test is setup, copy it, and call {{test_conservation()}} from {{main}}. {{rescale}} does not exist yet, so put {{//}} in front of the {{if (fix)}} line for now (a comment, like Python\'s {{#}}).',
      check: '{{make test}}: **released 60.0, in the box 45.182660, relative error 2.5e-01**: a quarter lost to look-back advection near the walls. **7 passed, 1 failed**. This is the leak the guide warns about.',
      mistakes: [['**It prints exactly 60**', 'You did not advect: check {{advect_scalar(g, g.c, dt)}} is in the loop.']],
    },
    {
      task: 'Write {{rescale(g, f, expected)}}: multiply every AIR cell by expected ÷ total, so the total is what it should be. Call it at the end of each step of the test.',
      where: '**src/scalar.cpp**; in the test, remove the {{//}} in front of {{if (fix) rescale(g, g.c, released);}}.',
      pattern: 'double now = total(g, f);\nif (now <= 0) return;                        // nothing there yet: nothing to scale\nfor (size_t c = 0; c < f.size(); c++)        // size_t: a whole number for sizes, like len()\n    if (g.type[c] == AIR) f[c] *= expected / now;',
      check: '{{make test}}: **released 60.0, in the box 60.000000, relative error 1.3e-15** and **8 passed, 0 failed**. Write in the README that conservation is enforced by rescaling, not by the advection itself.',
    },
    {
      task: 'Put heat and the cough into the room loop: forces, {{step}}, temperature, aerosol, then keep the books. Hold the air cell just above each head at 3 K; add 1 quantum per hour into the one above the cougher.',
      where: '**src/main.cpp**, inside {{room}}\'s loop. Add {{drain_outlets(g, f)}} to scalar.cpp: it adds up what is in the OUTLET cells (× cell volume), sets them to 0, and returns the amount.',
      pattern: 'add_buoyancy(g, dt);\nstep(g, nu, dt);\nadvect_scalar(g, g.T, dt); diffuse_scalar(g, g.T, nu, dt, 10); drain_outlets(g, g.T);\nfor (int s = 0; s < 4; s++) g.T[head[s]] = 3.0;\nadvect_scalar(g, g.c, dt); diffuse_scalar(g, g.c, nu, dt, 10);\nleft += drain_outlets(g, g.c);\ng.c[head[0]] += emit / 3600.0 * dt / V;  released += emit / 3600.0 * dt;\nrescale(g, g.c, released - left);',
      patternNote: 'This order is the run, copy it. The head cell is {{idx(g, cell(x), cell(y), cell(1.3))}} for each seat. The guide says "rescale so its total matches the amount released": with the door open that is wrong, because some aerosol has really left. Match **released − left** instead.',
      check: '{{./fluid room window 30}} (about 3 to 4 minutes): at 30 min it prints **released 0.500000**, **left 0.098115**, **in room 0.401885**, and inflow/outflow still 0.15000. The rescale only moves the total by about 0.1%: **0.401563** before it.',
      mistakes: [['**in room equals released, and nothing ever leaves**', 'You rescaled to {{released}}, as the guide says. That puts back what went out of the door. Use {{released - left}}.'], ['**The plume does not rise**', 'Buoyancy must come before {{step}}, and T must be held at 3 after it is advected, every step.']],
    },
    {
      task: 'Write what the run saves: every 20 s the aerosol at the four head cells to **out/exposure_<layout>.csv**, and at the end the whole {{c}} field to **out/c_<layout>.raw**.',
      where: '**src/main.cpp**, in and after the loop.',
      pattern: 'std::ofstream raw("out/c_window.raw", std::ios::binary);\nraw.write((const char*)g.c.data(), g.c.size() * sizeof(double));   // the numbers as bytes, x fastest',
      patternNote: 'The CSV header is {{t,c1,c2,c3,c4}}. Build the file name with {{"out/exposure_" + layout + ".csv"}}.',
      check: 'After a 30 min run, **out/exposure_window.csv** has **90** rows (1800 s ÷ 20), the last at t = **1800**; **out/c_window.raw** is 42 × 32 × 17 × 8 = **182784** bytes.',
    },
    GIT('Step 6: buoyancy, aerosol and conservation'),
  ],
  // Step 7: compute exposure and infection risk
  [
    {
      task: 'In **py/risk.py**, read **out/exposure_window.csv** and work out each person\'s dose for an emission of 1 quantum per hour: breathing rate × the sum of c × Δt, with Δt in hours.',
      where: '**py/risk.py** (new code). Run {{./fluid room window 30}} first if the CSV is missing.',
      pattern: "d = np.loadtxt('out/exposure_window.csv', delimiter=',', skiprows=1)\nt, conc = d[:, 0], d[:, 1:]               # one column per seat\ndt_h = (t[1] - t[0]) / 3600                # 20 s in hours\narea = conc.sum(axis=0) * dt_h             # the lesson's I = I + value x dt, for every column at once",
      patternNote: 'The solver released 1 quantum per hour, and the aerosol is passive, so every concentration simply scales with the emission: for q quanta per hour, multiply the dose by q. One run serves every q. Breathing rate {{P_BREATH = 0.5}} m³/h (the lesson\'s seated value).',
      check: 'Doses per quantum/h for seats 2, 3, 4: about **1.535e-04**, **8.69e-05** and **3.08e-05**. Seat 1 (the cougher, breathing their own cloud) gets **0.0304**: leave them out of the risk, they are the source.',
      hints: ['{{unit = P_BREATH * area}}'],
      mistakes: [['**Doses 3600 times too big**', 'Δt must be in **hours**, because the breathing rate is per hour: 20 ÷ 3600.']],
    },
    {
      task: 'Apply Wells-Riley, P = 1 − e^(−dose), with a published emission rate, cited.',
      where: '**py/risk.py**, under the doses.',
      pattern: 'risk = 1 - np.exp(-dose)     # the lesson\'s formula, for a whole array at once',
      patternNote: 'Take q from a published source and cite it in a comment and the README (for example Buonanno, Morawska and Stabile 2020 give emission rates for SARS-CoV-2 by activity). The lesson used **q = 25 quanta/h**; use that unless your source says otherwise. Dose = q × unit dose.',
      check: 'With q = 25 for 30 minutes: seat 2 **0.383%**, seat 3 **0.217%**, seat 4 **0.077%**. Seat 2, 1.5 m from the cougher, comes out highest; seat 4, across the room, lowest.',
      hints: ['{{risk = 1 - np.exp(-25 * unit[1:])}}'],
    },
    {
      task: 'Carry the uncertainty in q through: 2,000 log-normal draws as in the lesson, a risk per seat for each draw, and the 5th, 50th and 95th percentiles. Also the room average over seats 2 to 4.',
      where: '**py/risk.py**.',
      pattern: "rng = np.random.default_rng(1)\nk = 3 * np.exp(rng.normal(0, 0.5, size=2000))    # 2000 values, spread by a factor\ngrid = np.outer(k, [1.0, 2.0])                    # every draw times every column: 2000 x 2",
      patternNote: 'Yours: {{q = 25 * np.exp(rng.normal(0, 0.8, size=2000))}} with seed 1, then {{risk = 1 - np.exp(-np.outer(q, unit[1:]))}}: one row per draw, one column per seat. The room average is the mean across the columns, per draw.',
      check: 'Medians and 5 to 95% ranges: seat 2 **0.38%** (0.10 to 1.46), seat 3 **0.21%** (0.06 to 0.83), seat 4 **0.08%** (0.02 to 0.29), room average **0.22%** (0.06 to 0.86). These absolute numbers are UNVERIFIED (the guide says so); the order of the seats is the meaningful part.',
      hints: ['{{np.percentile(risk[:, s], [5, 50, 95])}} for seat column s, and {{avg = risk.mean(axis=1)}}'],
      mistakes: [['**Slightly different percentiles**', 'Another seed, or {{normal(0, 0.8)}} written as {{normal(0.8, 0)}}. Seed 1, mean 0, spread 0.8.']],
    },
    GIT('Step 7: dose and Wells-Riley risk with uncertainty', 'py/ src/ tests/ Makefile'),
  ],
  // Step 8: compare ventilation layouts
  [
    {
      task: 'Teach {{room}} the five layouts by name: {{closed}} (no window, no door), {{window}}, {{cross}} (both windows), {{fan}} (window 1 plus a fan) and {{spacing}} (window 1, seats 2 and 3 moved to x = 4.0 and 6.0). Everything else stays identical.',
      where: '**src/main.cpp**, at the top of {{room}}; the layout comes from {{argv[2]}}.',
      pattern: 'if (layout != "closed") { window(g, 1.2, 2.2, 0.25); door(g); }\nif (layout == "cross") window(g, 5.2, 6.2, 0.25);\nif (layout == "spacing") { seats[1][0] = 4.0; seats[2][0] = 6.0; }',
      patternNote: 'Setup, copy these three. The fan: every step, before {{step}}, push the free w faces in the block x 3.6 to 4.4, y 2.6 to 3.4, z 1.8 to 2.6 down by 1.0 m/s² × dt. Same cough seat, emission, time step, nu and 30 minutes for all five.',
      check: 'Air cells: **17868** for four layouts, **17880** for {{spacing}} (the moved people cover 12 fewer cells). Window cells **15**, **30** for {{cross}}, **0** for {{closed}}. Cross-ventilation lets in **0.30000** m³/s (7.5 per hour).',
      hints: ['{{for (k = cell(1.8); k < cell(2.6); k++) for (j = cell(2.6); j < cell(3.4); j++) for (i = cell(3.6); i < cell(4.4); i++) if (w_free(g, i, j, k)) g.w[iw(g, i, j, k)] -= dt * 1.0;}}'],
    },
    {
      task: 'Run all five, one after another.',
      where: 'Git Bash, in the project folder, after {{make fluid}}.',
      pattern: 'for L in closed window cross fan spacing; do ./fluid room $L 30; done',
      patternNote: 'A Git Bash loop: like Python\'s {{for L in [...]:}}. Each run takes a few minutes; start it and take a break.',
      check: 'Five **out/exposure_*.csv** files of 90 rows each. In {{closed}} nothing leaves (**left 0.000000**, all 0.500000 in the room); {{fan}} sends the most out of the door (**left 0.170885**).',
    },
    {
      task: 'In **risk.py**, loop over the five layouts with the **same** 2,000 draws of q, and print a table ranked by room-average risk, with each layout\'s change against {{closed}}: (P_closed − P_layout) ÷ P_closed, draw by draw.',
      where: '**py/risk.py**: turn step 7 into a function {{layout_risk(name, q)}} that returns the per-draw room average; draw q **once**, above the loop.',
      pattern: "change = 100 * (base - other) / base      # per draw: the paired comparison from the lesson\nprint(f'{name:8s} {np.median(avg)*100:.2f}%  change {np.median(change):.1f}% ({np.percentile(change, 5):.1f} to {np.percentile(change, 95):.1f})')",
      check: 'Room-average median risk for 30 min: closed **0.06%**, window **0.22%**, spacing **0.23%**, cross **0.29%**, fan **0.36%**. Against closed every layout is **worse**: window **−288%**, spacing **−303%**, cross **−412%**, fan **−534%**, each with a 5 to 95% range under 3 points wide.',
      mistakes: [['**The ranges of the change are huge**', 'You drew new q values for each layout. Draw once and reuse them: then a high q raises both rooms alike and cancels.']],
    },
    {
      task: 'Read the table honestly before you write it up: why does the closed room come out safest over 30 minutes?',
      where: 'Your README, under the table.',
      check: 'In the closed room the warm plume carries the cough straight up from seat 1, and with no draught it stays near the ceiling: seat 3 gets about **4.7e-06** per quantum/h, against 8.69e-05 with the window open. The window\'s draught brings it back down to the others. Say this is a 30-minute, coarse-grid, laminar result; the closed room keeps filling while a ventilated one levels off, so state the run length with the ranking.',
      mistakes: [['**You expected ventilation to win and want to change a setting until it does**', 'Do not. Any setting changed must change for all five layouts, and the reason must be written down. A surprising, honest ranking is a result.']],
    },
    GIT('Step 8: five layouts compared', 'py/ src/ tests/ Makefile'),
  ],
  // Step 9: check yourself against Fluent
  [
    {
      task: 'Install Ansys Student (free) and open Fluent.',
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
      patternNote: 'Reuse {{GHIA}} from validate.py (copy the list, or {{from py.validate import GHIA}} if you move the running code under {{if __name__ == \'__main__\':}}). Add the floor (0, 0) and the lid (1, 1) to your own profile, as in step 4.',
      check: 'Your solver: RMSE **0.0094** of the lid speed (0.94%) on 32 × 32. The chart **figures/fluent_cavity.png** has three curves. Say which of yours and Fluent\'s is nearer Ghia; do not assume it is Fluent.',
      mistakes: [['**ModuleNotFoundError: No module named \'src\'**', 'Run it from the project folder with {{-m}}, not from inside **src**.']],
    },
    {
      task: 'Run the room at steady state in Fluent (coarse: 0.1 m cells is 144,000, fine for the licence) and compare the air change rate and the overall pattern with yours.',
      where: 'Fluent: a velocity inlet 0.25 m/s on window 1, a pressure outlet at the door, people as solid blocks.',
      check: 'Fluent\'s air change rate must also be **3.75** per hour (it is set by the inlet). Compare where the jet from the window goes and where the air stalls, in words and two side-by-side slices at 1.2 m.',
    },
    GIT('Step 9: comparison with Fluent', 'src/ py/ figures/'),
  ],
  // Step 10: build the 3D volume rendering and write it up
  [
    {
      task: 'In **py/view.py**, write {{show_aerosol(layout)}}: read **out/c_<layout>.raw** as one long array and put it on a PyVista grid of points at the cell centres.',
      where: '**py/view.py**, under {{room_meshes}}.',
      pattern: "c = np.fromfile('out/c_window.raw')                 # doubles, in the order C++ wrote them\ngrid = pv.ImageData(dimensions=(42, 32, 17), spacing=(0.2, 0.2, 0.2), origin=(-0.1, -0.1, -0.1))\ngrid.point_data['c'] = c                            # x fastest: the same order as idx(i, j, k)",
      patternNote: 'The lesson\'s point: no reshaping. The origin is −0.1 because cell index 1 is the first air cell, centred at 0.1 m, so index 0 (the wall ring) is at −0.1.',
      check: '{{c.size}} is **22848** (42 × 32 × 17). The biggest value, about **0.138** per m³ per quantum/h, is at cell (8, 7, 7): the air just above the cougher\'s head. **10406** cells hold more than 1% of it.',
      hints: ["{{i = np.argmax(c); print(i % 42, (i // 42) % 32, i // (42 * 32))}} gives 8 7 7."],
      mistakes: [['**The cloud is in the wrong corner or smeared into stripes**', 'You reshaped to (42, 32, 17) and flattened in a different order. Do not reshape at all.']],
    },
    {
      task: 'Volume-render the aerosol over the room meshes, with a log colour scale and a fixed opacity mapping. Use the same mapping for every layout you show.',
      where: '**py/view.py**, inside {{show_aerosol}}.',
      pattern: "pl = pv.Plotter()\nfor mesh, colour, opacity in room_meshes():\n    pl.add_mesh(mesh, color=colour, opacity=opacity)\ngrid.point_data['log_c'] = np.log10(np.maximum(c, 1e-6))\npl.add_volume(grid, scalars='log_c', clim=(-4, -1), opacity='sigmoid', cmap='magma')\npl.show()",
      patternNote: 'The lesson: concentrations span powers of ten, so colour by log₁₀. {{clim=(-4, -1)}} fixes the range for every layout, so two pictures can be compared. Put the mapping in the figure caption.',
      check: '{{python py/view.py}} shows a bright column above seat 1 spreading under the ceiling, inside the see-through room with the four people. Save a screenshot as **figures/aerosol_window.png** ({{pl.show(screenshot=...)}}).',
      mistakes: [['**A solid block fills the room**', 'The opacity is too high at low values: zeros must be clear. {{np.maximum(c, 1e-6)}} plus {{clim}} starting at −4 keeps the empty air invisible.']],
    },
    {
      task: 'Write the README: headline first (the layout ranking with its run length and ranges), then the evidence, then the limits.',
      where: '**README.md** in the project folder.',
      check: 'It has: the ranking table from step 8; the divergence test (below **1e-6**, **8 passed**); Poiseuille **0.87%** and cavity **2.08%** with Ghia et al. 1982, Table I, Re = 100; the air change rate **3.75** per hour against WHO\'s 6.0; conservation by rescaling (25% lost without it in the test); the sweeps changed from Jacobi to over-relaxed in-place sweeps, and why. **Limits**: passive scalar (no settling: a 10 µm drop falls 1.5 m in about 8 minutes), 0.2 m grid, laminar with a rough mixing viscosity, 30-minute runs, Wells-Riley parameters uncertain by a large factor, and: **not a clinical risk assessment**.',
    },
    GIT('Step 10: volume rendering and README', 'README.md py/ src/ tests/ figures/ Makefile'),
  ],
];
