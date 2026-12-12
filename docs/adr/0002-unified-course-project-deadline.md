# Unified project-deadline model for courses

Earlier prototypes and the archived roadmap mixed two models for **Courses**: passive weekly progress (`currentCourseProgress`) and an Energy-driven **Final Project**. We decided to unify v1.0 around a single active model—enrolling immediately opens the **Final Project** with a **Week** deadline (`course.duration`), progressed by spending **Energy** scaled by `learningSkills`—so every week involves active Energy budgeting between work and study with no idle waiting weeks.

## Considered Options

- **Two-phase model (passive weekly lectures, then Final Project):** Rejected because waiting several weeks for a passive bar to fill adds dead clicks and splits course state into two separate progress mechanics.
