import { useState } from "react";
import type { Player } from "./gameEngine/interfaces/Player";
import type { Job } from "./gameEngine/interfaces/Job";
import { lookForJobs } from "./gameEngine/jobsGeneration";

// Today is your 18th birthday, and with the money your family gifted you and
// some of your life savings you decided to buy yourself a computer
// to start learning how to program.
function App() {
  const [player, setPlayer] = useState<Player>({
    age: 18,
    currentHealth: 80,
    currentMental: 80,
    currentEnergy: 80,
    experience: 3,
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
    learningSkill: 30,
    maxEnergy: 100,
    maxHealth: 100,
    maxMental: 100,
    money: 1000,
    name: "Valentin",
    programmingSkill: 70,
    softSkills: 50,
    specializations: {
      frontEnd: 90,
      backEnd: 80,
      devOps: 80,
      teamLead: 95,
    },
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
