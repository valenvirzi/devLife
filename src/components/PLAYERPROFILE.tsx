import { User, Code, Zap, BookOpen } from "lucide-react"; // Assuming you use lucide-react or similar icons

const mockPlayer = {
  name: "Alex Dev",
  age: 24,
  money: 12500,
  level: 12,
  currentXp: 450,
  pendingUpgrades: 3,
  currentFocus: 75,
  currentEnergy: 40,
  focusMax: 100,
  energyMax: 100,
  focusRecovery: 5,
  energyRecovery: 8,
  learningSkills: 1.2,
  programmingSkills: 15,
  softSkills: 8,
  experience: 2100,
  maxJobSearchTries: 5,
  maxJobSearchResults: 10,
  goodFitChance: 0.15,
  jobExpirationReductionFactor: 0.9,
  bookmarkedJobsLimit: 5,
  currentJobTenure: 12,
  boughtCoursesIds: ["c1", "c2"],
  completedCoursesIds: ["c1"],
  ownedItemsIds: ["laptop_pro"],
  acquaintancesIds: ["npc_1"],
  friendsIds: [],
  specializations: { frontEnd: 35, backEnd: 10, gameDev: 5 },
  languages: { typeScript: 40, javaScript: 50, python: 20, rust: 5 },
  frameworks: { react: 45, tailwind: 60, nextJS: 30 },
};

export const ModernDashboard = ({ player = mockPlayer }) => {
  return (
    <div className="min-h-screen bg-slate-50 p-8 font-sans text-slate-800">
      <div className="mx-auto grid max-w-5xl grid-cols-1 gap-6 md:grid-cols-3">
        {/* Left Column: Profile Card */}
        <div className="h-fit rounded-xl border border-slate-100 bg-white p-6 shadow-sm">
          <div className="flex flex-col items-center">
            <div className="mb-4 flex h-24 w-24 items-center justify-center rounded-full bg-blue-100 text-blue-600">
              <User size={40} />
            </div>
            <h1 className="text-2xl font-bold">{player.name}</h1>
            <p className="text-slate-500">
              Lvl {player.level} Full Stack Developer
            </p>

            <div className="mt-6 w-full space-y-4">
              <div>
                <div className="mb-1 flex justify-between text-sm">
                  <span>Experience</span>
                  <span className="font-semibold">
                    {player.currentXp} / 1000 XP
                  </span>
                </div>
                <div className="h-2 overflow-hidden rounded-full bg-slate-100">
                  <div
                    className="h-full rounded-full bg-blue-600"
                    style={{ width: "45%" }}
                  ></div>
                </div>
              </div>

              <div className="flex items-center justify-between rounded-lg bg-slate-50 p-3">
                <div className="flex items-center gap-2">
                  <span className="font-bold text-green-600">$</span>
                  <span>Balance</span>
                </div>
                <span className="font-mono font-bold">
                  ${player.money.toLocaleString()}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Middle/Right: Stats & Skills */}
        <div className="space-y-6 md:col-span-2">
          {/* Vitals */}
          <div className="grid grid-cols-2 gap-4">
            <div className="rounded-xl border border-slate-100 bg-white p-4 shadow-sm">
              <div className="mb-2 flex items-center gap-2 text-indigo-600">
                <Zap size={18} />
                <h3 className="font-semibold">Energy</h3>
              </div>
              <div className="h-2 rounded-full bg-indigo-100">
                <div
                  className="h-full rounded-full bg-indigo-500"
                  style={{
                    width: `${(player.currentEnergy / player.energyMax) * 100}%`,
                  }}
                ></div>
              </div>
              <p className="mt-1 text-right text-xs text-slate-400">
                {player.currentEnergy}/{player.energyMax}
              </p>
            </div>
            <div className="rounded-xl border border-slate-100 bg-white p-4 shadow-sm">
              <div className="mb-2 flex items-center gap-2 text-rose-600">
                <BookOpen size={18} />
                <h3 className="font-semibold">Focus</h3>
              </div>
              <div className="h-2 rounded-full bg-rose-100">
                <div
                  className="h-full rounded-full bg-rose-500"
                  style={{
                    width: `${(player.currentFocus / player.focusMax) * 100}%`,
                  }}
                ></div>
              </div>
              <p className="mt-1 text-right text-xs text-slate-400">
                {player.currentFocus}/{player.focusMax}
              </p>
            </div>
          </div>

          {/* Tech Stack */}
          <div className="rounded-xl border border-slate-100 bg-white p-6 shadow-sm">
            <h3 className="mb-4 flex items-center gap-2 text-lg font-bold">
              <Code size={20} /> Tech Stack
            </h3>

            <div className="mb-6">
              <h4 className="mb-3 text-xs font-bold tracking-wide text-slate-400 uppercase">
                Languages
              </h4>
              <div className="flex flex-wrap gap-2">
                {Object.entries(player.languages).map(([key, val]) => (
                  <span
                    key={key}
                    className="rounded-full border border-blue-100 bg-blue-50 px-3 py-1 text-sm font-medium text-blue-700"
                  >
                    {key} <span className="ml-1 opacity-60">{val}</span>
                  </span>
                ))}
              </div>
            </div>

            <div>
              <h4 className="mb-3 text-xs font-bold tracking-wide text-slate-400 uppercase">
                Frameworks
              </h4>
              <div className="flex flex-wrap gap-2">
                {Object.entries(player.frameworks).map(([key, val]) => (
                  <span
                    key={key}
                    className="rounded-full border border-indigo-100 bg-indigo-50 px-3 py-1 text-sm font-medium text-indigo-700"
                  >
                    {key} <span className="ml-1 opacity-60">{val}</span>
                  </span>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export const CyberpunkTerminal = ({ player = mockPlayer }) => {
  return (
    <div className="min-h-screen bg-black p-4 font-mono text-green-500 selection:bg-green-500 selection:text-black md:p-10">
      <div className="relative mb-6 border border-green-800 p-1">
        <div className="absolute -top-3 left-4 bg-black px-2 text-sm text-green-700">
          USER_PROFILE
        </div>
        <header className="flex items-end justify-between border border-green-900/50 bg-green-900/10 p-4">
          <div>
            <h1 className="text-4xl font-bold tracking-tighter uppercase">
              {player.name}
            </h1>
            <p className="text-green-700">
              CLASS: DEVELOPER // LVL: {player.level}
            </p>
          </div>
          <div className="text-right">
            <p className="text-2xl font-bold text-white">${player.money}</p>
            <p className="text-xs text-green-700">CREDITS</p>
          </div>
        </header>
      </div>

      <div className="grid grid-cols-1 gap-6 md:grid-cols-12">
        {/* Stats Column */}
        <div className="space-y-6 md:col-span-4">
          <div className="border-l-2 border-green-600 bg-green-900/5 py-2 pl-4">
            <h3 className="mb-2 text-sm text-green-700">SYSTEM_VITALS</h3>
            <div className="mb-4">
              <div className="mb-1 flex justify-between text-xs">
                <span>FOCUS_INTEGRITY</span>
                <span>{player.currentFocus}%</span>
              </div>
              <div className="h-2 w-full bg-green-900">
                <div
                  className="h-2 bg-green-500"
                  style={{
                    width: `${(player.currentFocus / player.focusMax) * 100}%`,
                  }}
                ></div>
              </div>
            </div>
            <div>
              <div className="mb-1 flex justify-between text-xs">
                <span>ENERGY_CELLS</span>
                <span>{player.currentEnergy}%</span>
              </div>
              <div className="h-2 w-full bg-green-900">
                <div
                  className="h-2 bg-green-400"
                  style={{
                    width: `${(player.currentEnergy / player.energyMax) * 100}%`,
                  }}
                ></div>
              </div>
            </div>
          </div>

          <div className="border border-dashed border-green-800 p-4">
            <h3 className="mb-4 text-sm text-green-700">ATTRIBUTES</h3>
            <ul className="space-y-2 text-sm">
              <li className="flex justify-between">
                <span>[PRG] PROGRAMMING</span>{" "}
                <span>{player.programmingSkills}</span>
              </li>
              <li className="flex justify-between">
                <span>[SFT] SOFT_SKILLS</span> <span>{player.softSkills}</span>
              </li>
              <li className="flex justify-between">
                <span>[LRN] LEARNING_RATE</span>{" "}
                <span>x{player.learningSkills}</span>
              </li>
            </ul>
          </div>
        </div>

        {/* Main Console */}
        <div className="border border-green-800 bg-black p-6 shadow-[0_0_15px_rgba(34,197,94,0.1)] md:col-span-8">
          <div className="mb-6 flex items-center justify-between border-b border-green-900 pb-2">
            <h2 className="text-xl">KNOWN_LANGUAGES</h2>
            {player.pendingUpgrades > 0 && (
              <span className="animate-pulse bg-green-500 px-2 py-1 text-xs font-bold text-black">
                UPGRADE AVAILABLE
              </span>
            )}
          </div>

          <div className="grid grid-cols-2 gap-4 md:grid-cols-3">
            {Object.entries(player.languages).map(([key, val]) => (
              <div
                key={key}
                className="group cursor-pointer p-2 transition-colors hover:bg-green-900/20"
              >
                <div className="text-xs text-green-700 uppercase">
                  CMD: {key}
                </div>
                <div className="text-lg font-bold">LVL {val}</div>
                <div className="mt-1 h-1 w-full bg-green-900/30">
                  <div
                    className="h-1 bg-green-600 group-hover:bg-green-400"
                    style={{ width: `${val}%` }}
                  ></div>
                </div>
              </div>
            ))}
          </div>

          <div className="mt-8 border-t border-green-900 pt-4">
            <h2 className="mb-4 text-xl">LOADED_FRAMEWORKS</h2>
            <div className="flex flex-wrap gap-2">
              {Object.entries(player.frameworks).map(([key, val]) => (
                <div
                  key={key}
                  className="border border-green-700 px-3 py-1 text-sm transition-colors hover:bg-green-500 hover:text-black"
                >
                  {key} <span className="text-xs opacity-70">[{val}]</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export const RPGCard = ({ player = mockPlayer }) => {
  return (
    <div className="flex min-h-screen items-center justify-center bg-indigo-950 p-6">
      <div className="w-full max-w-lg overflow-hidden rounded-3xl border-4 border-slate-800 bg-slate-900 shadow-2xl">
        {/* Header Background */}
        <div className="relative bg-gradient-to-r from-violet-600 to-indigo-600 p-8 pt-12 text-center text-white">
          <div className="absolute top-4 right-4 rounded-full border border-white/20 bg-black/30 px-3 py-1 text-sm font-bold backdrop-blur-md">
            XP: {player.currentXp}
          </div>
          <div className="mx-auto mb-4 flex h-28 w-28 items-center justify-center rounded-2xl border-4 border-white/20 bg-white shadow-lg">
            <span className="text-4xl">👨‍💻</span>
          </div>
          <h1 className="text-3xl font-black tracking-tight">{player.name}</h1>
          <div className="mt-2 flex justify-center gap-2">
            <span className="badge rounded bg-yellow-400 px-2 py-0.5 text-xs font-bold text-yellow-900">
              Lvl {player.level}
            </span>
            <span className="badge rounded bg-green-400 px-2 py-0.5 text-xs font-bold text-green-900">
              ${player.money}
            </span>
          </div>
        </div>

        {/* Body */}
        <div className="space-y-6 p-6">
          {/* Circular Stats Row */}
          <div className="flex justify-center gap-8">
            <div className="text-center">
              <div className="flex h-16 w-16 items-center justify-center rounded-full border-4 border-rose-500 bg-rose-900/20 text-xl font-bold text-rose-400">
                {player.currentEnergy}
              </div>
              <p className="mt-2 text-xs font-bold text-slate-500 uppercase">
                Energy
              </p>
            </div>
            <div className="text-center">
              <div className="flex h-16 w-16 items-center justify-center rounded-full border-4 border-cyan-500 bg-cyan-900/20 text-xl font-bold text-cyan-400">
                {player.currentFocus}
              </div>
              <p className="mt-2 text-xs font-bold text-slate-500 uppercase">
                Focus
              </p>
            </div>
          </div>

          {/* Stats List */}
          <div className="rounded-2xl bg-slate-800 p-4">
            <h3 className="mb-4 text-xs font-bold text-slate-400 uppercase">
              Top Skills
            </h3>
            <div className="space-y-3">
              {Object.entries(player.specializations).map(([key, val]) => (
                <div key={key} className="flex items-center gap-3">
                  <div className="flex h-8 w-8 items-center justify-center rounded bg-slate-700 text-lg">
                    🚀
                  </div>
                  <div className="flex-1">
                    <div className="mb-1 flex justify-between">
                      <span className="text-sm font-medium text-slate-200 capitalize">
                        {key.replace(/([A-Z])/g, " $1").trim()}
                      </span>
                      <span className="text-xs text-slate-400">{val}/100</span>
                    </div>
                    <div className="h-2 rounded-full bg-slate-700">
                      <div
                        className="h-full rounded-full bg-violet-500"
                        style={{ width: `${val}%` }}
                      ></div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <button className="w-full rounded-xl bg-indigo-600 py-4 font-bold text-white shadow-[0_4px_0_rgb(55,48,163)] transition-all hover:bg-indigo-500 active:translate-y-1 active:shadow-none">
            Resume Job Search ({player.maxJobSearchTries} Left)
          </button>
        </div>
      </div>
    </div>
  );
};

export const BentoGrid = ({ player = mockPlayer }) => {
  return (
    <div className="flex min-h-screen items-center justify-center bg-gray-900 p-8 text-gray-100">
      <div className="grid h-[800px] w-full max-w-6xl grid-cols-1 grid-rows-3 gap-4 md:grid-cols-4">
        {/* Card 1: Identity (Tall) */}
        <div className="flex flex-col justify-between rounded-3xl border border-gray-700 bg-gray-800/50 p-6 backdrop-blur-xl md:row-span-2">
          <div>
            <div className="mb-4 h-20 w-20 rounded-2xl bg-gradient-to-br from-purple-500 to-pink-500"></div>
            <h1 className="text-3xl font-bold">{player.name}</h1>
            <p className="mb-4 text-gray-400">
              {player.currentJobTenure
                ? `Employed (${player.currentJobTenure} wks)`
                : "Open to work"}
            </p>
            <div className="inline-block rounded-lg bg-green-500/20 px-3 py-1 text-sm font-medium text-green-400">
              Cash: ${player.money}
            </div>
          </div>

          <div className="space-y-4">
            <div className="rounded-2xl bg-gray-900/50 p-4">
              <p className="mb-1 text-sm text-gray-400">Focus</p>
              <div className="text-2xl font-semibold">
                {player.currentFocus}{" "}
                <span className="text-sm text-gray-500">
                  / {player.focusMax}
                </span>
              </div>
            </div>
            <div className="rounded-2xl bg-gray-900/50 p-4">
              <p className="mb-1 text-sm text-gray-400">Energy</p>
              <div className="text-2xl font-semibold">
                {player.currentEnergy}{" "}
                <span className="text-sm text-gray-500">
                  / {player.energyMax}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Card 2: Main Skills (Wide) */}
        <div className="rounded-3xl border border-gray-700 bg-gray-800/50 p-6 backdrop-blur-xl md:col-span-2">
          <div className="mb-6 flex items-center justify-between">
            <h2 className="text-xl font-bold text-white">Core Competencies</h2>
            <span className="text-sm text-gray-400">
              Total XP: {player.experience}
            </span>
          </div>
          <div className="grid grid-cols-3 gap-4">
            <div className="rounded-2xl bg-gray-700/30 p-4 text-center transition hover:bg-gray-700/50">
              <div className="mb-2 text-3xl">🧠</div>
              <div className="text-2xl font-bold">{player.learningSkills}x</div>
              <div className="text-xs text-gray-400">Learning Rate</div>
            </div>
            <div className="rounded-2xl bg-gray-700/30 p-4 text-center transition hover:bg-gray-700/50">
              <div className="mb-2 text-3xl">💻</div>
              <div className="text-2xl font-bold">
                {player.programmingSkills}
              </div>
              <div className="text-xs text-gray-400">Coding Ability</div>
            </div>
            <div className="rounded-2xl bg-gray-700/30 p-4 text-center transition hover:bg-gray-700/50">
              <div className="mb-2 text-3xl">🤝</div>
              <div className="text-2xl font-bold">{player.softSkills}</div>
              <div className="text-xs text-gray-400">Soft Skills</div>
            </div>
          </div>
        </div>

        {/* Card 3: Courses/Inventory */}
        <div className="relative overflow-hidden rounded-3xl border border-gray-700 bg-gray-800/50 p-6 backdrop-blur-xl">
          <h2 className="mb-4 text-xl font-bold">Inventory</h2>
          <ul className="space-y-2">
            {player.ownedItemsIds.map((item) => (
              <li
                key={item}
                className="flex items-center gap-3 text-sm text-gray-300"
              >
                <span className="h-2 w-2 rounded-full bg-purple-500"></span>{" "}
                {item}
              </li>
            ))}
            {player.boughtCoursesIds.map((course) => (
              <li
                key={course}
                className="flex items-center gap-3 text-sm text-gray-300"
              >
                <span className="h-2 w-2 rounded-full bg-blue-500"></span>{" "}
                Course: {course}
              </li>
            ))}
          </ul>
          <div className="absolute -right-10 -bottom-10 h-32 w-32 rounded-full bg-purple-600/20 blur-3xl"></div>
        </div>

        {/* Card 4: Languages Cloud (Large square) */}
        <div className="flex flex-col rounded-3xl border border-gray-700 bg-gray-800/50 p-6 backdrop-blur-xl md:col-span-2 md:row-span-2">
          <h2 className="mb-6 text-xl font-bold">Technical Proficiency</h2>
          <div className="flex flex-1 flex-wrap content-start gap-3">
            {[
              ...Object.entries(player.languages),
              ...Object.entries(player.frameworks),
            ].map(([key, val]) => (
              <div
                key={key}
                className="flex items-center gap-2 rounded-xl border border-gray-600 bg-gray-700/20 px-4 py-2 text-sm"
                style={{ opacity: Math.max(0.4, val / 60) }} // Opacity based on skill level
              >
                <span>{key}</span>
                <div className="h-1 w-1 rounded-full bg-white"></div>
                <span className="font-mono text-purple-400">{val}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Card 5: Notifications */}
        <div className="flex cursor-pointer flex-col items-center justify-center rounded-3xl bg-gradient-to-br from-pink-600 to-rose-600 p-6 text-center text-white shadow-lg shadow-pink-900/20 transition hover:scale-95">
          <div className="mb-1 text-4xl font-black">
            {player.pendingUpgrades}
          </div>
          <div className="leading-tight font-bold">
            Upgrades
            <br />
            Pending
          </div>
        </div>
      </div>
    </div>
  );
};

export const PaperSheet = ({ player = mockPlayer }) => {
  return (
    <div className="flex min-h-screen justify-center bg-[#e3e3e3] p-8 font-serif text-slate-900">
      <div className="relative w-full max-w-4xl border border-slate-300 bg-[#fdfbf7] p-8 shadow-xl md:p-12">
        {/* Decorative corner */}
        <div className="absolute top-0 right-0 h-0 w-0 border-t-[60px] border-r-[60px] border-t-slate-800 border-r-transparent"></div>

        <header className="mb-8 flex items-end justify-between border-b-2 border-slate-900 pb-6">
          <div>
            <h1 className="mb-2 text-5xl font-bold tracking-tight">
              {player.name}
            </h1>
            <p className="text-lg text-slate-600 italic">
              Level {player.level} Programmer
            </p>
          </div>
          <div className="text-right">
            <div className="inline-block border-2 border-slate-900 px-4 py-2 text-3xl font-bold">
              ${player.money.toLocaleString()}
            </div>
          </div>
        </header>

        <div className="grid grid-cols-1 gap-12 md:grid-cols-2">
          {/* Column 1: Attributes */}
          <section>
            <h2 className="mb-4 border-b border-slate-400 pb-1 text-xl font-bold uppercase">
              Vitals & Stats
            </h2>

            <div className="space-y-6">
              <div className="flex items-center gap-4">
                <div className="w-24 font-bold text-slate-500">Focus</div>
                <div className="h-6 flex-1 border border-slate-300 bg-white p-0.5">
                  <div
                    className="h-full bg-slate-800"
                    style={{
                      width: `${(player.currentFocus / player.focusMax) * 100}%`,
                    }}
                  ></div>
                </div>
                <div className="w-12 text-right font-mono text-sm">
                  {player.currentFocus}
                </div>
              </div>

              <div className="flex items-center gap-4">
                <div className="w-24 font-bold text-slate-500">Energy</div>
                <div className="h-6 flex-1 border border-slate-300 bg-white p-0.5">
                  <div
                    className="h-full bg-slate-600"
                    style={{
                      width: `${(player.currentEnergy / player.energyMax) * 100}%`,
                    }}
                  ></div>
                </div>
                <div className="w-12 text-right font-mono text-sm">
                  {player.currentEnergy}
                </div>
              </div>

              <div className="mt-8 grid grid-cols-2 gap-4">
                <div className="border border-slate-200 bg-slate-50 p-3">
                  <div className="font-sans text-xs text-slate-500 uppercase">
                    Learning
                  </div>
                  <div className="text-xl font-bold">
                    {player.learningSkills}
                  </div>
                </div>
                <div className="border border-slate-200 bg-slate-50 p-3">
                  <div className="font-sans text-xs text-slate-500 uppercase">
                    Soft Skills
                  </div>
                  <div className="text-xl font-bold">{player.softSkills}</div>
                </div>
              </div>
            </div>
          </section>

          {/* Column 2: Proficiency */}
          <section>
            <h2 className="mb-4 border-b border-slate-400 pb-1 text-xl font-bold uppercase">
              Proficiency
            </h2>

            <div className="mb-6">
              <h3 className="mb-2 font-bold italic">Languages</h3>
              <ul className="list-disc space-y-1 pl-5">
                {Object.entries(player.languages).map(([key, val]) => (
                  <li key={key} className="pl-2">
                    <span className="font-semibold capitalize">{key}</span>
                    <span className="ml-2 text-sm text-slate-500">
                      (Level {val})
                    </span>
                  </li>
                ))}
              </ul>
            </div>

            <div>
              <h3 className="mb-2 font-bold italic">Frameworks</h3>
              <div className="flex flex-wrap gap-2">
                {Object.entries(player.frameworks).map(([key, val]) => (
                  <span
                    key={key}
                    className="border border-slate-400 bg-white px-2 py-1 text-sm"
                  >
                    {key} <sup className="text-slate-500">{val}</sup>
                  </span>
                ))}
              </div>
            </div>
          </section>
        </div>

        {/* Footer info */}
        <div className="mt-12 flex gap-6 border-t border-slate-200 pt-6 font-sans text-sm text-slate-500">
          <span>Job Searches: {player.maxJobSearchTries}/day</span>
          <span>Bookmark Limit: {player.bookmarkedJobsLimit}</span>
          <span>Exp: {player.experience}</span>
        </div>
      </div>
    </div>
  );
};
