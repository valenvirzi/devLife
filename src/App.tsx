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
    age: 936,
    money: 1000,
    currentHealth: 80,
    maxHealth: 100,
    currentMental: 80,
    maxMental: 100,
    currentEnergy: 80,
    maxEnergy: 100,
    learningSkill: 30,
    programmingSkill: 70,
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
    currentJobTenure: undefined,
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
