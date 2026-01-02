import { useState } from "react";
import type { Player } from "./gameEngine/interfaces/Player";
import type { Job } from "./gameEngine/interfaces/Job";
import { lookForJobs } from "./gameEngine/jobsGeneration";

// Today is your 18th birthday, and with the money your family gifted you and
// some of your life savings you decided to buy yourself a computer
// to start learning how to program.
function App() {
  const [player, setPlayer] = useState<Player>({
    name: "Valentin",
    age: 936, // In weeks, which is the game's time unit
    money: 1000,
    currentMental: 80,
    mentalMax: 100,
    currentEnergy: 80,
    energyMax: 100,
    mentalRecovery: 5,
    energyRecovery: 5,
    learningSkills: 30,
    programmingSkills: 70,
    softSkills: 50,
    experience: 40,
    languages: {
      html: 80,
      css: 80,
      javaScript: 90,
      typeScript: 90,
    },
    frameworks: {
      react: 80,
      tailwind: 80,
      nextJS: 70,
    },
    specializations: {
      frontEnd: 90,
      backEnd: 80,
      devOps: 80,
      teamLead: 95,
    },
    currentJobId: undefined,
    currentCourseId: undefined,
    currentJobTenure: undefined,
    completedCoursesIds: [],
    ownedItemsIds: [],
    acquaintancesIds: [],
    friendsIds: [],
    relativesIds: [],
    partnerId: undefined,
    boughtCoursesIds: [],
  });
  const [availableJobs, setAvailableJobs] = useState<Job[]>(
    lookForJobs(player),
  );

  return (
    <div>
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
