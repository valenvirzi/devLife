import { useGameStore } from "./store/useGameStore";

// Today is your 18th birthday, and with the money your family gifted you and
// some of your life savings you decided to buy yourself a computer
// to start learning how to program.
function App() {
  const { player, availableJobs, currentWeek, changePlayerName } =
    useGameStore();

  const handleEdit = () => {
    const newName = prompt("Enter your new name:", player.name);
    if (newName && newName.trim() !== "") {
      changePlayerName(newName.trim());
    }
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
      <ul>
        {availableJobs.map((job) => {
          return (
            <li>
              <h3>{job.title}</h3>
              <span>Company: {job.company}</span>
              <p>{job.description}</p>
              <span>${job.salary}</span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

export default App;
