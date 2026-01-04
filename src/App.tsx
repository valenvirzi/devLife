import { useGameStore } from "./store/useGameStore";

// Today is your 18th birthday, and with the money your family gifted you and
// some of your life savings you decided to buy yourself a computer
// to start learning how to program.
function App() {
  const {
    player,
    availableJobs,
    currentWeek,
    changePlayerName,
    updateJobSearchResults,
  } = useGameStore();

  const handleEdit = () => {
    const newName = prompt("Enter your new name:", player.name);
    if (newName && newName.trim() !== "") {
      changePlayerName(newName.trim());
    }
  };

  const handleUpdateJobs = () => {
    updateJobSearchResults(player);
  };

  return (
    <div>
      <div className="flex items-center justify-between p-2">
        <div className="flex items-center gap-2">
          <h1>Hi {player.name}!</h1>
          <button
            className="flex items-center justify-center p-1 hover:cursor-pointer"
            type="button"
            onClick={handleEdit}
          >
            <img className="w-4" src="../public/edit.svg" alt="Edit" />
          </button>
        </div>
        <span>Current week: {currentWeek}</span>
      </div>
      <div>
        <div>
          <h2>Available Job Offers:</h2>
          <button
            className="flex items-center justify-center p-1 hover:cursor-pointer"
            type="button"
            onClick={handleUpdateJobs}
          >
            <img
              className="w-4"
              src="../public/update.svg"
              alt="Update Job Search"
            />
          </button>
        </div>
        <ul className="flex gap-2">
          {availableJobs.map((job) => {
            return (
              <li
                className="flex flex-col items-center gap-1 rounded-md bg-gray-800 p-2 text-yellow-50"
                key={job.id}
              >
                <h3>{job.title}</h3>
                <span>Company: {job.company}</span>
                <p>{job.description}</p>
                <span>${job.salary}/week</span>
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
}

export default App;
