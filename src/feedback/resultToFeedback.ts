import type { FeedbackEvent } from "./feedbackEvents";

export type FeedbackActionResult =
  | { action: "decompress"; success: true; energySpent: number; focusGained: number }
  | { action: "decompress"; success: false; error: string }
  | { action: "courseEnrolled"; success: true; courseName: string }
  | { action: "courseEnrolled"; success: false; error: string }
  | { action: "taskWork"; success: true; critBonus: number; isCompleted: boolean }
  | { action: "taskWork"; success: false; error: string }
  | { action: "jobApply"; success: true; accepted: boolean; company: string }
  | { action: "jobApply"; success: false; error: string };

export function resultToFeedback(result: FeedbackActionResult): FeedbackEvent[] {
  if (!result.success) {
    return [{ type: "error", code: result.error }];
  }

  switch (result.action) {
    case "decompress":
      return [{
        type: "decompress",
        energySpent: result.energySpent,
        focusGained: result.focusGained,
      }];
    case "courseEnrolled":
      return [{ type: "courseEnrolled", courseName: result.courseName }];
    case "taskWork":
      return [
        ...(result.critBonus > 0
          ? [{ type: "crit" as const, amount: result.critBonus }]
          : []),
        ...(result.isCompleted
          ? [{ type: "taskComplete" as const }]
          : []),
      ];
    case "jobApply":
      return result.accepted
        ? [{ type: "jobOffer", company: result.company }]
        : [{ type: "jobRejected", company: result.company, focusLoss: 0, gap: "unknown" }];
  }
}
